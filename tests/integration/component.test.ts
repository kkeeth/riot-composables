/**
 * Integration tests with real Riot components
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { component } from 'riot';
import {
  defineComponent,
  installComposables,
  isEnhancedComponent,
  useComputed,
  useMount,
  useReactive,
  useWatch,
  type ComputedRef,
} from '../../src';

interface Props {
  initial: number;
}

interface Fields {
  counter: { count: number };
  doubled: ComputedRef<number>;
  increment(): void;
}

describe('integration with Riot components', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    installComposables();
  });

  it('runs composables inside a component defined with defineComponent', () => {
    const onMount = vi.fn();
    const onWatch = vi.fn();

    const Counter = defineComponent<Props, {}, Fields>()({
      onBeforeMount(props) {
        this.counter = useReactive(this, { count: props.initial });
        this.doubled = useComputed(this, () => this.counter.count * 2);
        this.increment = () => {
          this.counter.count++;
        };

        useMount(this, onMount);
        useWatch(this, () => this.counter.count, onWatch);
      },
    });

    const mountCounter = component<Props, {}, any>({
      name: 'x-counter',
      exports: Counter,
    });
    const instance = mountCounter(document.createElement('div'), {
      initial: 1,
    });

    expect(isEnhancedComponent(instance)).toBe(true);
    expect(onMount).toHaveBeenCalledTimes(1);
    expect(instance.counter.count).toBe(1);
    expect(instance.doubled.value).toBe(2);

    instance.increment();

    expect(instance.counter.count).toBe(2);
    expect(instance.doubled.value).toBe(4);
    expect(onWatch).toHaveBeenCalledWith(2, 1);

    instance.unmount();
  });

  it('updates the component once per array mutation', () => {
    const onUpdated = vi.fn();

    const List = defineComponent<{}, {}, { list: { items: string[] } }>()({
      onBeforeMount() {
        this.list = useReactive(this, { items: ['a'] });
      },
      onUpdated,
    });

    const mountList = component<{}, {}, any>({ name: 'x-list', exports: List });
    const instance = mountList(document.createElement('div'));

    instance.list.items.push('b', 'c');
    expect(onUpdated).toHaveBeenCalledTimes(1);

    instance.list.items.splice(0, 1);
    expect(onUpdated).toHaveBeenCalledTimes(2);
    expect(instance.list.items).toEqual(['b', 'c']);

    instance.unmount();
  });
});
