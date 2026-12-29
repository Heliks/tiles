import { Display } from '@heliks/flex';
import { Entity, Parent, runtime, World } from '@heliks/tiles-engine';
import { UiNode } from '../../ui-node';
import { BuildNavTree } from '../build-nav-tree';
import { moveNavigation, NavAxis, NavDirection, NavNode } from '../nav-node';


describe('BuildNavTree', () => {
  let world: World;
  let system: BuildNavTree;
  let root: Entity;

  beforeEach(() => {
    world = runtime().build().world;
    root = world.insert(new UiNode(), new NavNode(NavAxis.Vertical, true));
    system = new BuildNavTree();
    system.boot(world);
  });

  function node(parent = root, axis?: NavAxis, focusable = true): Entity {
    const view = new UiNode();
    const entity = world.insert(view, new Parent(parent));
    world.storage(UiNode).get(parent).layout.append(view.layout);

    if (axis !== undefined || focusable) {
      world.attach(entity, new NavNode(axis));
    }

    return entity;
  }

  function collect(): void {
    world.update();
    system.update(world);
  }

  function focused(): Entity | undefined {
    return world.storage(NavNode).get(root).resolve()?.entity;
  }

  it('assigns indexes in rendered tree order instead of entity insertion order', () => {
    const first = node();
    const second = node();
    const layout = world.storage(UiNode).get(root).layout;
    layout.remove(world.storage(UiNode).get(first).layout).append(world.storage(UiNode).get(first).layout);

    collect();

    expect(world.storage(NavNode).get(root).children.map(child => child.entity)).toEqual([second, first]);
    expect(world.storage(NavNode).get(second).index).toBe(0);
  });

  it('collects focusable descendants through ordinary wrappers', () => {
    const wrapper = node(root, undefined, false);
    const child = node(wrapper);

    collect();

    expect(world.storage(NavNode).get(root).children.map(child => child.entity)).toEqual([child]);
  });

  it('treats a nested context as one parent entry', () => {
    const nested = node(root, NavAxis.Vertical);
    node(nested);
    node(nested);

    collect();

    expect(world.storage(NavNode).get(root).children.map(child => child.entity)).toEqual([nested]);
  });

  it('links a nested context to its parent branch', () => {
    const nested = node(root, NavAxis.Vertical);
    node(nested);
    collect();
    const tree = world.storage(NavNode).get(root);

    expect(tree.children[0].parent).toBe(tree);
  });

  it('links a focusable leaf to its containing branch', () => {
    const nested = node(root, NavAxis.Vertical);
    node(nested);
    collect();
    const tree = world.storage(NavNode).get(nested);

    expect(tree.children[0].parent).toBe(tree);
  });

  it('uses the same component for a context and a focusable leaf', () => {
    const nested = node(root, NavAxis.Vertical);
    const item = node(nested);
    collect();
    const context = world.storage(NavNode).get(nested);

    expect(context.children[0]).toBe(world.storage(NavNode).get(item));
  });

  it('reuses navigation nodes when collecting an unchanged tree', () => {
    const item = node();
    collect();
    const previous = world.storage(NavNode).get(item);

    collect();

    expect(world.storage(NavNode).get(root).children[0]).toBe(previous);
  });

  it('skips collection when the UI structure is unchanged', () => {
    node();
    collect();
    const tree = world.storage(NavNode).get(root);
    const append = jest.spyOn(tree.children, 'push');

    collect();

    expect(append).not.toHaveBeenCalled();
  });

  it('keeps selection changes from rebuilding the tree', () => {
    node();
    node();
    collect();
    const tree = world.storage(NavNode).get(root);
    const append = jest.spyOn(tree.children, 'push');
    tree.next();

    collect();

    expect(append).not.toHaveBeenCalled();
  });

  it('rebuilds after explicit invalidation', () => {
    node();
    collect();
    const tree = world.storage(NavNode).get(root);
    const append = jest.spyOn(tree.children, 'push');
    system.invalidate();

    collect();

    expect(append).toHaveBeenCalledTimes(1);
  });

  it('collects navigation added to an existing UI node', () => {
    const item = node(root, undefined, false);
    collect();
    world.attach(item, new NavNode());

    system.invalidate();
    collect();

    expect(focused()).toBe(item);
  });

  it('updates navigation after changing visibility', () => {
    const first = node();
    const second = node();
    collect();
    world.storage(UiNode).get(first).style.display = Display.None;

    system.invalidate();
    collect();

    expect(focused()).toBe(second);
  });

  it('updates indexes after reordering existing UI nodes', () => {
    const first = node();
    const second = node();
    collect();
    const layout = world.storage(UiNode).get(root).layout;
    layout.appendAt(world.storage(UiNode).get(second).layout, 0);

    system.invalidate();
    collect();

    expect(world.storage(NavNode).get(first).index).toBe(1);
  });

  it('updates navigation after reparenting an existing UI node', () => {
    const left = node(root, NavAxis.Vertical);
    const right = node(root, NavAxis.Vertical);
    const item = node(left);
    collect();
    const layout = world.storage(UiNode).get(item).layout;
    world.storage(UiNode).get(left).layout.remove(layout);
    world.storage(UiNode).get(right).layout.append(layout);

    system.invalidate();
    collect();

    expect(world.storage(NavNode).get(item).parent).toBe(world.storage(NavNode).get(right));
  });

  it('excludes a leaf after its navigation component is removed', () => {
    const item = node();
    collect();
    world.storage(NavNode).remove(item);

    system.invalidate();
    collect();

    expect(world.storage(NavNode).get(root).children).toEqual([]);
  });

  it('traverses the collected tree without accessing the world', () => {
    node();
    const nested = node(root, NavAxis.Vertical);
    const item = node(nested);
    collect();
    const tree = world.storage(NavNode).get(root);

    // Once built, the tree contains everything needed to enter the next context.
    tree.next();

    expect(tree.resolve()?.entity).toBe(item);
  });

  it('resolves selection from each context selected index', () => {
    node();
    const nested = node(root, NavAxis.Vertical);
    node(nested);
    const item = node(nested);
    collect();
    const tree = world.storage(NavNode).get(root);
    tree.selected = 1;
    world.storage(NavNode).get(nested).selected = 1;

    expect(tree.resolve()?.entity).toBe(item);
  });

  it('enters a nested context and continues after it when reaching its end', () => {
    const first = node();
    const second = node();
    const nested = node(root, NavAxis.Vertical);
    const inner0 = node(nested);
    const inner1 = node(nested);
    const last = node();
    collect();
    const trace = [focused()];

    moveNavigation(world, root, NavDirection.Down);
    trace.push(focused());
    moveNavigation(world, root, NavDirection.Down);
    trace.push(focused());
    moveNavigation(world, root, NavDirection.Down);
    trace.push(focused());
    moveNavigation(world, root, NavDirection.Down);
    trace.push(focused());

    expect(trace).toEqual([first, second, inner0, inner1, last]);
  });

  it('enters the last nested leaf when navigating backwards', () => {
    node();
    const nested = node(root, NavAxis.Vertical);
    node(nested);
    const last = node(nested);
    node();
    collect();
    moveNavigation(world, root, NavDirection.Down);
    moveNavigation(world, root, NavDirection.Down);
    moveNavigation(world, root, NavDirection.Down);

    moveNavigation(world, root, NavDirection.Up);

    expect(focused()).toBe(last);
  });

  it('uses the horizontal ancestor to switch between vertical lists', () => {
    const columns = node(root, NavAxis.Horizontal);
    const left = node(columns, NavAxis.Vertical);
    node(left);
    const right = node(columns, NavAxis.Vertical);
    const item = node(right);
    collect();

    moveNavigation(world, root, NavDirection.Right);

    expect(focused()).toBe(item);
  });

  it('selects an empty node even when it has an axis', () => {
    const item = node(root, NavAxis.Vertical);
    node();

    collect();

    expect(focused()).toBe(item);
  });

  it('excludes hidden subtrees', () => {
    const hidden = node(root, undefined, false);
    world.storage(UiNode).get(hidden).style.display = Display.None;
    node(hidden);
    const visible = node();

    collect();

    expect(focused()).toBe(visible);
  });

  it('keeps nested menu roots isolated from their parent menu', () => {
    const inner = node(root, NavAxis.Vertical);
    world.attach(inner, new NavNode(NavAxis.Vertical, true));
    node(inner);
    const outer = node();

    collect();

    expect(world.storage(NavNode).get(root).children.map(child => child.entity)).toEqual([outer]);
  });

  it('builds an isolated root subtree during the same hierarchy walk', () => {
    const inner = node();
    world.attach(inner, new NavNode(NavAxis.Vertical, true));
    const child = node(inner);

    collect();

    expect(world.storage(NavNode).get(inner).children[0]).toBe(world.storage(NavNode).get(child));
  });

  it('keeps an isolated root detached from its navigation parent', () => {
    const inner = node();
    world.attach(inner, new NavNode(NavAxis.Vertical, true));
    node(inner);

    collect();

    expect(world.storage(NavNode).get(inner).parent).toBeUndefined();
  });

  it('builds navigation below a UI root without a navigation component', () => {
    world.storage(NavNode).remove(root);
    const parent = node();
    const child = node(parent);

    collect();

    expect(world.storage(NavNode).get(parent).resolve().entity).toBe(child);
  });

  it('preserves the selected leaf when another node is inserted before it', () => {
    node();
    const selected = node();
    collect();
    moveNavigation(world, root, NavDirection.Down);
    const inserted = node();
    const layout = world.storage(UiNode).get(root).layout;
    layout.appendAt(world.storage(UiNode).get(inserted).layout, 0);

    collect();

    expect(focused()).toBe(selected);
  });

  it('preserves the nested index when a view rebuilds its entities', () => {
    const previous = node(root, NavAxis.Vertical);
    const old0 = node(previous);
    const old1 = node(previous);
    collect();
    moveNavigation(world, root, NavDirection.Down);
    world.storage(UiNode).get(root).layout.remove(world.storage(UiNode).get(previous).layout);
    world.destroy(old0);
    world.destroy(old1);
    world.destroy(previous);
    const replacement = node(root, NavAxis.Vertical);
    node(replacement);
    const item = node(replacement);

    collect();

    expect(focused()).toBe(item);
  });

  it('collects children beneath a node with the default axis', () => {
    const parent = node();
    const child = node(parent);

    collect();

    expect(world.storage(NavNode).get(parent).children[0]).toBe(world.storage(NavNode).get(child));
  });

  it('uses vertical navigation beneath a horizontal parent', () => {
    world.attach(root, new NavNode(NavAxis.Horizontal));
    const parent = node();
    node(parent);
    const child = node(parent);
    collect();

    world.storage(NavNode).get(parent).next();

    expect(focused()).toBe(child);
  });

  it('defaults the root to vertical navigation', () => {
    world.attach(root, new NavNode());
    node();
    const child = node();
    collect();

    world.storage(NavNode).get(root).next();

    expect(focused()).toBe(child);
  });

  it('continues beyond the children of a node with the default axis', () => {
    const parent = node();
    node(parent);
    const last = node();
    collect();

    world.storage(NavNode).get(root).next();

    expect(focused()).toBe(last);
  });

});
