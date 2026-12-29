import { Vec2 } from '@heliks/tiles-engine';


/** Owns the shared audio context and listener position. */
export class AudioManager {

  /** The browser audio context that we use to play sounds. */
  public readonly context = new AudioContext();

  /** Listener position in world units. Synchronize with the logical camera. */
  public readonly world = new Vec2(0, 0);

}
