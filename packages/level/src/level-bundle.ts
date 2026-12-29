import { AppBuilder, Bundle, Type } from '@heliks/tiles-engine';
import { ChunkLoader } from './chunk-loader';
import { EntityInstances } from './entity-instance';
import { Level } from './level';
import { LevelConfig } from './level-config';
import { LevelSetup } from './level-setup';
import { LevelSystem } from './level-system';
import { Persistent } from './persistent';


/** Configuration options for the {@link LevelBundle}. */
export interface LevelBundleConfig {
  /** Chunk loader used by all level systems. */
  loader?: Type<ChunkLoader>;
}

/**
 * Enables the Tiles level system.
 *
 * The level system provides chunk-based map handling, culling, and serialization.
 */
export class LevelBundle implements Bundle {

  constructor(public readonly config: LevelBundleConfig = {}) {}

  /** @inheritDoc */
  public build(app: AppBuilder): void {
    const loader = this.config.loader ?? ChunkLoader;

    app
      .component(Level)
      .type(Persistent)
      .provide(LevelConfig)
      .provide(EntityInstances)
      .singleton(ChunkLoader, container => container.make(loader))
      .system(LevelSetup)
      .system(LevelSystem);
  }

}
