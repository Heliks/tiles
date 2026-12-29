import { Entity, EntitySerializer, Injectable, World } from '@heliks/tiles-engine';
import { SpriteRender } from '@heliks/tiles-pixi';
import { EntityMetadata } from './entity-metadata';
import { EntityInstanceData, Layer } from './layers';


/** Converts between entity-layer snapshots and live entities. */
@Injectable()
export class EntityInstances {

  constructor(public readonly serializer: EntitySerializer) {}

  public instantiate(world: World, data: EntityInstanceData, layer: Layer): Entity {
    const entity = this.serializer.deserialize(world, data);
    const sprites = world.storage(SpriteRender);

    if (sprites.has(entity)) {
      sprites.get(entity).layer = layer.renderTo;
    }

    world.attach(entity, new EntityMetadata(layer.id, data.source));

    return entity;
  }

  public capture(world: World, entity: Entity, meta: EntityMetadata): EntityInstanceData {
    const data: EntityInstanceData = this.serializer.serialize(world, entity);

    if (meta.source) {
      data.source = meta.source;
    }

    return data;
  }

}
