import { Handle } from '@heliks/tiles-assets';
import { Audio } from '../audio';
import { Playback, PlaybackState } from '../playback';


describe('Playback', () => {
  let playback: Playback;
  let source: AudioBufferSourceNode;

  beforeEach(() => {
    source = {
      disconnect: jest.fn(), start: jest.fn(), stop: jest.fn()
    } as unknown as AudioBufferSourceNode;
    const volume = { gain: { value: 1 }, disconnect: jest.fn() } as unknown as GainNode;

    playback = new Playback(new Audio(new Handle('sound', 'sound.ogg')), source, volume);
  });

  it('starts pending', () => {
    expect(playback.state).toBe(PlaybackState.Pending);
  });

  it('transitions to playing when started', () => {
    playback.update(0);

    expect(playback.state).toBe(PlaybackState.Playing);
  });

  it('starts the source only once', () => {
    playback.update(0);
    playback.update(0);

    expect(source.start).toHaveBeenCalledTimes(1);
  });

  it('transitions to ended when the source finishes', () => {
    playback.update(0);
    source.onended!.call(source, {} as Event);

    expect(playback.state).toBe(PlaybackState.Ended);
  });

  it('does not restart a completed sound', () => {
    playback.update(0);
    source.onended!.call(source, {} as Event);
    playback.update(0);

    expect(source.start).toHaveBeenCalledTimes(1);
  });

  it('transitions to ended when released', () => {
    playback.update(0);
    playback.release();

    expect(playback.state).toBe(PlaybackState.Ended);
  });

  it('does not stop an unstarted source when released', () => {
    playback.release();

    expect(source.stop).not.toHaveBeenCalled();
  });

  it('does not restart released playback', () => {
    playback.release();
    playback.update(0);

    expect(source.start).not.toHaveBeenCalled();
  });

  it('stops the source only once when released repeatedly', () => {
    playback.update(0);
    playback.release();
    playback.release();

    expect(source.stop).toHaveBeenCalledTimes(1);
  });
});
