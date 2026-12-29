import { clamp } from '@heliks/tiles-engine';
import { Audio } from './audio';


export enum PlaybackState {
  Pending,
  Playing,
  Ended
}

/** Owns the nodes and lifecycle state of one sound instance. */
export class Playback {

  public state = PlaybackState.Pending;

  /**
   * @param audio Audio component that we're currently playing.
   * @param source Source node to play sound.
   * @param volume Gain node to control volume.
   */
  constructor(
    public readonly audio: Audio,
    public readonly source: AudioBufferSourceNode,
    public readonly volume: GainNode
  ) {
    source.onended = () => {
      this.state = PlaybackState.Ended;
      this.source.disconnect();
      this.volume.disconnect();
    };
  }

  /** Updates attenuation and starts the sound once, after its volume is set. */
  public update(distance: number): void {
    if (this.state === PlaybackState.Ended) {
      return;
    }

    // Attenuation makes sound quieter with distance: full volume at the listener,
    // half volume halfway to the radius, and silent at or beyond the radius.
    const attenuation = this.audio.radius > 0
      ? Math.max(0, 1 - distance / this.audio.radius)
      : Number(distance === 0);

    this.volume.gain.value = clamp(this.audio.volume, 0, 1) * attenuation;
    this.source.loop = this.audio.loop;

    if (this.state === PlaybackState.Pending) {
      this.source.start();
      this.state = PlaybackState.Playing;
    }
  }

  /** Stops this sound and disconnects its audio nodes. */
  public release(): void {
    this.source.onended = null;

    if (this.state === PlaybackState.Ended) {
      return;
    }

    if (this.state === PlaybackState.Playing) {
      this.source.stop();
    }

    this.state = PlaybackState.Ended;
    this.source.disconnect();
    this.volume.disconnect();
  }

}
