import { Chain } from '../chain';
import { Material } from '../material';
import { RigidBody } from '../rigid-body';


describe('ChainBuilder', () => {
  let body: RigidBody;

  beforeEach(() => {
    body = new RigidBody();
  });

  it('should accept both coordinate and point arguments', () => {
    const chain = body.chain().add(0, 0).add({ x: 2, y: 0 }).build();

    expect(chain.vertices).toEqual([0, 0, 2, 0]);
  });

  it('should attach the returned chain as a collider', () => {
    const chain = body.chain().add(0, 0).add(2, 0).build();

    expect(chain).toBeInstanceOf(Chain);
    expect(body.colliders[0].shape).toBe(chain);
  });

  it('should defer attachment until build', () => {
    body.chain().add(0, 0).add(2, 0);

    expect(body.colliders).toHaveLength(0);
  });

  it('should inherit collider defaults from the body', () => {
    body.material = new Material(1, 2, 3);
    body.group = 4;
    body.mask = 8;
    body.chain().add(0, 0).add(2, 0).build();

    expect(body.colliders[0]).toMatchObject({ material: body.material, group: 4, mask: 8 });
  });

  it('should mark an existing body for rebuilding', () => {
    body.dirty = false;
    body.chain().add(0, 0).add(2, 0).build();

    expect(body.dirty).toBe(true);
  });

  it('should copy points when added', () => {
    const point = { x: 2, y: 0 };
    const builder = body.chain().add(0, 0).add(point);
    point.x = NaN;

    expect(builder.build().vertices).toEqual([0, 0, 2, 0]);
  });

  it('should keep built coordinates independent of later builder additions', () => {
    const builder = body.chain().add(0, 0).add(2, 0);
    const chain = builder.build();
    builder.add(4, 0);

    expect(chain.vertices).toEqual([0, 0, 2, 0]);
  });

  it('should preserve loop configuration', () => {
    const chain = body.chain(true).add(0, 0).add(2, 0).add(1, 2).build();

    expect(chain.closed).toBe(true);
  });

  it('should preserve ghost coordinates', () => {
    const prev = { x: -2, y: 0 };
    const next = { x: 4, y: 0 };
    const chain = body.chain(false, prev, next).add(0, 0).add(2, 0).build();

    expect(chain.prev).toEqual(prev);
    expect(chain.next).toEqual(next);
  });

  it('should reject duplicate consecutive vertices', () => {
    expect(() => body.chain().add(0, 0).add(0, 0)).toThrow('nonzero');
  });

  it('should reject an open chain with insufficient vertices', () => {
    expect(() => body.chain().add(0, 0).build()).toThrow('at least');
  });

  it('should reject a loop with insufficient vertices', () => {
    expect(() => body.chain(true).add(0, 0).add(2, 0).build()).toThrow('at least');
  });

  it('should reject an explicitly repeated loop endpoint', () => {
    expect(() => body.chain(true).add(0, 0).add(2, 0).add(1, 2).add(0, 0).build()).toThrow('repeat');
  });

  it('should reject a ghost vertex coinciding with its endpoint', () => {
    expect(() => body.chain(false, undefined, { x: 2, y: 0 }).add(0, 0).add(2, 0).build()).toThrow('ghost');
  });

  it('should reject crossing edges', () => {
    expect(() => body.chain().add(0, 0).add(2, 2).add(0, 2).add(2, 0).build()).toThrow('self-intersect');
  });

  it('should reject a crossing introduced by the closing edge', () => {
    expect(() => body.chain(true).add(0, 0).add(2, 0).add(0, 2).add(2, 2).build()).toThrow('self-intersect');
  });

  it('should reject overlapping adjacent edges', () => {
    expect(() => body.chain().add(0, 0).add(2, 0).add(1, 0).build()).toThrow('overlap');
  });

  it('should allow straight continuation between adjacent edges', () => {
    expect(() => body.chain().add(0, 0).add(2, 0).add(4, 0).build()).not.toThrow();
  });

  it('should leave the body unchanged after failed validation', () => {
    body.dirty = false;
    const builder = body.chain().add(0, 0);
    expect(() => builder.build()).toThrow();

    expect(body.colliders).toHaveLength(0);
    expect(body.dirty).toBe(false);
  });
});
