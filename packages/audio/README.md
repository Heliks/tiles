# Audio

Web Audio playback for positional game sounds, without a renderer dependency.

```ts
import { AssetLoader, AssetsBundle } from '@heliks/tiles-assets';
import { Audio, AudioBundle, AudioManager, AudioSystem } from '@heliks/tiles-audio';
import { AppBuilder, Transform } from '@heliks/tiles-engine';

const app = new AppBuilder()
  .bundle(new AssetsBundle('assets/'))
  .bundle(new AudioBundle())
  .build();

const world = app.world;
const loader = world.get(AssetLoader);
const handle = loader.load<AudioBuffer>('foo.ogg');

world.insert(new Audio(handle), new Transform(10, 0));

// Update this in your camera movement system before PostUpdate:
world.get(AudioManager).world.copy(camera.world);

// Call from your start button or another user gesture:
await world.get(AudioManager).context.resume();
```

The bundle provides one `AudioManager`, which creates and owns the shared
`AudioContext`. The playback system and loader format use that same context. Add this bundle only in environments with Web Audio.

`AudioManager.world` starts at `(0, 0)`. Positions and radii use world units.
Playback runs in `AppSchedule.PostUpdate`; update transforms and the origin before
that system runs. Hierarchical transforms require the engine's `TransformBundle`.

Each entity plays once when its asset is ready and the audio context is running.
Buffers are shared; each entity has its own playback source. Set `audio.loop = true`
for continuous playback. Volume falls linearly from `audio.volume` (default `1`)
at the origin to silence at `audio.radius` (default `20`). Removing either `Audio`
or `Transform`, or destroying the entity, stops its sound on the next update.
Finished one-shots stay finished; replace the `Audio` component to play again.
Entities are never automatically destroyed.

The loader decodes `.ogg`, `.opus`, `.mp3`, and `.wav` using the browser's codecs.
Ogg/Opus is a good compact default for effects. For older browser targets, consider
MP3; Ogg support in Safari requires Safari 18.4+ and a compatible OS. See
[MDN's container support](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Containers).
These files are fully decoded in memory, so this implementation is intended for
sound effects and short clips rather than streamed music.

For application teardown, call `world.get(AudioSystem).dispose()` to release playback,
then `await world.get(AudioManager).context.close()` to release the context. Import
`AudioSystem` from this package. The engine does not invoke these methods automatically.
