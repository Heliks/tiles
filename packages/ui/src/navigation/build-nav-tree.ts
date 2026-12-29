import { clamp, Entity, Injectable, Query, QueryBuilder, ReactiveSystem, World } from '@heliks/tiles-engine';
import { UiLayout, UiNode } from '../ui-node';
import { NavNode } from './nav-node';


/** Selection captured before clearing the navigation tree's parent/child links. */
interface SelectionSnapshot {
  /** Selected leaf; its lifetime determines whether entity identity still works. */
  readonly leaf?: Entity;
  /** Selected child indexes from this node down to the leaf. */
  readonly path: readonly number[];
}


/** Rebuilds navigation in layout-tree order when its structure changes. */
@Injectable()
export class BuildNavTree extends ReactiveSystem {
  private readonly entities = new Map<UiLayout, Entity>();

  private dirty = true;

  /** @inheritDoc */
  public build(query: QueryBuilder): Query {
    return query.contains(UiNode).build();
  }

  /** @inheritDoc */
  public onEntityAdded(): void {
    this.invalidate();
  }

  /** @inheritDoc */
  public onEntityRemoved(): void {
    this.invalidate();
  }

  /** Request collection after an external change to the UI hierarchy. */
  public invalidate(): void {
    this.dirty = true;
  }

  /** @inheritDoc */
  public update(world: World): void {
    super.update(world);

    if (this.dirty) {
      this.rebuild(world);
      this.dirty = false;
    }
  }

  private rebuild(world: World): void {
    const nodes = world.storage(UiNode);
    const navigation = world.storage(NavNode);
    const targets = new Map<NavNode, Entity | undefined>();
    const selections = new Map<NavNode, SelectionSnapshot>();
    this.entities.clear();

    // Capture selection before clearing links. Only roots need a full path;
    // every other node only needs the identity of its selected direct child.
    for (const entity of this.query.entities) {
      this.entities.set(nodes.get(entity).layout, entity);

      if (navigation.has(entity)) {
        const node = navigation.get(entity);
        node.entity = entity;
        targets.set(node, node.children[node.selected]?.entity);

        if (!node.parent || node.root) {
          selections.set(node, this.snapshot(node));
        }
      }
    }

    for (const node of targets.keys()) {
      node.index = -1;
      node.parent = undefined;
      node.children.length = 0;
    }

    // Walk each UI tree once. Carrying the nearest NavNode through wrappers
    // avoids searching the ancestor chain separately for every navigation node.
    for (const layout of this.entities.keys()) {
      if (!layout.parent || !this.entities.has(layout.parent)) {
        this.collect(world, layout);
      }
    }

    // Restore selection after the complete hierarchy has been built.
    for (const [node, target] of targets) {
      const index = node.children.findIndex(child => child.entity === target);
      node.selected = index >= 0 ? index : clamp(node.selected, 0, Math.max(0, node.children.length - 1));
    }

    for (const [node, selection] of selections) {
      if (!node.parent && selection.leaf !== undefined && !world.alive(selection.leaf)) {
        this.restore(node, selection);
      }
    }
  }

  /** Save a root's selected path so entity recreation can retain its position. */
  private snapshot(node: NavNode): SelectionSnapshot {
    const path: number[] = [];
    let branch: NavNode | undefined = node;

    while (branch && branch.children.length > 0) {
      path.push(branch.selected);
      branch = branch.children[branch.selected];
    }

    return { leaf: branch?.entity, path };
  }

  /** Entity identity was lost: replay indexes, clamping shortened subtrees. */
  private restore(node: NavNode, selection: SelectionSnapshot): void {
    for (const index of selection.path) {
      node.selected = clamp(index, 0, Math.max(0, node.children.length - 1));
      const child = node.children[node.selected];

      if (!child) {
        break;
      }

      node = child;
    }
  }

  /** Link navigation nodes in UI order, passing through ordinary UI wrappers. */
  private collect(world: World, layout: UiLayout, parent?: NavNode): void {
    const entity = this.entities.get(layout)!;
    const nodes = world.storage(UiNode);
    const navigation = world.storage(NavNode);

    if (nodes.get(entity).hidden()) {
      return;
    }

    if (navigation.has(entity)) {
      const node = navigation.get(entity);
      node.parent = node.root ? undefined : parent;
      node.index = node.parent?.children.length ?? 0;
      node.parent?.children.push(node);
      parent = node;
    }

    for (const child of layout.children) {
      if (this.entities.has(child)) {
        this.collect(world, child, parent);
      }
    }
  }

}
