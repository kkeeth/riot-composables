/**
 * Type-level tests
 * These are checked by `pnpm typecheck` (tsconfig.test.json).
 * The runtime assertions only make sure the helpers behave as identities.
 */
import { describe, it, expect, expectTypeOf } from 'vitest';
import {
  defineComponent,
  useReactive,
  useComputed,
  useWatch,
  useEffect,
  useMount,
  useUnmount,
  createComputedObject,
  createWatchMultiple,
  type ComponentInstance,
  type ComputedRef,
  type EnhancedComponent,
  type Composable,
} from '../../src';

describe('TypeScript support', () => {
  it('defineComponent (simple form) types `this` as an enhanced component', () => {
    const component = defineComponent({
      label: 'hello',
      onBeforeMount(props) {
        expectTypeOf(this).toMatchTypeOf<EnhancedComponent>();
        expectTypeOf(this.$reactive).toBeFunction();
        expectTypeOf(this.label).toEqualTypeOf<string>();
        expectTypeOf(props).toEqualTypeOf<Record<PropertyKey, any>>();

        const state = useReactive(this, { count: 0 });
        expectTypeOf(state).toEqualTypeOf<{ count: number }>();

        const doubled = useComputed(this, () => state.count * 2);
        expectTypeOf(doubled).toEqualTypeOf<ComputedRef<number>>();

        useWatch(
          this,
          () => state.count,
          (newValue, oldValue) => {
            expectTypeOf(newValue).toEqualTypeOf<number>();
            expectTypeOf(oldValue).toEqualTypeOf<number>();
          },
        );

        useEffect(
          this,
          () => () => {},
          () => [state.count],
        );
        useMount(this, () => {});
        useUnmount(this, () => {});

        this.rename();
      },
      rename() {
        this.label = 'renamed';
        // @ts-expect-error label is a string
        this.label = 1;
      },
    });

    expect(component.label).toBe('hello');
    expectTypeOf(component.rename).toBeFunction();
  });

  it('defineComponent (curried form) types props, state and fields', () => {
    interface Props {
      initial: number;
    }
    interface State {
      open: boolean;
    }
    interface Fields {
      counter: { count: number };
      increment(): void;
    }

    const component = defineComponent<Props, State, Fields>()({
      onBeforeMount(props, state) {
        expectTypeOf(props).toEqualTypeOf<Props>();
        expectTypeOf(state).toEqualTypeOf<State>();
        expectTypeOf(this.props).toEqualTypeOf<Props>();
        expectTypeOf(this.state).toEqualTypeOf<State>();

        this.counter = useReactive(this, { count: props.initial });
        this.increment = () => {
          this.counter.count++;
        };

        // @ts-expect-error count must be a number
        this.counter = { count: 'zero' };
        // @ts-expect-error unknown prop
        void props.unknown;
      },
    });

    expect(component.onBeforeMount).toBeTypeOf('function');
  });

  it('composables reject values that are not components', () => {
    // @ts-expect-error not a component
    expect(() => useReactive({}, { count: 0 })).toThrow(/not enhanced/);
  });

  it('infers types of helpers that take several getters', () => {
    const component = {
      __composables__: {
        states: new Map(),
        effects: new Map(),
        computed: new Map(),
        watchers: new Map(),
        cleanups: [],
      },
    } as unknown as ComponentInstance;

    const refs = createComputedObject(component, {
      doubled: () => 2,
      label: () => 'text',
    });
    expectTypeOf(refs.doubled).toEqualTypeOf<ComputedRef<number>>();
    expectTypeOf(refs.label).toEqualTypeOf<ComputedRef<string>>();

    createWatchMultiple(component, [
      [
        () => 1,
        (value) => {
          expectTypeOf(value).toEqualTypeOf<number>();
        },
      ],
      [
        () => 'a',
        (value) => {
          expectTypeOf(value).toEqualTypeOf<string>();
        },
      ],
    ]);
  });

  it('Composable describes custom composables', () => {
    const useDouble: Composable<[number], ComputedRef<number>> = (
      component,
      value,
    ) => useComputed(component, () => value * 2);

    expectTypeOf(useDouble).parameter(0).toEqualTypeOf<ComponentInstance>();
    expectTypeOf(useDouble).returns.toEqualTypeOf<ComputedRef<number>>();
  });
});
