import { XY } from '@heliks/tiles-engine';
import { Chain } from './chain';


interface ChainBuilderTarget {
  dirty: boolean;
  attach(chain: Chain): void;
}

function isPoint(value: XY | number): value is XY {
  return typeof value === 'object';
}

/** @internal */
export class ChainBuilder {

  /** Coordinates of the chains' vertices stored as a continuous array. */
  private readonly vertices: number[] = [];

  /**
   * @param target Target where the collider will be attached to.
   * @param closed Determines if the chain should be closed or remain open.
   * @param prev Ghost vertex from a previous vertex that connects to the start of this one.
   * @param next Ghost vertex from the next chain that connects to the end of this one.
   */
  constructor(
    private readonly target: ChainBuilderTarget,
    private readonly closed: boolean,
    private readonly prev?: XY,
    private readonly next?: XY
  ) {}

  /** Adds the given `x` and `y` position as a vertex to the chain. */
  public add(x: number, y: number): ChainBuilder;

  /** Adds a `point` as vertex to the chain. */
  public add(point: XY): ChainBuilder;

  /** @internal */
  public add(p1: number | XY, p2?: number): ChainBuilder {
    let x;
    let y;

    if (isPoint(p1)) {
      x = p1.x;
      y = p1.y;
    }
    else {
      x = p1;
      y = p2!;
    }

    const count = this.vertices.length;

    if (count > 0) {
      const lx = this.vertices[this.vertices.length - 2];
      const ly = this.vertices[this.vertices.length - 1];

      if (lx === x && ly === y) {
        throw new Error('Chain edges must have nonzero length.');
      }
    }

    this.vertices.push(x, y);

    return this;
  }

  public build(): Chain {
    const vertices = this.vertices;
    const count = vertices.length / 2;

    // Make sure that the chain has at least 2 vertices. Closed chains require 3 to
    // connect them back to the first vertex.
    if (count < (this.closed ? 3 : 2)) {
      throw new Error('A chain needs at least two vertices, or three for a loop.');
    }

    if (this.prev) {
      if (! this.closed && this.prev.x === vertices[0] && this.prev.y === vertices[1]) {
        throw new Error('Prev ghost vertex and first chain vertex must be different.');
      }
    }

    if (this.next) {
      if (!this.closed && this.next.x === vertices[vertices.length - 2] && this.next.y === vertices[vertices.length - 1]) {
        throw new Error('Next ghost vertex and last chain vertex must be different.');
      }
    }

    if (this.closed && vertices[vertices.length - 2] === vertices[0] && vertices[vertices.length - 1] === vertices[1]) {
      throw new Error('Do not repeat the first vertex when closing a chain.');
    }

    const edges = count - Number(! this.closed);

    for (let index = 0; index < edges; index++) {
      const a = index * 2;
      const b = ((index + 1) % count) * 2;
      const c = ((index + 2) % count) * 2;

      if ((this.closed || index + 1 < edges) && this.cross(a, b, c) === 0 &&
        (vertices[a] - vertices[b]) * (vertices[c] - vertices[b]) +
        (vertices[a + 1] - vertices[b + 1]) * (vertices[c + 1] - vertices[b + 1]) > 0) {
        throw new Error('Adjacent chain edges must not overlap.');
      }

      for (let other = index + 2; other < edges; other++) {
        if (this.closed && index === 0 && other === edges - 1) {
          continue;
        }

        if (this.intersects(a, b, other * 2, ((other + 1) % count) * 2)) {
          throw new Error('Chain edges must not self-intersect.');
        }
      }
    }

    const chain = new Chain(
      this.vertices,
      this.closed,
      this.prev,
      this.next
    );

    this.target.attach(chain);
    this.target.dirty = true;

    return chain;
  }

  private cross(a: number, b: number, c: number): number {
    const vertices = this.vertices;

    return (vertices[b] - vertices[a]) * (vertices[c + 1] - vertices[a + 1]) -
      (vertices[b + 1] - vertices[a + 1]) * (vertices[c] - vertices[a]);
  }

  private intersects(a: number, b: number, c: number, d: number): boolean {
    const vertices = this.vertices;

    if (Math.max(vertices[a], vertices[b]) < Math.min(vertices[c], vertices[d]) ||
      Math.max(vertices[c], vertices[d]) < Math.min(vertices[a], vertices[b]) ||
      Math.max(vertices[a + 1], vertices[b + 1]) < Math.min(vertices[c + 1], vertices[d + 1]) ||
      Math.max(vertices[c + 1], vertices[d + 1]) < Math.min(vertices[a + 1], vertices[b + 1])) {
      return false;
    }

    return Math.sign(this.cross(a, b, c)) * Math.sign(this.cross(a, b, d)) <= 0 &&
      Math.sign(this.cross(c, d, a)) * Math.sign(this.cross(c, d, b)) <= 0;
  }

}
