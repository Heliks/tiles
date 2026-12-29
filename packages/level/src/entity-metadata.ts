/** Additional metadata for entities spawned by the level system. */
export class EntityMetadata {

  constructor(
    /** ID of the renderer layer where this entity is supposed to be placed. */
    public readonly layerId: number,
    /** Entity source file, if any. */
    public readonly source?: string
  ) {}

}
