import { Type } from '@heliks/tiles-engine';
import { NavAxis, Style } from '@heliks/tiles-ui';
import { OneWayBinding } from './bind';
import { Ref } from './ref';
import { UiComponent } from './ui-component';


/**
 * Values that can be used as a condition for a {@link JsxNode}.
 *
 * - If the condition is a string, it will be treated as the name of a property on the
 *   nodes host context to which the template expression should be bound.
 *
 * ```tsx
 *  class Foo implements UiComponent {
 *
 *    public foo = false;
 *
 *    public render() {
 *      return (
 *        <div>
 *          <div if="foo">This only is rendered when the "foo" property evaluates to `true`</div>
 *        </div>
 *      )
 *    }
 *
 *  }
 * ```
 *
 * - If the condition is a function, it will be directly bound as value to the template
 *   expression.
 */
export type JsxTemplateCondition = unknown | OneWayBinding;

/** Default attributes that can be assigned to any {@link JsxNode}. */
export type Attributes = {

  /** Direction among children of a focusable node; defaults to vertical. */
  readonly navigate?: NavAxis;
  /** Adds this UI entity to the navigation tree. */
  readonly focusable?: boolean;

  /**
   * Defines a list of class names separated by whitespace.
   *
   * Classes allow the renderer to apply styles without having to apply them manually
   * to each node.
   *
   * When multiple class names are present, later class names take precedent over
   * earlier ones.
   *
   * @example
   * ```tsx
   *  // Applies all style rules from the "foo" class.
   *  <div class="foo" />
   *
   *  // Style rules from the class "bar" will overwrite "foo".
   *  <div class="foo bar" />
   * ```
   */
  readonly class?: string;

  /**
   * If set, assigns a {@link Data} component to the entity of this node, using the
   * value of this attribute as data.
   */
  readonly data?: unknown;

  /**
   * If set to `true`, the node will be able to capture UI interaction events. Events
   * are bubbled by default. Event bubbling can be disabled with the {@link bubble}
   * attribute.
   */
  readonly events?: boolean;

  /**
   * Defines if events should be bubbled from the {@link UiElement} that is rendered
   * by this node. Event bubbling is enabled by default.
   */
  readonly bubble?: boolean;

  /**
   * When set, the node will be conditionally displayed or removed from the document.
   *
   * Conditional nodes are wrapped in a {@link TemplateElement}.
   *
   * ```tsx
   *  class MyComponent implements UiComponent {
   *
   *    public foo = false;
   *
   *    public render(): JsxNode {
   *      // This node will only be rendered when `MyComponent.foo` is truthy at the time
   *      // of the component being rendered. If it's falsy, it will be removed from the
   *      // document entirely.
   *      return <div if={this.foo}>Hello World</div>
   *    }
   *
   *  }
   * ```
   *
   * The condition can receive a binding that will be evaluated per game tick.
   *
   * ```tsx
   *  class MyComponent implements UiComponent {
   *
   *    public foo = false;
   *
   *    public render(): JsxNode {
   *      const isFoo = bind(() => this.foo);
   *
   *      // This node will be rendered when the binding returns a `truthy` value and
   *      // hidden if not.
   *      return <div if={isFoo}>Hello World</div>
   *    }
   *
   *  }
   * ```
   */
  readonly if?: JsxTemplateCondition;

  /** Specifies a custom name. */
  readonly name?: string;

  /**
   * When set, the entity that will be created in the process of rendering the element
   * will be assigned to this reference.
   */
  readonly ref?: Ref;

  /**
   * Styles to apply to the {@link JsxNode}.
   *
   * ```tsx
   *  const styled = <div style={{ grow: 1 }}>Hello World</div>;
   * ```
   */
  readonly style?: Partial<Style>;

  /** Any other attribute. */
  readonly [name: string]: unknown;

}

/**
 * Valid JSX tags.
 *
 * JSX elements that use a selector are created from {@link TagRegistry} entries and
 * must therefore be registered before they can be used.
 *
 * ```tsx
 * // A tag named "foo" must be known to the TypeRegistry. Otherwise, the JSX renderer
 * // will throw an error.
 * const content = <foo></foo>;
 * ```
 *
 * Value based JSX elements can use a {@link UiComponent}. Both standalone and non -
 * standalone components can be used with this syntax.
 *
 * ```tsx
 *  @Component()
 *  class Foo implements UiComponent {}
 *
 *  @Component('bar')
 *  class Bar implements UiComponent {}
 *
 *  // Both components can be used with the value based syntax.
 *  const content1 = <Foo />;
 *  const content2 = <Bar />;
 * ```
 */
export type JsxTag = string | Type<UiComponent>;

/** @internal */
export const JSX_NODE_MARKER = Symbol();

/** Data representation of a JSX element, a.E.: `<div foo="bar"></div>` */
export interface JsxNode<A extends Attributes = Attributes, T extends JsxTag = JsxTag> {

  /** @internal */
  $$node: symbol;

  /**
   * Contains all attributes that were passed into the node. The {@link children} of the
   * node are additionally stored as an attribute under the same name.
   *
   * ```jsx
   *  <div foo={1} bar={2}></div>
   * ```
   *
   * Will result in the following attributes:
   *
   * ```json
   *  {
   *    children: [],
   *    foo: 1,
   *    bar: 2
   *  }
   * ```
   *
   * Note: Because children are stored as the key `children`, no attribute named
   * "children" can be used on JSX elements.
   *
   * ```jsx
   *  // This is invalid.
   *  <div children={123}></div>
   * ```
   */
  readonly attributes: A;

  /**
   * Contains all node children. Children can be anything.
   *
   * Contains all nodes and strings that are children of this node. Children are stored
   * additionally as {@link attributes} as the key `children`.
   */
  readonly children: readonly unknown[];

  /** Tag used to create this node. */
  readonly tag: T;

}

/** Returns `true` if `value` is a {@link JsxNode}. */
export function isJsxNode(value: unknown | undefined): value is JsxNode {
  return Boolean(value && (value as JsxNode).$$node === JSX_NODE_MARKER);
}

/** Creates a JSX {@link JsxNode} */
export function createJsxNode(tag: string, attributes = {}, children: unknown[] = []): JsxNode {
  return {
    $$node: JSX_NODE_MARKER,
    attributes,
    children,
    tag
  };
}
