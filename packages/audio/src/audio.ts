import { Handle } from '@heliks/tiles-assets';
import { TypeId } from '@heliks/tiles-engine';


/** A sound played once when this component and a Transform are present. */
@TypeId('tiles_audio')
export class Audio {

  /** Whether playback repeats until the component or entity is removed. */
  public loop = false;

  /** Distance in world units at which the sound becomes inaudible. */
  public radius = 20;

  /** Volume multiplier, clamped to [0, 1]. */
  public volume = 1;

  constructor(public handle: Handle<AudioBuffer>) {}

}
