import { B2BodyType, B2World } from '@heliks/box2d';
import { Transform } from '@heliks/tiles-engine';
import { Collider, Material, RigidBody } from '@heliks/tiles-physics';
import { Box2dBodyFactory } from '../box2d-body-factory';
import { Box2dRaycaster } from '../box2d-raycaster';
import { Box2dWorld } from '../box2d-world';


function setup(gravity = { x: 0, y: 0 }, component = RigidBody.dynamic(new Material(1, 0, 0))) {
  const world = new B2World(gravity);
  const factory = new Box2dBodyFactory(world);
  const create = jest.spyOn(factory, 'createBody');
  const physics = new Box2dWorld(world, {} as Box2dRaycaster, factory);
  const transform = new Transform();
  component.attach(Collider.rect(1, 1));
  physics.createBody(1, component, transform);
  const body = create.mock.results[0].value;
  return { world, physics, component, transform, body };
}

describe('zero-vector motion constraint', () => {
  it('takes effect before the next simulation step without a body sync', () => {
    const { physics, component, body } = setup({ x: 0, y: -10 });
    body.SetLinearVelocity({ x: 10, y: 10 });
    component.constraint = { x: 0, y: 0 };
    physics.update(1 / 60);

    expect(body.GetPosition()).toMatchObject({ x: 0, y: 0 });
    expect(body.GetType()).toBe(B2BodyType.B2_staticBody);
  });

  it('prevents displacement from gravity over repeated steps', () => {
    const { physics, component, body } = setup({ x: 0, y: -10 });
    component.constraint = { x: 0, y: 0 };

    for (let index = 0; index < 120; index++) {
      physics.update(1 / 60);
    }

    expect(body.GetPosition()).toMatchObject({ x: 0, y: 0 });
  });

  it('ignores queued forces, impulses, and explicit velocity while constrained', () => {
    const { physics, component, transform, body } = setup();
    component.constraint = { x: 0, y: 0 };
    component.applyForce(500, 500).impulse(50, 50).setVelocity(10, 10);
    physics.updateEntityBody(1, component, transform);
    physics.update(1 / 60);

    expect(body.GetPosition()).toMatchObject({ x: 0, y: 0 });
    expect(body.GetLinearVelocity()).toMatchObject({ x: 0, y: 0 });
  });

  it('retains collisions with a moving dynamic body without being pushed', () => {
    const { world, physics, component, body } = setup();
    component.constraint = { x: 0, y: 0 };
    const moving = RigidBody.dynamic(new Material(1, 0, 0)).attach(Collider.rect(1, 1));
    const factory = new Box2dBodyFactory(world);
    const transform = new Transform(-3, 0);
    const other = factory.createBody(2, moving, transform);
    other.SetLinearVelocity({ x: 5, y: 0 });

    for (let index = 0; index < 90; index++) {
      physics.update(1 / 60);
    }

    expect(body.GetPosition()).toMatchObject({ x: 0, y: 0 });
    expect(other.GetPosition().x).toBeLessThan(-0.9);
    expect(body.GetContactList()).not.toBeNull();
  });

  it('restores dynamic simulation after the constraint is released', () => {
    const { physics, component, body } = setup({ x: 0, y: -10 });
    component.constraint = { x: 0, y: 0 };
    physics.update(1 / 60);
    component.constraint = undefined;
    physics.update(1 / 60);

    expect(body.GetType()).toBe(B2BodyType.B2_dynamicBody);
    expect(body.GetPosition().y).toBeLessThan(0);
  });

  it('restores the original kinematic body type', () => {
    const { physics, component, body } = setup({ x: 0, y: 0 }, RigidBody.kinematic());
    component.constraint = { x: 0, y: 0 };
    physics.update(1 / 60);
    component.constraint = undefined;
    physics.update(1 / 60);

    expect(body.GetType()).toBe(B2BodyType.B2_kinematicBody);
  });

  it('does not replay momentum or impulses on release', () => {
    const { physics, component, transform, body } = setup();
    body.SetLinearVelocity({ x: 10, y: 0 });
    component.constraint = { x: 0, y: 0 };
    physics.update(1 / 60);
    component.impulse(50, 0);
    physics.updateEntityBody(1, component, transform);
    component.constraint = undefined;
    physics.update(1 / 60);

    expect(body.GetPosition()).toMatchObject({ x: 0, y: 0 });
    expect(body.GetLinearVelocity()).toMatchObject({ x: 0, y: 0 });
  });
});
