import { EntityData } from '@heliks/tiles-engine';
import { LayerId as RenderLayerId } from '@heliks/tiles-pixi';


/** Available types of chunk layers. */
export enum LayerType {
  /**
   * Tile grid layer.
   *
   * Contains global tile IDs that define which tiles occupy a chunk's tile grid. Each
   * tile ID references a tile from one of the tilesets available on the level.
   */
  Tiles = 0,
  /**
   * Entity instance layer.
   *
   * Contains complete entity snapshots, optionally recording their source files.
   * Entries are deserialized and spawned when the chunk is loaded.
   */
  Entities = 2
}

/**
 * Defines a layer available to a level.
 *
 * A level layer describes the kind of data a chunk may store for this layer. The actual
 * layer data is stored per chunk.
 *
 * @template T Layer type
 */
export interface Layer<T extends LayerType = LayerType> {

  /** Unique identifier. */
  id: number;

  /** ID of the renderer layer where this level layer should be rendered */
  renderTo?: RenderLayerId;

  /**
   * Custom name of the layer.
   *
   * This is primarily used for editor tooling, debugging, etc. and has no implications
   * on the levels' behavior.
   */
  name: string;

  /**
   * Layer type.
   *
   * This determines which layer data shape is expected for chunks that contain data
   * for this layer.
   */
  type: T;

}

/**
 * Data for a {@link Layer} with the type {@link LayerType.Tiles}.
 *
 * Each number in the array corresponds to a specific tile ID in one of tilesets
 * present on the level. A value of `0` means no tile occupies that index.
 */
export type TileLayerData = number[];

/**
 * Data for a {@link Layer} with the type {@link LayerType.Entities}.
 *
 * Each entry contains a complete entity snapshot. Entities are spawned when the
 * chunk is loaded.
 *
 * Entities may change position and chunk location during gameplay, hence why it's
 * not recommended to use this data as a reference for unloading entities.
 */
export interface EntityInstanceData extends EntityData {
  /** Informational source file. Relative to the level on disk; resolved in memory. */
  source?: string;
}

export type EntityLayerData = EntityInstanceData[];

/**
 * Union type for all available layer types.
 *
 * @see EntityLayerData
 * @see TileLayerData
 */
export type LayerData = EntityLayerData | TileLayerData;

/**
 * Map that contains local data for a {@link Layer}, keyed by the ID of the layer
 * to which the data belongs.
 */
export type LayerDataMap = {
  [layerId: number]: LayerData
};
