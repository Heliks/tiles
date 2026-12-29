import { clamp, Entity, World } from '@heliks/tiles-engine';


export enum NavAxis {
  Horizontal,
  Vertical
}

export enum NavDirection {
  Down,
  Left,
  Right,
  Up
}

/** Returns the {@link NavAxis} from a {@link NavDirection}. */
function getNavAxis(direction: NavDirection): NavAxis {
  return direction === NavDirection.Left || direction === NavDirection.Right
    ? NavAxis.Horizontal
    : NavAxis.Vertical;
}

/** Returns `true` if `direction` is a backwards motion (left or up). */
function isBackwards(direction: NavDirection): boolean {
  return direction === NavDirection.Left || direction === NavDirection.Up;
}

/**
 * A {@link UiNode} with this component will participate in the navigation tree.
 */
export class NavNode {

  /** Contains all children of this node, in order of their position in the layout. */
  public readonly children: NavNode[] = [];

  /** THe owner of this component. Will be assigned when the navigation tree is being built. */
  public entity!: Entity;

  /** Position among the parent's children, or -1 while detached from the tree. */
  public index = -1;

  /** Parent of this node, if any. */
  public parent?: NavNode;

  /** Index of the selected child. */
  public selected = 0;

  /**
   * @param axis Direction used to move among this node's children.
   * @param root Indicates if this node is the root of a tree.
   */
  constructor(
    public readonly axis: NavAxis = NavAxis.Vertical,
    public readonly root = false
  ) {}

  /**
   * Resolves the currently selected leaf within this subtree.
   *
   * If the selected node has children, it will follow the tree until it reaches a node
   * that is a leaf. If this node is a leaf itself, it will return itself.
   *
   * Out-of-range indexes resolve to the nearest valid child.
   *
   * @example
   * ```ts
   * // Given the following tree:
   * // - menu (selected index = 1)
   * // --- foo1
   * // --- foo2 (selected index = 0)
   * // ------ bar1
   * // ------ bar2
   *
   * // Get the NavNode of the menu.
   * const menu = world.storage(NavNode).get(entity);
   *
   * // Returns the NavNode of "bar1"
   * console.log(menu.resolve());
   * ```
   */
  public resolve(): NavNode {
    if (this.children.length === 0) {
      return this;
    }

    const index = clamp(this.selected, 0, this.children.length - 1);

    return this.children[index].resolve();
  }

  /**
   * Moves the current {@link selected selection} along the given `direction`.
   *
   * @see prev
   * @see next
   */
  public move(direction: NavDirection): void {
    const axis = getNavAxis(direction);

    let node = this.resolve().parent;

    while (node && node.axis !== axis) {
      node = node.parent;
    }

    if (isBackwards(direction)) {
      node?.prev();
    }
    else {
      node?.next();
    }
  }

  /**
   * Select the next leaf along this node's axis, entering subtrees at their first
   * leaf. At a boundary, continue through ancestors with a matching axis.
   *
   * @example
   * ```ts
   * const tree = world.storage(NavNode).get(root);
   * tree.next(); // Forward along tree.axis.
   * const selected = tree.resolve().entity;
   * ```
   */
  public next(): void {
    let branch = this.resolve().parent;

    while (branch) {
      const index = branch.selected + 1;
      const child = branch.children[index];

      if (branch.axis === this.axis && child) {
        branch.selected = index;

        child.enter(false);

        return;
      }

      branch = branch.parent;
    }
  }

  /**
   * Select the previous leaf along this node's axis, entering subtrees at their
   * last leaf. At a boundary, continue through ancestors with a matching axis.
   *
   * @example
   * ```ts
   * tree.prev(); // Backward along tree.axis.
   * ```
   */
  public prev(): void {
    let branch = this.resolve().parent;

    while (branch) {
      const index = branch.selected - 1;
      const child = branch.children[index];

      if (branch.axis === this.axis && child) {
        branch.selected = index;

        child.enter(true);

        return;
      }

      branch = branch.parent;
    }
  }

  /** Enter a subtree at its first or last leaf. */
  private enter(backwards: boolean): void {
    if (this.children.length === 0) {
      return;
    }

    this.selected = backwards ? this.children.length - 1 : 0;

    const child = this.children[this.selected];

    if (child) {
      child.enter(backwards);
    }
  }

}

/** Input adapter; traversal itself only needs the navigation tree. */
export function moveNavigation(world: World, root: Entity, direction: NavDirection): void {
  world.storage(NavNode).get(root).move(direction);
}
