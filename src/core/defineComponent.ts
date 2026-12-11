/**
 * Type helper for writing Riot components with composables in TypeScript
 */

import type {
  DefaultProps,
  DefaultState,
  DefineComponentOptions,
} from '../types';

/**
 * Define a component object whose `this` is typed as an enhanced component.
 * At runtime it returns the object unchanged.
 *
 * @example
 * ```ts
 * // Simple form: props and state are untyped
 * export default defineComponent({
 *   onBeforeMount() {
 *     const counter = useReactive(this, { count: 0 })
 *   },
 * })
 *
 * // Curried form: type props, state and fields assigned at runtime
 * interface Fields {
 *   counter: { count: number }
 *   increment(): void
 * }
 *
 * export default defineComponent<Props, State, Fields>()({
 *   onBeforeMount(props) {
 *     this.counter = useReactive(this, { count: props.initial })
 *     this.increment = () => this.counter.count++
 *   },
 * })
 * ```
 */
export function defineComponent<Options extends object>(
  component: DefineComponentOptions<DefaultProps, DefaultState, {}, Options>,
): Options;
export function defineComponent<
  Props extends DefaultProps = DefaultProps,
  State extends DefaultState = DefaultState,
  Fields extends object = {},
>(): <Options extends object>(
  component: DefineComponentOptions<Props, State, Fields, Options>,
) => Options;
export function defineComponent(component?: object): unknown {
  return component === undefined
    ? <Options extends object>(options: Options): Options => options
    : component;
}
