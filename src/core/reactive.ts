/**
 * Reactive state management for Riot.js composables
 * Uses Proxy to track mutations and trigger component updates
 */

import type { ComponentInstance } from '../types';
import { toEnhancedComponent } from './enhanced';

/**
 * Maps every reactive proxy to its raw (original) object
 */
const proxyToRaw = new WeakMap<object, object>();

/**
 * Array methods that mutate the array.
 * They are batched so that a single call triggers a single update.
 */
const ARRAY_MUTATORS = new Set<PropertyKey>([
  'push',
  'pop',
  'shift',
  'unshift',
  'splice',
  'sort',
  'reverse',
  'fill',
  'copyWithin',
]);

const isObject = (value: unknown): value is object =>
  value !== null && typeof value === 'object';

/**
 * Create a reactive state object that automatically triggers component updates
 *
 * Nested objects and arrays are reactive as well.
 * Array methods such as `push` or `splice` trigger a single update per call.
 *
 * @param component - The Riot component instance
 * @param initialState - Initial state object
 * @returns Proxied reactive state
 *
 * @example
 * ```ts
 * const state = createReactive(component, { count: 0 })
 * state.count++ // Automatically triggers component.update()
 * ```
 */
export function createReactive<T extends object>(
  component: ComponentInstance,
  initialState: T,
): T {
  const enhanced = toEnhancedComponent(component);
  const stateId = Symbol('reactive-state');

  // Proxies created for this state, so that `state.user === state.user`
  const rawToProxy = new WeakMap<object, object>();

  // While > 0, mutations are recorded but the update is deferred
  let batchDepth = 0;
  let hasPendingUpdate = false;

  const triggerUpdate = (): void => {
    if (batchDepth > 0) {
      hasPendingUpdate = true;
      return;
    }

    try {
      enhanced.update();
    } catch (error) {
      console.error('[riot-composables] Error during component update:', error);
    }
  };

  const batch = <R>(fn: () => R): R => {
    batchDepth++;
    try {
      return fn();
    } finally {
      batchDepth--;
      if (batchDepth === 0 && hasPendingUpdate) {
        hasPendingUpdate = false;
        triggerUpdate();
      }
    }
  };

  const createProxy = <Target extends object>(target: Target): Target => {
    const existing = rawToProxy.get(target);
    if (existing) {
      return existing as Target;
    }

    const proxy = new Proxy(target, {
      get(obj, prop, receiver) {
        const value: unknown = Reflect.get(obj, prop, receiver);

        // Batch mutating array methods into a single update
        if (
          Array.isArray(obj) &&
          ARRAY_MUTATORS.has(prop) &&
          typeof value === 'function'
        ) {
          return (...args: unknown[]) =>
            batch(() => Reflect.apply(value, receiver, args));
        }

        // Nested objects and arrays are reactive too
        if (isObject(value)) {
          return createProxy(value);
        }

        return value;
      },

      set(obj, prop, value, receiver) {
        // Never store proxies inside the raw state
        const rawValue: unknown = toRaw(value);
        const hadKey = Object.prototype.hasOwnProperty.call(obj, prop);
        const oldValue: unknown = Reflect.get(obj, prop, receiver);

        // Only update if value actually changed
        if (hadKey && Object.is(oldValue, rawValue)) {
          return true;
        }

        const result = Reflect.set(obj, prop, rawValue);
        if (result) {
          triggerUpdate();
        }

        return result;
      },

      deleteProperty(obj, prop) {
        if (!Object.prototype.hasOwnProperty.call(obj, prop)) {
          return true;
        }

        const result = Reflect.deleteProperty(obj, prop);
        if (result) {
          triggerUpdate();
        }

        return result;
      },
    });

    rawToProxy.set(target, proxy);
    proxyToRaw.set(proxy, target);

    return proxy;
  };

  const proxy = createProxy(toRaw(initialState));

  // Store in component context
  enhanced.__composables__.states.set(stateId, proxy);

  return proxy;
}

/**
 * Check if a value is a reactive proxy created by `createReactive` / `useReactive`
 *
 * @example
 * ```ts
 * const state = useReactive(this, { user: { name: 'John' } })
 * isReactive(state) // true
 * isReactive(state.user) // true
 * isReactive({}) // false
 * ```
 */
export function isReactive(value: unknown): boolean {
  return isObject(value) && proxyToRaw.has(value);
}

/**
 * Get the raw (non-proxied) object of a reactive object.
 * Non-reactive values are returned as-is.
 *
 * Mutating the raw object does not trigger component updates.
 *
 * @example
 * ```ts
 * const raw = { count: 0 }
 * const state = useReactive(this, raw)
 * toRaw(state) === raw // true
 * ```
 */
export function toRaw<T>(value: T): T {
  if (!isObject(value)) {
    return value;
  }

  return (proxyToRaw.get(value) as T | undefined) ?? value;
}
