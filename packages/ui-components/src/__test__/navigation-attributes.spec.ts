import { runtime } from '@heliks/tiles-engine';
import { NavAxis, NavNode, UiNode } from '@heliks/tiles-ui';
import { assignJsxAttributes } from '../attributes';


describe('navigation attributes', () => {
  it('configures horizontal navigation on a focusable node', () => {
    const world = runtime().build().world;
    const node = new UiNode();
    const entity = world.insert(node);

    assignJsxAttributes(world, entity, node, { focusable: true, navigate: NavAxis.Horizontal });

    expect(world.storage(NavNode).get(entity).axis).toBe(NavAxis.Horizontal);
  });

  it('marks an ordinary node as focusable', () => {
    const world = runtime().build().world;
    const node = new UiNode();
    const entity = world.insert(node);

    assignJsxAttributes(world, entity, node, { focusable: true });

    expect(world.storage(NavNode).has(entity)).toBe(true);
  });

  it('defaults a focusable node to vertical navigation', () => {
    const world = runtime().build().world;
    const node = new UiNode();
    const entity = world.insert(node);

    assignJsxAttributes(world, entity, node, { focusable: true });

    expect(world.storage(NavNode).get(entity).axis).toBe(NavAxis.Vertical);
  });

  it('excludes a node with focusable disabled from navigation', () => {
    const world = runtime().build().world;
    const node = new UiNode();
    const entity = world.insert(node);

    assignJsxAttributes(world, entity, node, { focusable: false, navigate: NavAxis.Horizontal });

    expect(world.storage(NavNode).has(entity)).toBe(false);
  });

  it('does not add a navigation node for a direction alone', () => {
    const world = runtime().build().world;
    const node = new UiNode();
    const entity = world.insert(node);

    assignJsxAttributes(world, entity, node, { navigate: NavAxis.Horizontal });

    expect(world.storage(NavNode).has(entity)).toBe(false);
  });

});
