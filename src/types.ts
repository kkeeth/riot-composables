/**
 * Riot.js Composables Type Definitions
 * @module riot-composables/types
 */

import type {
  ComponentEnhancer,
  DefaultProps,
  DefaultState,
  RiotComponent,
} from 'riot';

export type { DefaultProps, DefaultState };

/**
 * Any Riot component instance, whatever its props and state types.
 *
 * Composables accept this type so that `this` inside a component object
 * (typed with `defineComponent`, riot's `withTypes` or nothing at all) can be
 * passed as-is. At runtime the component must have been enhanced by the
 * plugin (see `installComposables`).
 */
export type ComponentInstance = RiotComponent<any, any>;

/**
 * Effect cleanup function
 */
export type EffectCleanup = () => void;

/**
 * Effect function that may return a cleanup function
 */
export type EffectFunction = () => void | EffectCleanup;

/**
 * Dependency array getter function
 */
export type DepsGetter = () => readonly unknown[];

/**
 * Effect data stored internally
 */
export interface EffectData {
  effect: EffectFunction;
  deps?: readonly unknown[];
  depsGetter?: DepsGetter;
  cleanup?: EffectCleanup;
}

/**
 * Read-only reference to a cached computed value
 */
export interface ComputedRef<T> {
  readonly value: T;
}

/**
 * Computed value data
 */
export interface ComputedData<T = unknown> {
  getter: () => T;
  cache?: T;
  dirty: boolean;
}

/**
 * Watcher callback
 */
export type WatchCallback<T = unknown> = (newValue: T, oldValue: T) => void;

/**
 * A `[getter, callback]` pair accepted by `createWatchMultiple`
 */
export type WatchSource<T = unknown> = readonly [
  getter: () => T,
  callback: WatchCallback<T>,
];

/**
 * Watcher data
 */
export interface WatchData<T = unknown> {
  getter: () => T;
  callback: WatchCallback<T>;
  oldValue?: T;
}

/**
 * Internal composables context attached to each component
 */
export interface ComposablesContext {
  readonly __composables__: {
    states: Map<symbol, unknown>;
    effects: Map<symbol, EffectData>;
    computed: Map<symbol, ComputedData<any>>;
    watchers: Map<symbol, WatchData<any>>;
    cleanups: Array<() => void>;
  };
}

/**
 * Methods the plugin adds to every component
 */
export interface ComposablesMethods {
  /**
   * Create a reactive state object
   */
  $reactive<T extends object>(initialState: T): T;

  /**
   * Register a side effect
   */
  $effect(effect: EffectFunction, deps?: DepsGetter): void;

  /**
   * Create a computed value
   */
  $computed<T>(getter: () => T): ComputedRef<T>;

  /**
   * Watch a value and react to changes
   */
  $watch<T>(getter: () => T, callback: WatchCallback<T>): void;
}

/**
 * Enhanced Riot component with composables support
 */
export interface EnhancedComponent<
  Props extends DefaultProps = DefaultProps,
  State extends DefaultState = DefaultState,
> extends RiotComponent<Props, State>,
    ComposablesContext,
    ComposablesMethods {}

/**
 * Composable function type
 */
export type Composable<Args extends any[] = any[], Return = unknown> = (
  component: ComponentInstance,
  ...args: Args
) => Return;

/**
 * Plugin function for riot.install
 */
export type ComposablesPlugin = ComponentEnhancer;

/**
 * Lifecycle hooks of a Riot component, typed with its props and state
 */
export interface ComponentLifecycle<
  Props extends DefaultProps = DefaultProps,
  State extends DefaultState = DefaultState,
> {
  shouldUpdate?(newProps: Props, oldProps: Props): boolean;
  onBeforeMount?(props: Props, state: State): void;
  onMounted?(props: Props, state: State): void;
  onBeforeUpdate?(props: Props, state: State): void;
  onUpdated?(props: Props, state: State): void;
  onBeforeUnmount?(props: Props, state: State): void;
  onUnmounted?(props: Props, state: State): void;
}

/**
 * The `this` type inside a component object passed to `defineComponent`
 */
export type ComponentThis<
  Props extends DefaultProps = DefaultProps,
  State extends DefaultState = DefaultState,
  Fields extends object = {},
  Options extends object = {},
> = EnhancedComponent<Props, State> & Fields & Options;

/**
 * Component object accepted by `defineComponent`
 */
export type DefineComponentOptions<
  Props extends DefaultProps = DefaultProps,
  State extends DefaultState = DefaultState,
  Fields extends object = {},
  Options extends object = {},
> = Options &
  ComponentLifecycle<Props, State> &
  ThisType<ComponentThis<Props, State, Fields, Options>>;
