import { Circle, Entity, EventQueue, Ignore, Rectangle, TrackedValue, TypeId, Vec2, XY } from '@heliks/tiles-engine';
import { ChainBuilder } from './chain-builder';
import { Collider, ColliderData, ColliderShape } from './collider';
import { ColliderContact } from './collider-contact';
import { ContactEvent } from './events';
import { Material } from './material';


export enum RigidBodyType {
  /**
   * Static bodies do not react to forces like impulses and can only be moved manually by
   * manipulating the x and y position. This is the default for all newly created bodies.
   * Does not collide with other static or kinematic bodies.
   */
  Static,
  /**
   * Dynamic bodies react to external forces (impulses, collisions, etc.) and can be
   * moved by applying velocity. They collide with all other body types.
   */
  Dynamic,
  /**
   * Kinematic bodies don't react to external forces like impulses. Unlike static bodies,
   * they can be moved with velocity. Kinematic bodies only collide with static or other
   * kinematic bodies.
   */
  Kinematic
}

/** A 2D rigid body component. */
@TypeId('tiles_physics_rigid_body')
export class RigidBody {

  /** Colliders attached to this body. */
  public colliders: Collider[] = [];

  /**
   * Contains the current physical contacts with other rigid bodies and their colliders.
   *
   * For each contact:
   * - `entityA` and `colliderA` refer to this rigid body and its collider.
   * - `entityB` and `colliderB` refer to the other body and collider.
   */
  @Ignore()
  public readonly contacts: ColliderContact[] = [];

  /**
   * Optional movement constraint applied before each physics step, restricting the bodys
   * motion to a specified direction vector.
   *
   * When defined, the bodys linear velocity is projected onto the constraint direction,
   * removing any perpendicular motion. This affects all sources of movement (impulses,
   * forces, collisions).
   *
   * A zero vector locks translation and rotation. The body remains collidable with
   * dynamic bodies, but not static or kinematic bodies. Releasing the lock restores
   * its original type without restoring momentum.
   *
   * Non-zero constraint vectors must be normalized (length = 1). Projection math assumes
   * a unit direction. A non-normalized vector will scale the resulting velocity and may
   * cause exponential acceleration.
   */
  public constraint?: XY;

  /**
   * Linear damping (drag in fluid dynamics) is a force that acts opposite to the
   * direction of motion of the rigid body. Essentially, it increases the natural
   * decay of velocity over time. Higher values mean faster decay.
   *
   * For games with zero-gravity environments (e.g., orthogonal games) where velocity
   * does not decrease naturally, bodies must be damped manually to prevent them from
   * moving forever.
   */
  public damping = 0;

  /**
   * If this flag is set to `true`, the entire rigid body will be re-build on the next
   * frame. Some changes to the rigid body require this to take effect.
   */
  @Ignore()
  public dirty = true;

  /**
   * Enables or disables participation in the physics simulation. Disabled bodies are
   * ignored entirely.
   */
  public enabled = true;

  /**
   * Bitset that contains the collision group that will be assigned to attached colliders
   * that don't specify a group of their own.
   *
   * @see Collider.group
   */
  public group = 0x0001;

  /**
   * Allows you to specify a collision override between bodies.
   *
   * Rules:
   * - If two bodies have the **same positive groupId**, they always collide, regardless
   *   of their category and mask.
   * - If two bodies have the **same negative groupId**, they never collide, regardless
   *   of their category and mask.
   * - If bodies have different groupIds, normal collision rules apply.
   *
   * @example
   *
   * - `1` and `1`: always collide
   * - `1` and `2`: normal collision rules.
   * - `1` and `-1`: normal collision rules.
   * - `-1` and `-1`: never collide
   */
  public groupId = 0;

  /** @internal */
  public _groupId = 0;

  /**
   * Enables continuous collision detection on all colliders of this body. This prevents
   * small colliders (like bullets would usually have) from passing through thin bodies
   * when traveling at high velocity.
   */
  public isBullet = false;

  /**
   * Bitset that contains the collision groups that are allowed to collide with colliders
   * of this rigid body. Unless they specify their own mask, this value will be passed
   * down to all colliders that are attached to this body. Set to `0xFFFF` to collide
   * with all groups.
   *
   * @see Collider.mask
   */
  public mask = 0xFFFF;

  /**
   * If set to an event queue, contact events that include a collider that is attached
   * to this rigid body, will be emitted here.
   */
  @Ignore()
  public onContact?: EventQueue<ContactEvent>;

  /** Set to `true` to allow the rigid body to rotate. */
  public rotate = false;

  /** @internal */
  @Ignore()
  public readonly _force = new TrackedValue(new Vec2());

  /** @internal */
  @Ignore()
  public readonly _impulse = new TrackedValue(new Vec2());

  /** @internal */
  @Ignore()
  public readonly _position = new TrackedValue(new Vec2(0, 0));

  /** @internal */
  @Ignore()
  public readonly _velocity = new TrackedValue(new Vec2(0, 0));

  /**
   * @param type The type of the rigid body (e.g. static, kinematic etc.).
   * @param material (optional) Default material for attached colliders that don't
   *  specify their own. Updating this does not affect already attached colliders.
   */
  constructor(public readonly type = RigidBodyType.Static, public material?: Material) {}

