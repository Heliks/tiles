import { NavAxis, NavDirection, NavNode } from '../nav-node';


/** Link nodes as the collector would, without requiring a world or UI layouts. */
function branch(axis: NavAxis, ...children: NavNode[]): NavNode {
  const node = new NavNode(axis);
  node.children.push(...children);
  children.forEach((child, index) => {
    child.parent = node;
    child.index = index;
  });

  return node;
}


describe('NavNode', () => {
  describe('resolve', () => {
    it('returns a node without children', () => {
      const node = new NavNode();

      expect(node.resolve()).toBe(node);
    });

    it('returns an empty root', () => {
      const node = new NavNode(NavAxis.Vertical, true);

      expect(node.resolve()).toBe(node);
    });

    it('follows the selected index at every level', () => {
      const selected = new NavNode();
      const nested = branch(NavAxis.Vertical, new NavNode(), selected);
      const root = branch(NavAxis.Vertical, new NavNode(), nested);
      root.selected = 1;
      nested.selected = 1;

      expect(root.resolve()).toBe(selected);
    });

    it('resolves a negative selection to the first child', () => {
      const first = new NavNode();
      const root = branch(NavAxis.Vertical, first, new NavNode());
      root.selected = -1;

      expect(root.resolve()).toBe(first);
    });

    it('resolves a selection beyond the last child', () => {
      const last = new NavNode();
      const root = branch(NavAxis.Vertical, new NavNode(), last);
      root.selected = 5;

      expect(root.resolve()).toBe(last);
    });

    it('leaves out-of-range selections unchanged at every level', () => {
      const nested = branch(NavAxis.Vertical, new NavNode(), new NavNode());
      const root = branch(NavAxis.Vertical, new NavNode(), nested);
      root.selected = 5;
      nested.selected = -1;

      root.resolve();

      expect(root.selected).toBe(5);
      expect(nested.selected).toBe(-1);
    });

    it('resolves selection after the selected child is removed', () => {
      const remaining = new NavNode();
      const root = branch(NavAxis.Vertical, remaining, new NavNode());
      root.selected = 1;
      root.children.pop();

      expect(root.resolve()).toBe(remaining);
    });
  });

  describe('move', () => {
    it('dispatches down to next', () => {
      const root = branch(NavAxis.Vertical, new NavNode(), new NavNode());
      const next = jest.spyOn(root, 'next');

      root.move(NavDirection.Down);

      expect(next).toHaveBeenCalledTimes(1);
    });

    it('dispatches up to prev', () => {
      const root = branch(NavAxis.Vertical, new NavNode(), new NavNode());
      const prev = jest.spyOn(root, 'prev');

      root.move(NavDirection.Up);

      expect(prev).toHaveBeenCalledTimes(1);
    });

    it('dispatches right to the horizontal ancestor next', () => {
      const nested = branch(NavAxis.Vertical, new NavNode());
      const root = branch(NavAxis.Horizontal, nested, new NavNode());
      const next = jest.spyOn(root, 'next');

      root.move(NavDirection.Right);

      expect(next).toHaveBeenCalledTimes(1);
    });

    it('dispatches left to the horizontal ancestor prev', () => {
      const nested = branch(NavAxis.Vertical, new NavNode());
      const root = branch(NavAxis.Horizontal, nested, new NavNode());
      const prev = jest.spyOn(root, 'prev');

      root.move(NavDirection.Left);

      expect(prev).toHaveBeenCalledTimes(1);
    });
  });

  describe('next / prev', () => {
    it('moves down to the next child', () => {
      const next = new NavNode();
      const root = branch(NavAxis.Vertical, new NavNode(), next);

      root.next();

      expect(root.resolve()).toBe(next);
    });

    it('moves up to the previous child', () => {
      const previous = new NavNode();
      const root = branch(NavAxis.Vertical, previous, new NavNode());
      root.selected = 1;

      root.prev();

      expect(root.resolve()).toBe(previous);
    });

    it('moves right to the next child', () => {
      const next = new NavNode();
      const root = branch(NavAxis.Horizontal, new NavNode(), next);

      root.next();

      expect(root.resolve()).toBe(next);
    });

    it('moves left to the previous child', () => {
      const previous = new NavNode();
      const root = branch(NavAxis.Horizontal, previous, new NavNode());
      root.selected = 1;

      root.prev();

      expect(root.resolve()).toBe(previous);
    });

    it('stays at the first child when moving backwards', () => {
      const first = new NavNode();
      const root = branch(NavAxis.Vertical, first, new NavNode());

      root.prev();

      expect(root.resolve()).toBe(first);
    });

    it('stays at the last child when moving forwards', () => {
      const last = new NavNode();
      const root = branch(NavAxis.Vertical, new NavNode(), last);
      root.selected = 1;

      root.next();

      expect(root.resolve()).toBe(last);
    });



    it('keeps an empty tree selected when moving', () => {
      const root = new NavNode();

      root.next();

      expect(root.resolve()).toBe(root);
    });

    it('enters the first leaf of a nested subtree when moving forwards', () => {
      const first = new NavNode();
      const nested = branch(NavAxis.Vertical, first, new NavNode());
      const root = branch(NavAxis.Vertical, new NavNode(), nested);
      // Re-entering a subtree resets its previously selected child.
      nested.selected = 1;

      root.next();

      expect(root.resolve()).toBe(first);
    });

    it('enters the last leaf of a nested subtree when moving backwards', () => {
      const last = new NavNode();
      const nested = branch(NavAxis.Vertical, new NavNode(), last);
      const root = branch(NavAxis.Vertical, nested, new NavNode());
      root.selected = 1;

      root.prev();

      expect(root.resolve()).toBe(last);
    });

    it('continues to the parent sibling after reaching a subtree end', () => {
      const nested = branch(NavAxis.Vertical, new NavNode(), new NavNode());
      const next = new NavNode();
      const root = branch(NavAxis.Vertical, nested, next);
      nested.selected = 1;

      root.next();

      expect(root.resolve()).toBe(next);
    });

    it('continues to the parent sibling before a subtree beginning', () => {
      const previous = new NavNode();
      const nested = branch(NavAxis.Vertical, new NavNode(), new NavNode());
      const root = branch(NavAxis.Vertical, previous, nested);
      root.selected = 1;

      root.prev();

      expect(root.resolve()).toBe(previous);
    });

    it('uses a horizontal ancestor to switch between vertical subtrees', () => {
      const left = branch(NavAxis.Vertical, new NavNode(), new NavNode());
      const item = new NavNode();
      const right = branch(NavAxis.Vertical, item, new NavNode());
      const root = branch(NavAxis.Horizontal, left, right);

      root.next();

      expect(root.resolve()).toBe(item);
    });

    it('keeps vertical movement inside a vertical subtree of a horizontal parent', () => {
      const item = new NavNode();
      const nested = branch(NavAxis.Vertical, new NavNode(), item);
      const root = branch(NavAxis.Horizontal, nested, new NavNode());

      nested.next();

      expect(root.resolve()).toBe(item);
    });

    it('descends through multiple levels when entering a subtree', () => {
      const item = new NavNode();
      const inner = branch(NavAxis.Vertical, item, new NavNode());
      const outer = branch(NavAxis.Vertical, inner, new NavNode());
      const root = branch(NavAxis.Vertical, new NavNode(), outer);
      outer.selected = 1;
      inner.selected = 1;

      root.next();

      expect(root.resolve()).toBe(item);
    });
  });
});
