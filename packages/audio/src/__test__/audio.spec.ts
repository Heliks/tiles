import { AssetLoader, AssetsBundle, AssetStorage, Fs } from '@heliks/tiles-assets';
import { App, AppBuilder, Transform } from '@heliks/tiles-engine';
import { Audio, AudioBundle, AudioManager, AudioSystem } from '../index';


describe('AudioBundle', () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'AudioContext');
  let app: App;
  let context: AudioContext;
  let source: AudioBufferSourceNode;
  let gain: GainNode;
  let buffer: AudioBuffer;
  let state: string;

  beforeEach(() => {
    buffer = {} as AudioBuffer;
    state = 'running';
    source = {
      connect: jest.fn(), disconnect: jest.fn(), start: jest.fn(), stop: jest.fn()
    } as unknown as AudioBufferSourceNode;
    gain = { gain: { value: 1 }, connect: jest.fn(), disconnect: jest.fn() } as unknown as GainNode;
    context = {
      get state() { return state; },
      createBufferSource: jest.fn(() => source),
      createGain: jest.fn(() => gain),
      decodeAudioData: jest.fn(async () => buffer)
    } as unknown as AudioContext;
    Object.defineProperty(globalThis, 'AudioContext', {
      configurable: true,
      value: jest.fn(() => context)
    });

    app = new AppBuilder()
      .bundle(new AssetsBundle())
      .bundle(new AudioBundle())
      .build()
      .boot();
  });

  afterEach(() => {
    if (descriptor) {
      Object.defineProperty(globalThis, 'AudioContext', descriptor);
    }
    else {
      Reflect.deleteProperty(globalThis, 'AudioContext');
    }
  });

  it('creates one shared context during bundle setup', () => {
    expect(AudioContext).toHaveBeenCalledTimes(1);
    expect(app.world.get(AudioManager).context).toBe(context);
  });

  function insert(x = 0): number {
    const asset = app.world.get(AssetLoader).insert('foo.ogg', buffer);

    return app.world.insert(new Audio(asset.handle()), new Transform(x, 0));
  }

  it('loads and decodes ogg through the asset loader', async () => {
    const data = new ArrayBuffer(8);

    jest.spyOn(app.world.get(Fs), 'load').mockResolvedValue(data);

    const handle = await app.world.get(AssetLoader).async<AudioBuffer>('foo.ogg');

    expect(app.world.get(AssetStorage).get(handle)).toBe(buffer);
    expect(context.decodeAudioData).toHaveBeenCalledWith(data);
  });

  it('starts a sound only once across updates', () => {
    insert();
    app.update();
    app.update();

    expect(source.start).toHaveBeenCalledTimes(1);
  });

  it('attenuates volume with distance from the origin', () => {
    insert(10);
    app.update();

    expect(gain.gain.value).toBe(0.5);
  });

  it('updates attenuation when the origin moves', () => {
    insert(10);
    app.update();
    app.world.get(AudioManager).world.x = 10;
    app.update();

    expect(gain.gain.value).toBe(1);
  });

  it('mutes sounds outside their radius', () => {
    insert(30);
    app.update();

    expect(gain.gain.value).toBe(0);
  });

  it('waits for pending assets', () => {
    const asset = app.world.get(AssetLoader).insert<AudioBuffer | undefined>('foo.ogg', undefined);

    app.world.insert(new Audio(asset.handle()), new Transform());
    app.update();

    expect(source.start).not.toHaveBeenCalled();

    asset.data = buffer;
    app.update();

    expect(source.start).toHaveBeenCalledTimes(1);
  });

  it('waits for the context to be unlocked', () => {
    state = 'suspended';
    insert();
    app.update();

    expect(source.start).not.toHaveBeenCalled();

    state = 'running';
    app.update();

    expect(source.start).toHaveBeenCalledTimes(1);
  });

  it('does not restart completed sounds', () => {
    insert();
    app.update();
    source.onended?.call(source, {} as Event);
    app.update();

    expect(source.start).toHaveBeenCalledTimes(1);
  });

  it('stops playback when an entity is destroyed', () => {
    const entity = insert();

    app.update();
    app.world.destroy(entity);
    app.update();

    expect(source.stop).toHaveBeenCalledTimes(1);
    expect(gain.disconnect).toHaveBeenCalled();
  });

  it('stops playback when its transform is removed', () => {
    const entity = insert();

    app.update();
    app.world.storage(Transform).remove(entity);
    app.update();

    expect(source.stop).toHaveBeenCalledTimes(1);
  });

  it('stops playback when its audio component is removed', () => {
    const entity = insert();

    app.update();
    app.world.storage(Audio).remove(entity);
    app.update();

    expect(source.stop).toHaveBeenCalledTimes(1);
  });

  it('releases removed playback while the context is suspended', () => {
    const entity = insert();

    app.update();
    state = 'suspended';
    app.world.destroy(entity);
    app.update();

    expect(source.stop).toHaveBeenCalledTimes(1);
  });

  it('stops the old playback when its audio component is replaced', () => {
    const entity = insert();

    app.update();
    const audio = app.world.storage(Audio).get(entity);
    app.world.attach(entity, new Audio(audio.handle));
    app.update();

    expect(source.stop).toHaveBeenCalledTimes(1);
  });

  it('starts replacement playback', () => {
    const entity = insert();

    app.update();
    const audio = app.world.storage(Audio).get(entity);
    app.world.attach(entity, new Audio(audio.handle));
    app.update();

    expect(source.start).toHaveBeenCalledTimes(2);
  });

  it('handles component removal before the query refreshes', () => {
    const entity = insert();

    app.update();
    app.world.storage(Transform).remove(entity);
    app.world.get(AudioSystem).update(app.world);

    expect(source.stop).toHaveBeenCalledTimes(1);
  });

  it('does not release stale-query playback twice when the removal event arrives', () => {
    const entity = insert();

    app.update();
    app.world.storage(Audio).remove(entity);
    app.world.get(AudioSystem).update(app.world);
    app.update();

    expect(source.stop).toHaveBeenCalledTimes(1);
  });

  it('uses the component loop setting', () => {
    const entity = insert();

    app.world.storage(Audio).get(entity).loop = true;
    app.update();

    expect(source.loop).toBe(true);
  });

  it('releases playback on disposal', () => {
    insert();
    app.update();
    app.world.get(AudioSystem).dispose();

    expect(source.stop).toHaveBeenCalledTimes(1);
  });
});