  /** Creates a new dynamic rigid body. */
  public static dynamic(material?: Material): RigidBody {
    return new RigidBody(RigidBodyType.Dynamic, material);
  }

  /** Creates a new kinematic rigid body. */
  public static kinematic(material?: Material): RigidBody {
    return new RigidBody(RigidBodyType.Kinematic, material);
  }

  /** Attaches a `shape` as a collider using `data`. */
  public attach(shape: ColliderShape, data?: Partial<Collider>): this;

  /** Attaches the given `collider`. */
  public attach(collider: Collider): this;

  /** @internal */
  public attach(shape: ColliderShape | Collider, data?: Partial<ColliderData>): this {
    let collider;

    if (shape instanceof Collider) {
      collider = shape;
    }
    else {
      collider = new Collider(shape);

      if (data) {
        Object.assign(collider, data);
      }
    }

    // Check for undefined because material ID can be "0".
    if (collider.material === undefined) {
      collider.material = this.material;
    }

    if (collider.group === undefined) {
      collider.group = this.group;
    }

    if (collider.mask === undefined) {
      collider.mask = this.mask
    }

    this.colliders.push(collider);

    return this;
  }

  /**
   * Attaches a rectangular collider to the rigid body.
   *
   * @param width Rectangle width in meters.
   * @param height Rectangle height in meters.
   * @param x Position along x-axis in meters.
   * @param y Position along y-axis in meters.
   */
  public rect(width: number, height: number, x?: number, y?: number): this {
    return this.attach(new Collider(new Rectangle(width, height, x, y)));
  }

  /**
   * Attaches a circular collider to the rigid body.
   *
   * @param radius Circle radius in meters.
   * @param x Position along x-axis in meters.
   * @param y Position along y-axis in meters.
   */
  public circle(radius: number, x?: number, y?: number): this {
    return this.attach(new Collider(new Circle(radius, x, y)));
  }

  /**
   * Returns a {@link ChainBuilder} that can be used to compose {@link Chain} colliders.
   * The collider is not attached to the body until it is fully composed.
   *
   * @example
   * ```ts
   *  const body = new RigidBody();
   *
   *  body
   *    .chain()
   *    .add(0, 0)
   *    .add(1, 1)
   *    .build();
   * ```
   *
   * @param closed Determines if the chain should be closed or remain open.
   * @param prev Ghost vertex from a previous vertex that connects to the start of this one.
   * @param next Ghost vertex from the next chain that connects to the end of this one.
   */
  public chain(closed = false, prev?: XY, next?: XY): ChainBuilder {
    return new ChainBuilder(this, closed, prev, next);
  }

  /** Sets the bodies linear velocity. */
  public setVelocity(x: number, y: number): this {
    this._velocity.value.x = x;
    this._velocity.value.y = y;
    this._velocity.dirty = true;

    return this;
  }

  /** Discards linear velocity and queued forces/impulses without disabling collisions. */
  public clearMotion(): this {
    this._force.value.set(0, 0);
    this._force.dirty = false;
    this._impulse.value.set(0, 0);
    this._impulse.dirty = false;
    return this.setVelocity(0, 0);
  }

  /** Returns a vector that contains the bodies current linear velocity. */
  public getVelocity(): Vec2 {
    return this._velocity.value;
  }

  /** Sets the bodies world position. */
  public setPosition(x: number, y: number): this {
    this._position.value.x = x;
    this._position.value.y = y;
    this._position.dirty = true;

    return this;
  }

  /** Returns a vector that contains the bodies current world position. */
  public getPosition(): Vec2 {
    return this._position.value;
  }

  /** Applies a force to the body. */
  public applyForce(x: number, y: number): this {
    this._force.value.x = x;
    this._force.value.y = y;
    this._force.dirty = true;

    return this;
  }

  /**
   * Applies an impulse to the body.
   *
   * Unlike forces that act gradually over time, impulses change the bodies' velocity
   * immediately.
   *
   * If multiple impulses are applied to the body within the same physics tick by
   * calling this function, their effects are accumulated before they're applied.
   * 
   * @param x Impulse strength to apply along the bodies x-axis.
   * @param y Impulse strength to apply along the bodies y-axis.
   */
  public impulse(x: number, y: number): this {
    this._impulse.value.x += x;
    this._impulse.value.y += y;
    this._impulse.dirty = true;

    return this;
  }

  /** Updates the bodies' linear {@link damping}. */
  public dampen(value: number): this {
    this.damping = value;
    this.dirty = true;

    return this;
  }

  /**
   * Checks if any {@link colliders collider} of this body has contact with any collider
   * that belongs to the given `entity`.
   */
  public hasContactWith(entity: Entity): boolean {
    for (const contact of this.contacts) {
      if (contact.entityB === entity) {
        return true;
      }
    }

    return false;
  }

  /**
   * Wakes the body if it is currently asleep.
   *
   * @remarks
   * This is currently implemented by applying a tiny velocity and is intended as a
   * temporary solution until physics backends are unified.
   */
  public wake(): this {
    // Fixme: This is not optimal, but works. There is no point implementing this
    //  properly until the planned merge of physics and physics-box2d package.
    this.setVelocity(0.00001, 0.00001);

    return this;
  }

}
