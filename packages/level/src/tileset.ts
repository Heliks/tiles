import { Handle } from '@heliks/tiles-assets';
import { SpriteSheet } from '@heliks/tiles-pixi';
import { CustomTile, Tileset as BaseTileset } from '@heliks/tiles-tilemap';


/** Tilesets that are used by tilemaps inside that are created by the level system. */
export class Tileset<P = unknown, T extends CustomTile = CustomTile> extends BaseTileset<T> {

  /**
   * @param spritesheet Handle to the {@link SpriteSheet} used by this tileset.
   * @param size Total amount of tiles that are contained in this tileset.
   * @param file Path to the source file from which the tileset was loaded.
   * @param props Custom properties found on the tileset itself.
   */
  constructor(spritesheet: Handle<SpriteSheet>, size: number, file: string, public readonly props: P) {
    super(spritesheet, size, file);
  }

}
