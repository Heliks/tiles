import { Format, LoadType } from '@heliks/tiles-assets';


/** Decodes supported audio files into reusable Web Audio buffers. */
export class LoadAudio implements Format<ArrayBuffer, AudioBuffer> {

  /** @inheritDoc */
  public readonly extensions = ['ogg', 'opus', 'mp3', 'wav'];

  /** @inheritDoc */
  public readonly type = LoadType.ArrayBuffer;

  constructor(private readonly context: AudioContext) {}

  /** @inheritDoc */
  public process(data: ArrayBuffer): Promise<AudioBuffer> {
    return this.context.decodeAudioData(data);
  }

}
