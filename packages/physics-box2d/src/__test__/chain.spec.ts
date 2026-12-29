import { B2ChainShape, B2World } from '@heliks/box2d';
import { Transform } from '@heliks/tiles-engine';
import { Chain, Collider, ContactEvents, Material, RigidBody, RigidBodyType } from '@heliks/tiles-physics';
import { Box2dBodyFactory } from '../box2d-body-factory';
import { Box2dContactListener } from '../box2d-contact-listener';
import { b2ParseShape } from '../utils';


describe('Box2D chains', () => {
  const vertices = [-2, 0, 0, 0, 2, 0];

  it('should extrapolate ghost vertices for an open chain', () => {
    const shape = b2ParseShape(new Chain(vertices)) as B2ChainShape;

    expect(shape.GetChildCount()).toBe(2);
    expect(shape.m_prevVertex).toMatchObject({ x: -4, y: 0 });
    expect(shape.m_nextVertex).toMatchObject({ x: 4, y: 0 });
  });

  it('should preserve explicit ghost vertices', () => {
    const shape = b2ParseShape(new Chain(vertices, false, { x: -3, y: 1 }, { x: 3, y: 1 })) as B2ChainShape;

    expect(shape.m_prevVertex).toMatchObject({ x: -3, y: 1 });
    expect(shape.m_nextVertex).toMatchObject({ x: 3, y: 1 });
  });

  it('should close a loop automatically', () => {
    const shape = b2ParseShape(new Chain([-2, 0, 2, 0, 0, 2], true)) as B2ChainShape;

    expect(shape.GetChildCount()).toBe(3);
    expect(shape.m_vertices[3]).toEqual(shape.m_vertices[0]);
  });

  it('should apply an open chain offset to its vertices', () => {
    const shape = b2ParseShape(new Chain(vertices, false, undefined, undefined, 3, 4)) as B2ChainShape;

    expect(shape.m_vertices).toMatchObject([{ x: 1, y: 4 }, { x: 3, y: 4 }, { x: 5, y: 4 }]);
  });

  it('should apply an open chain offset to its generated ghosts', () => {
    const shape = b2ParseShape(new Chain(vertices, false, undefined, undefined, 3, 4)) as B2ChainShape;

    expect(shape.m_prevVertex).toMatchObject({ x: -1, y: 4 });
    expect(shape.m_nextVertex).toMatchObject({ x: 7, y: 4 });
  });

  it('should apply an open chain offset to explicit ghosts', () => {
    const shape = b2ParseShape(new Chain(vertices, false, { x: -3, y: 1 }, { x: 3, y: 1 }, 3, 4)) as B2ChainShape;

    expect(shape.m_prevVertex).toMatchObject({ x: 0, y: 5 });
    expect(shape.m_nextVertex).toMatchObject({ x: 6, y: 5 });
  });

  it('should apply a closed chain offset to its closing edge', () => {
    const shape = b2ParseShape(new Chain([-2, 0, 2, 0, 0, 2], true, undefined, undefined, 3, 4)) as B2ChainShape;

    expect(shape.m_vertices).toMatchObject([{ x: 1, y: 4 }, { x: 5, y: 4 }, { x: 3, y: 6 }, { x: 1, y: 4 }]);
    expect(shape.m_prevVertex).toMatchObject({ x: 3, y: 6 });
    expect(shape.m_nextVertex).toMatchObject({ x: 5, y: 4 });
  });

  it('should not modify source coordinates while applying the offset', () => {
    const source = new Chain([...vertices], false, { x: -3, y: 1 }, { x: 3, y: 1 }, 3, 4);
    const copy = source.clone();
    b2ParseShape(source);

    expect(source).toEqual(copy);
  });

  it('should let a body pass through the back of a chain', () => {
    const world = new B2World({ x: 0, y: -10 });
    const factory = new Box2dBodyFactory(world);
    const ground = new RigidBody(RigidBodyType.Static);
    ground.attach(Collider.chain(vertices));
    factory.createBody(1, ground);
    const body = new RigidBody(RigidBodyType.Dynamic, new Material(1, 0, 0));
    body.attach(Collider.circle(0.5));
    const transform = new Transform();
    transform.world.y = 2;
    const moving = factory.createBody(2, body, transform);

    for (let index = 0; index < 60; index++) {
      world.Step(1 / 60, 8, 3);
    }

    expect(moving.GetPosition().y).toBeLessThan(-1);
  });

  it('should support a body resting across a segment join', () => {
    const world = new B2World({ x: 0, y: 10 });
    const factory = new Box2dBodyFactory(world);
    world.SetContactListener(new Box2dContactListener(new ContactEvents()));
    const ground = new RigidBody(RigidBodyType.Static);
    ground.attach(Collider.chain(vertices));
    const floor = factory.createBody(1, ground);
    const body = new RigidBody(RigidBodyType.Dynamic, new Material(1, 0, 0));
    body.attach(Collider.rect(1, 1));
    const transform = new Transform();
    transform.world.y = -2;
    const moving = factory.createBody(2, body, transform);

    for (let index = 0; index < 120; index++) {
      world.Step(1 / 60, 8, 3);
    }

    expect(moving.GetPosition().y).toBeCloseTo(-0.515, 1);
    expect(body.contacts).toHaveLength(1);
    expect(floor.GetFixtureList()!.GetNext()).toBeNull();
  });
});
