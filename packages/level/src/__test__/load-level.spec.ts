import 'reflect-metadata';
import { AssetLoader, AssetStorage, Format, Fs, normalize } from '@heliks/tiles-assets';
import { EntityLayerData, LayerType } from '../layers';
import { Level } from '../level';
import { LevelFormatData, LoadLevel } from '../load-level';


class Memory extends Fs {
  readonly files = new Map<string, unknown>();
  readonly reads: string[] = [];

  async load<T>(file: string, _format: Format<unknown, T>): Promise<T> {
    const path = normalize(file);
    this.reads.push(path);

    if (! this.files.has(path)) {
      throw new Error(`Missing file: ${path}`);
    }

    return this.files.get(path) as T;
  }
}

it('resolves provenance without loading the source', async () => {
  const fs = new Memory();
  const loader = new AssetLoader(new AssetStorage(), fs);
  loader.root = '/assets';
  loader.use(new LoadLevel());
  const data: LevelFormatData = {
    grid: [16, 16, 16, 16], layout: [1, 1, 16, 16], tilesets: [],
    layers: [{ id: 1, name: 'Entities', type: LayerType.Entities }],
    chunks: [{ bounds: [0, 0, 16, 16], index: 0, x: 0, y: 0,
      layers: [{ layerId: 1, data: [{ source: '../entities/tree.entity', components: [] }] }] }]
  };
  fs.files.set('/assets/levels/forest.level', data);
  const level = await loader.fetch<Level>('levels/forest.level');

  expect(fs.reads).toEqual(['/assets/levels/forest.level']);
  expect((level.chunks[0].layers[1] as EntityLayerData)[0].source).toBe('levels/../entities/tree.entity');
});

it('reuses owned chunk layer data', async () => {
  const data: LevelFormatData = {
    grid: [1, 1, 1, 1], layout: [1, 1, 1, 1], tilesets: [],
    layers: [{ id: 1, name: 'Entities', type: LayerType.Entities }],
    chunks: [{ bounds: [0, 0, 1, 1], index: 0, x: 0, y: 0,
      layers: [{ layerId: 1, data: [{ components: [] }] }] }]
  };
  const level = await new LoadLevel().process(data, 'forest.level', undefined!);

  expect(level.chunks[0].layers[1]).toBe(data.chunks[0].layers[0].data);
});

it('preserves the serialized entity layer type', () => {
  expect(LayerType.Entities).toBe(2);
});

it('rejects legacy object layers before loading the level', async () => {
  const data: LevelFormatData = {
    grid: [1, 1, 1, 1], layout: [1, 1, 1, 1], tilesets: [], chunks: [],
    layers: [{ id: 1, name: 'Old objects', type: 1 as LayerType }]
  };

  await expect(new LoadLevel().process(data, 'old.level', undefined!))
    .rejects.toThrow('Unsupported layer type 1 in layer "Old objects" of level "old.level"');
});
