import { Chain } from '../chain';


describe('Chain', () => {
  let vertices: number[];

  beforeEach(() => {
    vertices = [0, 1, 2, 3];
  });

  it('should retain the supplied coordinates', () => {
    const chain = new Chain(vertices);

    expect(chain.vertices).toBe(vertices);
  });

  it('should retain the supplied ghost coordinates', () => {
    const prev = { x: -2, y: -1 };
    const next = { x: 4, y: 5 };
    const chain = new Chain(vertices, false, prev, next);

    expect(chain.prev).toBe(prev);
    expect(chain.next).toBe(next);
  });

  it('should clone vertex coordinates independently', () => {
    const chain = new Chain(vertices);
    const clone = chain.clone().scale(2);

    expect(chain.vertices).toEqual([0, 1, 2, 3]);
    expect(clone.vertices).toEqual([0, 2, 4, 6]);
  });

  it('should clone ghost coordinates independently', () => {
    const chain = new Chain(vertices, false, { x: -2, y: -1 }, { x: 4, y: 5 });
    const clone = chain.clone().scale(2);

    expect(chain.prev).toEqual({ x: -2, y: -1 });
    expect(chain.next).toEqual({ x: 4, y: 5 });
    expect(clone.prev).toEqual({ x: -4, y: -2 });
    expect(clone.next).toEqual({ x: 8, y: 10 });
  });

  it('should preserve closure when cloned', () => {
    const chain = new Chain([0, 0, 2, 0, 0, 2], true);

    expect(chain.clone().closed).toBe(true);
  });

  it('should scale interleaved coordinates', () => {
    const chain = new Chain(vertices).scale(2);

    expect(chain.vertices).toEqual([0, 2, 4, 6]);
  });

  it('should scale ghost coordinates', () => {
    const chain = new Chain(vertices, false, { x: -2, y: -1 }, { x: 4, y: 5 }).scale(2);

    expect(chain.prev).toEqual({ x: -4, y: -2 });
    expect(chain.next).toEqual({ x: 8, y: 10 });
  });

  it('should shrink interleaved coordinates', () => {
    const chain = new Chain(vertices).shrink(2);

    expect(chain.vertices).toEqual([0, 0.5, 1, 1.5]);
  });

  it('should default its position to zero', () => {
    expect(new Chain(vertices)).toMatchObject({ x: 0, y: 0 });
  });

  it('should preserve its position when cloned', () => {
    const chain = new Chain(vertices, false, undefined, undefined, 3, 4);

    expect(chain.clone()).toMatchObject({ x: 3, y: 4 });
  });

  it('should preserve placement when scaling local coordinates', () => {
    const chain = new Chain(vertices, false, undefined, undefined, 3, 4).scale(2);

    expect(chain).toMatchObject({ x: 3, y: 4 });
  });

  it('should allow unchecked construction', () => {
    expect(() => new Chain([NaN, 0])).not.toThrow();
  });
});
