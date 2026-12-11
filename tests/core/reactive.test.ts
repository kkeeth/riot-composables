import { describe, it, expect, vi } from 'vitest';
import { createReactive, isReactive, toRaw } from '../../src/core/reactive';
import type { EnhancedComponent } from '../../src/types';

// Helper to create a mock component
function createMockComponent(): EnhancedComponent {
  return {
    update: vi.fn(),
    __composables__: {
      states: new Map(),
      effects: new Map(),
      watchers: new Map(),
      computed: new Map(),
      cleanups: [],
    },
  } as any;
}

describe('core/reactive', () => {
  describe('createReactive', () => {
    it('should create a reactive state object', () => {
      const component = createMockComponent();
      const state = createReactive(component, { count: 0 });

      expect(state.count).toBe(0);
    });

    it('should trigger component update on property change', () => {
      const component = createMockComponent();
      const state = createReactive(component, { count: 0 });

      state.count = 1;

      expect(component.update).toHaveBeenCalledTimes(1);
      expect(state.count).toBe(1);
    });

    it('should not trigger update if value is the same', () => {
      const component = createMockComponent();
      const state = createReactive(component, { count: 0 });

      state.count = 0;

      expect(component.update).not.toHaveBeenCalled();
    });

    it('should handle nested object properties', () => {
      const component = createMockComponent();
      const state = createReactive(component, {
        user: { name: 'John', age: 30 },
      });

      state.user.name = 'Jane';

      expect(component.update).toHaveBeenCalled();
      expect(state.user.name).toBe('Jane');
    });

    it('should trigger update on property deletion', () => {
      const component = createMockComponent();
      const state = createReactive<{ count: number; temp?: string }>(
        component,
        { count: 0, temp: 'value' },
      );

      delete state.temp;

      expect(component.update).toHaveBeenCalled();
      expect(state.temp).toBeUndefined();
    });

    it('should handle multiple property changes', () => {
      const component = createMockComponent();
      const state = createReactive(component, { a: 1, b: 2, c: 3 });

      state.a = 10;
      state.b = 20;
      state.c = 30;

      expect(component.update).toHaveBeenCalledTimes(3);
    });

    it('should catch and log errors during update', () => {
      const component = createMockComponent();
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

      component.update = vi.fn(() => {
        throw new Error('Update error');
      });

      const state = createReactive(component, { count: 0 });
      state.count = 1;

      expect(consoleError).toHaveBeenCalledWith(
        '[riot-composables] Error during component update:',
        expect.any(Error)
      );

      consoleError.mockRestore();
    });

    it('should allow creating multiple reactive states', () => {
      const component = createMockComponent();

      const state1 = createReactive(component, { count: 0 });
      const state2 = createReactive(component, { count: 1 });

      // Both states should work independently
      expect(state1.count).toBe(0);
      expect(state2.count).toBe(1);

      state1.count = 10;
      state2.count = 20;

      expect(state1.count).toBe(10);
      expect(state2.count).toBe(20);

      // Each state change should trigger an update
      expect(component.update).toHaveBeenCalledTimes(2);
    });
  });

  describe('arrays', () => {
    it('should trigger a single update per mutating array method', () => {
      const component = createMockComponent();
      const state = createReactive(component, { items: ['a', 'b', 'c'] });

      state.items.push('d');
      expect(state.items).toEqual(['a', 'b', 'c', 'd']);
      expect(component.update).toHaveBeenCalledTimes(1);

      state.items.pop();
      expect(component.update).toHaveBeenCalledTimes(2);

      state.items.splice(0, 1, 'x', 'y');
      expect(state.items).toEqual(['x', 'y', 'b', 'c']);
      expect(component.update).toHaveBeenCalledTimes(3);

      state.items.sort();
      expect(component.update).toHaveBeenCalledTimes(4);
    });

    it('should trigger update on index assignment', () => {
      const component = createMockComponent();
      const state = createReactive(component, { items: [1, 2, 3] });

      state.items[0] = 10;

      expect(state.items[0]).toBe(10);
      expect(component.update).toHaveBeenCalledTimes(1);
    });

    it('should not trigger update when a mutator changes nothing', () => {
      const component = createMockComponent();
      const state = createReactive(component, { items: [] as number[] });

      state.items.pop();

      expect(component.update).not.toHaveBeenCalled();
    });

    it('should make objects inside arrays reactive', () => {
      const component = createMockComponent();
      const state = createReactive(component, {
        todos: [{ title: 'a', done: false }],
      });

      state.todos[0].done = true;

      expect(component.update).toHaveBeenCalledTimes(1);
      expect(state.todos[0].done).toBe(true);
    });

    it('should support a reactive array as root state', () => {
      const component = createMockComponent();
      const list = createReactive(component, [1, 2]);

      list.push(3);

      expect(list).toEqual([1, 2, 3]);
      expect(component.update).toHaveBeenCalledTimes(1);
    });

    it('should keep non-mutating array methods working', () => {
      const component = createMockComponent();
      const state = createReactive(component, { items: [1, 2, 3] });

      expect(state.items.map((n) => n * 2)).toEqual([2, 4, 6]);
      expect(state.items.includes(2)).toBe(true);
      expect(component.update).not.toHaveBeenCalled();
    });
  });

  describe('proxy identity', () => {
    it('should return the same proxy for the same nested object', () => {
      const component = createMockComponent();
      const state = createReactive(component, { user: { name: 'John' } });

      expect(state.user).toBe(state.user);
    });

    it('should store raw values when assigning a reactive object', () => {
      const component = createMockComponent();
      const state = createReactive(component, {
        a: { n: 1 },
        b: null as { n: number } | null,
      });

      state.b = state.a;

      expect(toRaw(state).b).toBe(toRaw(state.a));
      expect(isReactive(toRaw(state).b)).toBe(false);
      expect(state.b).toBe(state.a);
    });

    it('should trigger update when adding a property set to undefined', () => {
      const component = createMockComponent();
      const state = createReactive<{ value?: undefined }>(component, {});

      state.value = undefined;

      expect('value' in state).toBe(true);
      expect(component.update).toHaveBeenCalledTimes(1);
    });
  });

  describe('isReactive', () => {
    it('should return false for non-reactive values', () => {
      expect(isReactive(null)).toBe(false);
      expect(isReactive(undefined)).toBe(false);
      expect(isReactive(42)).toBe(false);
      expect(isReactive('string')).toBe(false);
      expect(isReactive({})).toBe(false);
      expect(isReactive([])).toBe(false);
      expect(isReactive({ __isReactive__: true })).toBe(false);
    });

    it('should return true for reactive state and its nested objects', () => {
      const component = createMockComponent();
      const state = createReactive(component, {
        user: { name: 'John' },
        items: [{ id: 1 }],
      });

      expect(isReactive(state)).toBe(true);
      expect(isReactive(state.user)).toBe(true);
      expect(isReactive(state.items)).toBe(true);
      expect(isReactive(state.items[0])).toBe(true);
    });
  });

  describe('toRaw', () => {
    it('should return primitive values as-is', () => {
      expect(toRaw(42)).toBe(42);
      expect(toRaw('string')).toBe('string');
      expect(toRaw(true)).toBe(true);
      expect(toRaw(null)).toBe(null);
      expect(toRaw(undefined)).toBe(undefined);
    });

    it('should return non-reactive objects as-is', () => {
      const original = { a: 1, b: 2 };
      expect(toRaw(original)).toBe(original);

      const array = [1, 2, 3];
      expect(toRaw(array)).toBe(array);
    });

    it('should return the original object of a reactive state', () => {
      const component = createMockComponent();
      const original = { user: { name: 'John' } };
      const state = createReactive(component, original);

      expect(toRaw(state)).toBe(original);
      expect(toRaw(state.user)).toBe(original.user);
    });

    it('should not trigger updates when mutating the raw object', () => {
      const component = createMockComponent();
      const state = createReactive(component, { count: 0 });

      toRaw(state).count++;

      expect(state.count).toBe(1);
      expect(component.update).not.toHaveBeenCalled();
    });

    it('should unwrap a reactive object passed as initial state', () => {
      const component = createMockComponent();
      const original = { count: 0 };
      const first = createReactive(component, original);
      const second = createReactive(component, first);

      expect(toRaw(second)).toBe(original);
    });
  });
});
