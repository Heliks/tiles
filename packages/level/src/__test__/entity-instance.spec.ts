import 'reflect-metadata';
import { EntitySerializer, Grid, Hierarchy, Opaque, TypeSerializer, TypeStore, World } from '@heliks/tiles-engine';
import { SpriteRender } from '@heliks/tiles-pixi';
import { ChunkLoader } from '../chunk-loader';
import { EntityInstances } from '../entity-instance';
import { EntityMetadata } from '../entity-metadata';
import { Layer, LayerType } from '../layers';
import { Level } from '../level';
import { LevelSystem } from '../level-system';


class Stats {
  value = { health: 10 };

  serialize(): object { return { value: { health: this.value.health } }; }
  deserialize(_world: World, data: { value: Stats['value'] }): void { this.value = { health: data.value.health }; }
}

function fixture() {
  const world = new World();
  const serializer = new EntitySerializer(new TypeSerializer(new TypeStore().set(Stats, 'stats')));
  const instances = new EntityInstances(serializer);
  const layer: Layer = { id: 1, name: 'Entities', type: LayerType.Entities, renderTo: 2 };
  const data = { source: '/missing/tree.entity', components: [{ $id: 'stats', $data: { value: { health: 10 } } }] };

  return { world, serializer, instances, layer, data };
}

it('loads a complete snapshot even when its source is missing', () => {
  const test = fixture();
  const entity = test.instances.instantiate(test.world, test.data, test.layer);

  expect(test.world.storage(Stats).get(entity).value.health).toBe(10);
});

it('does not let a live component mutate the stored snapshot', () => {
  const test = fixture();
  const entity = test.instances.instantiate(test.world, test.data, test.layer);
  test.world.storage(Stats).get(entity).value.health = 20;

  expect(test.data.components[0].$data.value.health).toBe(10);
});

it('captures complete data and preserves source provenance', () => {
  const test = fixture();
  const entity = test.instances.instantiate(test.world, test.data, test.layer);
  const data = test.instances.capture(test.world, entity, test.world.storage(EntityMetadata).get(entity));

  expect(data).toEqual(test.data);
});

it('keeps captured data independent from live components', () => {
  const test = fixture();
  const entity = test.instances.instantiate(test.world, test.data, test.layer);
  const data = test.instances.capture(test.world, entity, test.world.storage(EntityMetadata).get(entity));
  test.world.storage(Stats).get(entity).value.health = 20;

  expect((data.components![0].$data as any).value.health).toBe(10);
});

it('preserves unknown components in the full snapshot', () => {
  const test = fixture();
  test.data.components.push({ $id: 'unknown', $data: { value: { health: 3 } } });
  const entity = test.instances.instantiate(test.world, test.data, test.layer);

  expect(test.world.storage(Opaque).get(entity).data[0].$id).toBe('unknown');
  expect(test.instances.capture(test.world, entity, test.world.storage(EntityMetadata).get(entity)).components).toContainEqual(test.data.components[1]);
});

it('routes loaded sprites to their level layer', () => {
  const test = fixture();
  const entity = test.world.insert(new SpriteRender({ file: 'tree.png' } as any, 0, 4));
  jest.spyOn(test.serializer, 'deserialize').mockReturnValue(entity);
  const loaded = test.instances.instantiate(test.world, test.data, test.layer);

  expect(test.world.storage(SpriteRender).get(loaded).layer).toBe(test.layer.renderTo);
});

it('preserves entity changes and provenance through chunk unload and reload', async () => {
  const test = fixture();
  const hierarchy = { destroy: jest.fn() } as unknown as Hierarchy;
  const loader = new ChunkLoader(hierarchy, test.instances);
  const system = new LevelSystem(undefined!, undefined!, test.instances, loader);
  const level = new Level(new Grid(16, 16, 16, 16), new Grid(1, 1, 16, 16), {});
  level.layers.push(test.layer);
  const chunk = level.createChunk(0, 16);
  chunk.layers[1] = [test.data];
  await system.load(test.world, level, chunk);
  test.world.storage(Stats).get(chunk.entities[0]).value.health = 25;
  loader.unload(test.world, level, chunk);
  test.world.update();
  await system.load(test.world, level, chunk);

  expect(test.world.storage(Stats).get(chunk.entities[0]).value.health).toBe(25);
  expect(test.world.storage(EntityMetadata).get(chunk.entities[0]).source).toBe(test.data.source);
});
