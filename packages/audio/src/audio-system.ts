import { AssetStorage } from '@heliks/tiles-assets';
import { Entity, Injectable, Query, QueryBuilder, ReactiveSystem, Transform, Vec2, World } from '@heliks/tiles-engine';
import { Audio } from './audio';
import { AudioManager } from './audio-manager';
import { Playback } from './playback';


/** Plays matching entities and updates linear distance attenuation. */
@Injectable()
export class AudioSystem extends ReactiveSystem {

  private readonly playing = new Map<Entity, Playback>();

  constructor(
    private readonly assets: AssetStorage,
    private readonly manager: AudioManager
  ) {
    super();
  }

  /** @inheritDoc */
  public build(builder: QueryBuilder): Query {
    return builder.contains(Audio).contains(Transform).build();
  }

  /** @inheritDoc */
  public onEntityAdded(): void {}

  /** @inheritDoc */
  public onEntityRemoved(world: World, entity: Entity): void {
    this.release(entity);
  }

  public update(world: World): void {
    super.update(world);

    const audios = world.storage(Audio);
    const transforms = world.storage(Transform);

    for (const entity of this.query.entities) {
      const audio = audios.get(entity);
      const trans = transforms.get(entity);

      let playback = this.playing.get(entity);

      // Replacing audio stops the old playback, then starts its replacement below in
      // the same update.
      if (playback && playback.audio !== audio) {
        this.release(entity);

        playback = undefined;
      }

      // Attempt to start a new playback.
      if (! playback) {
        const buffer = this.assets.get<AudioBuffer>(audio.handle);

        // Asset must be fully loaded and audio context must be running.
        if (! buffer || this.manager.context.state !== 'running') {
          continue;
        }

        playback = this.createPlayback(audio, buffer);

        this.playing.set(entity, playback);
      }

      playback.update(
        Vec2.distance(
          trans.world,
          this.manager.world
        )
      );
    }

  }

  private createPlayback(audio: Audio, buffer: AudioBuffer): Playback {
    const volume = this.manager.context.createGain();
    const source = this.manager.context.createBufferSource();

    source.buffer = buffer;

    source.connect(volume);
    volume.connect(this.manager.context.destination);

    return new Playback(audio, source, volume);
  }

  private release(entity: Entity): void {
    const playback = this.playing.get(entity);

    if (playback) {
      this.playing.delete(entity);

      playback.release();
    }
  }

  /** Stops all playbacks. */
  public dispose(): void {
    for (const playback of this.playing.values()) {
      playback.release();
    }

    this.playing.clear();
  }

}
