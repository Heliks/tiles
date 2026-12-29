# Bitmap UI text

Load bitmap fonts through the asset loader before initializing UI text. Use the
font's registered face name, rather than its asset filename.

```ts
new UiBundle({
  text: {
    fontFamily: 'Pirata One',
    fontSize: 8,
    color: 0xffffff
  }
});

// Insert a simple UI text.
world.insert(
  new UiElement(
    new UiText('Hello World')
  ),
  new UiNode()
);

// Customize style via node style.
world.insert(
  new UiElement(
    new UiText('Heading')
  ),
  new UiNode({
    text: {
      fontSize: 12
    }
  })
);
```

# Node navigation

Navigation is optional and exported from `@heliks/tiles-ui`. Install `NavBundle`
after `UiBundle`; the UI bundle alone does not register navigation systems:

```ts
import { NavBundle, UiBundle } from '@heliks/tiles-ui';

app.bundle(new UiBundle()).bundle(new NavBundle());
```

With UI Components, `focusable` adds a UI node to the navigation tree. `navigate`
configures its direction without adding it to the tree on its own:

```tsx
import { NavAxis } from '@heliks/tiles-ui';

<div focusable navigate={NavAxis.Vertical}>
  <div focusable>First</div>
  <div focusable>Second</div>
  <div focusable navigate={NavAxis.Vertical}>
    <div focusable>Nested first</div>
    <div focusable>Nested second</div>
  </div>
  <div focusable>Last</div>
</div>
```

`BuildNavTree` builds an explicit tree in rendered-tree order. Every `NavNode`
holds its entity, parent, ordered children, assigned index, and selected child index.
All navigation nodes follow the same rules: a node with children forwards selection
into its subtree; a node without children is selectable, even if it defines an axis.
Hidden subtrees are excluded.

An `axis` controls movement among a node's children and defaults to vertical.
Direction is configured per node and is not inherited from its parent.

Collection reacts to UI entities entering or leaving its query. Selection changes
do not trigger collection. Call `BuildNavTree.invalidate()` after directly
changing child order, parenting, visibility, or navigation components on existing
UI entities. These mutations do not emit notifications for the UI entity query.

Call `moveNavigation(world, root, direction)` from the menu's input owner. Forward
navigation enters nested nodes at their first leaf, and backward navigation at
their last leaf. At a boundary it continues through the next ancestor with the same
axis. This allows horizontal switching around vertical item lists.

`tree.next()` moves forward along the node's axis; `tree.prev()` moves backward.
For a vertical node this means down/up; for a horizontal node it means right/left.
`tree.move(NavDirection.Down)` selects the matching axis and calls `next()` or
`prev()`. These methods traverse the tree without accessing the world.
`tree.resolve()` follows `children[selected]` recursively to resolve the selected
leaf. `moveNavigation` is a convenience adapter for looking up the root in the world.

JSX `focusable` adds a `NavNode`; ordinary nodes without that component are
transparent wrappers.
A `NavNode` with `root: true` isolates a nested menu from the navigation scope behind
it. Input decoding and repeat timing remain
the application's responsibility.

## Future layout invalidation

When direct layout mutations become necessary, implement structural invalidation
in the layout infrastructure rather than polling layout snapshots in navigation:

- Give each layout node a structural revision, separate from size/position dirtiness.
- Append, removal, reordering, and reparenting update the affected node and its
  ancestors. Reparenting invalidates both the old and new ancestor chains.
- Visibility changes that affect navigation must use a tracked style setter or an
  explicit structural invalidation call.
- Navigation compares its root's revision with the last revision it processed and
  rebuilds that tree only when the revision changes.
- Navigation component additions/removals still need ECS tracking or explicit
  navigation invalidation; layout revisions alone cannot detect them.

Start by rebuilding the affected navigation root. Incremental branch rebuilding
can follow if profiling warrants it. Structural mutations must go through layout
methods; expose children as read-only to prevent callers bypassing invalidation.
This mechanism is a future design, not implemented yet. Until needed, UI entity
recreation and explicit navigation invalidation cover the current menus.
