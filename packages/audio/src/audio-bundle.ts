import { AssetLoader } from '@heliks/tiles-assets';
import { AppBuilder, AppSchedule, Bundle } from '@heliks/tiles-engine';
import { Audio } from './audio';
import { AudioManager } from './audio-manager';
import { AudioSystem } from './audio-system';
import { LoadAudio } from './load-audio';


/** Adds audio loading and positional playback. Add after AssetsBundle. */
export class AudioBundle implements Bundle {

  /** @inheritDoc */
  public build(builder: AppBuilder): void {
    builder
      .component(Audio)
      .provide(AudioManager)
      .system(AudioSystem, AppSchedule.PostUpdate)
      .run(world => {
        world.get(AssetLoader).use(
          new LoadAudio(
            world.get(AudioManager).context
          )
        )
      });
  }

}
