# Entity layers

Level layers support tiles and entities. Legacy object layers (type `1`) are no longer
supported and are rejected when loading. Entity layers retain their on-disk type `2`.

Entity layers store complete serialized entity snapshots. An optional `source` records
the entity file used when placing an entity; it is informational and is not loaded or
used to update the snapshot. Changes to the source file do not affect placed entities.
Missing source files do not prevent a level from loading.

Source paths are relative to the level file on disk and resolved relative to its loader
path in memory. Writers must convert them relative to the destination level on save,
including Save As.

Older linked-instance data stores only component overrides and removals. Convert those
entries to complete entity snapshots using the old implementation before opening and
saving them with this format; their source data is no longer merged automatically.
