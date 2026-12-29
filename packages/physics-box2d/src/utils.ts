/* eslint-disable new-cap */
import { B2BodyType, B2ChainShape, B2CircleShape, B2PolygonShape, B2Shape } from '@heliks/box2d';
import { Circle } from '@heliks/tiles-engine';
import { Chain, ColliderShape, RigidBodyType } from '@heliks/tiles-physics';


export function b2ParseShape(shape: ColliderShape): B2Shape {
  if (shape instanceof Circle) {
    return new B2CircleShape().Set(shape, shape.radius);
  }

  if (shape instanceof Chain) {
    return b2ParseChain(shape);
  }

  const box = new B2PolygonShape();

  // Convert the polygon to a box.
  box.SetAsBox(
    shape.width / 2,
    shape.height / 2,
    shape
  );

  return box;
}

export function b2ParseChain(shape: Chain): B2ChainShape {
  const chain = new B2ChainShape();

  if (shape.closed) {
    chain.CreateLoop(shape.vertices);
  }
  else {
    const count = shape.vertices.length;
    const vertices = shape.vertices;

    // Box2D needs a pretend neighbor at each end, even when there is no real one to
    // properly understand corners. We subtract the first vertex with the second and
    // the last vertex with the second-last to conveniently get two new vertices that
    // extend the chain in a straight line at both the start and the end.
    if (shape.prev) {
      chain.m_prevVertex.Copy(shape.prev);
    }
    else {
      chain.m_prevVertex.x = 2 * vertices[0] - vertices[2];
      chain.m_prevVertex.y = 2 * vertices[1] - vertices[3];
    }

    if (shape.next) {
      chain.m_nextVertex.Copy(shape.next);
    }
    else {
      chain.m_nextVertex.x = 2 * vertices[count - 2] - vertices[count - 4];
      chain.m_nextVertex.y = 2 * vertices[count - 1] - vertices[count - 3];
    }

    // It's safe to re-use the chains' own vectors to avoid object allocation, as
    // calling chain.CreateChain() will just copy them back to themselves.
    chain.CreateChain(
      vertices,
      chain.m_prevVertex,
      chain.m_nextVertex
    );
  }

  // Bake the collider's local position into Box2D's owned coordinates.
  for (const vertex of chain.m_vertices) {
    vertex.x += shape.x;
    vertex.y += shape.y;
  }

  chain.m_prevVertex.x += shape.x;
  chain.m_prevVertex.y += shape.y;
  chain.m_nextVertex.x += shape.x;
  chain.m_nextVertex.y += shape.y;

  return chain;
}

export function b2ParseBodyType(type: RigidBodyType): B2BodyType {
  // assign body type
  switch (type) {
    case RigidBodyType.Dynamic:
      return B2BodyType.B2_dynamicBody;
    case RigidBodyType.Kinematic:
      return B2BodyType.B2_kinematicBody;
    default:
    case RigidBodyType.Static:
      return B2BodyType.B2_staticBody;
  }
}
