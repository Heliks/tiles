/* eslint-disable new-cap */
import { B2Body, B2BodyType } from '@heliks/box2d';
import { Transform, Vec2 } from '@heliks/tiles-engine';
import { RigidBody } from '@heliks/tiles-physics';
import { b2ParseBodyType } from './utils';


/** Apply persistent motion policy before simulation, including collision solving. */
export function syncBodyConstraint(body: B2Body, component: RigidBody): void {
  const locked = component.constraint?.x === 0 && component.constraint.y === 0;
  const type = locked ? B2BodyType.B2_staticBody : b2ParseBodyType(component.type);

  if (body.GetType() !== type) {
    body.SetType(type);
    body.SetLinearVelocity({ x: 0, y: 0 });
    body.SetAngularVelocity(0);
  }

  if (locked) {
    component.clearMotion();
    body.SetLinearVelocity({ x: 0, y: 0 });
    body.SetAngularVelocity(0);
  }
}

export function syncBodyVelocity(body: B2Body, component: RigidBody): void {
  const velocity = body.GetLinearVelocity();

  if (component._velocity.read()) {
    // If user has manually set the velocity.
    body.SetLinearVelocity(component.getVelocity());
  }
  else if (component.constraint) {
    const dot = Vec2.dot(velocity, component.constraint);

    velocity.Set(
      component.constraint.x * dot,
      component.constraint.y * dot
    );

    body.SetLinearVelocity(velocity);
  }

  component._velocity.value.x = velocity.x;
  component._velocity.value.y = velocity.y;
}

export function syncBodyPosition(body: B2Body, component: RigidBody, transform: Transform): void {
  const position = body.GetPosition();

  if (component._position.read()) {
    position.Set(transform.world.x, transform.world.y);
  }
  else {
    transform.world.x = position.x;
    transform.world.y = position.y;
  }
}

export function syncBodyRotation(body: B2Body, component: RigidBody, transform: Transform): void {
  if (component.rotate) {
    transform.rotation = body.GetAngle();
  }
  else {
    body.SetAngle(transform.rotation);
  }
}

export function syncBodyForce(body: B2Body, component: RigidBody): void {
  if (! component._force.read()) {
    return;
  }

  const force = component._force.value;

  if (component.constraint) {
    const dot = force.dot(component.constraint);

    force
      .copy(component.constraint)
      .scale(dot);
  }

  body.ApplyForceToCenter(force, true);
}

export function syncBodyGroupId(body: B2Body, component: RigidBody): void {
  if (component.groupId !== component._groupId) {
    for (let fixture = body.GetFixtureList(); fixture; fixture = fixture.GetNext()) {
      const filter = fixture.GetFilterData().Clone();

      filter.groupIndex = component.groupId;

      fixture.SetFilterData(filter);
    }

    component._groupId = component.groupId;
  }
}

export function syncBodyImpulse(body: B2Body, component: RigidBody): void {
  if (component._impulse.read()) {
    body.ApplyLinearImpulseToCenter(component._impulse.value);

    component._impulse.value.x = 0;
    component._impulse.value.y = 0;
  }
}
