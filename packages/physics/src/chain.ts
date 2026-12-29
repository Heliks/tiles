import { Shape, TypeId, XY } from '@heliks/tiles-engine';


/**
 * A chain shape is a sequence of line segments that connect to each other.
 *
 * The chain has a one-sided collision, with the surface normal pointing to the right
 * side of the edge. Closed chains connect the last vertex to the first.
 *
 * @note
 * Chains are not allowed to self-intersect. If they do, their collision will no
 * longer work as expected.
 *
 * @note
 * A ghost vertex is a neighboring edge beyond an open chains endpoints (first or
 * last vertex).
 */
@TypeId('tiles_physics_chain')
export class Chain implements Shape {

  /**
   * @param vertices Local coordinates relative to x/y, stored as [x1, y1, x2, y2, ...].
   * @param closed Determines if the chain should be closed or remain open.
   * @param prev Ghost vertex from a previous vertex that connects to the start of this one.
   * @param next Ghost vertex from the next chain that connects to the end of this one.
   * @param x Local position along the x-axis; vertices and ghosts are relative to it.
   * @param y Local position along the y-axis.
   */
  constructor(
    public readonly vertices: number[],
    public readonly closed = false,
    public readonly prev?: XY,
    public readonly next?: XY,
    public x = 0,
    public y = 0
  ) {}

  /** @inheritDoc */
  public clone(): Chain {
    return new Chain(
      this.vertices.slice(),
      this.closed,
      this.prev && { x: this.prev.x, y: this.prev.y },
      this.next && { x: this.next.x, y: this.next.y },
      this.x,
      this.y
    );
  }

  /** @inheritDoc */
  public scale(factor: number): this {
    if (! Number.isFinite(factor) || factor <= 0) {
      throw new Error('Chain scale must be positive and finite.');
    }

    for (let index = 0; index < this.vertices.length; index++) {
      this.vertices[index] *= factor;
    }

    if (this.prev) {
      this.prev.x *= factor;
      this.prev.y *= factor;
    }

    if (this.next) {
      this.next.x *= factor;
      this.next.y *= factor;
    }

    return this;
  }

  /** @inheritDoc */
  public shrink(factor: number): this {
    return this.scale(1 / factor);
  }

}
