# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-11

First stable release, with full TypeScript support and reliable deep reactivity.

### Added

- `defineComponent` types `this` inside a component object as an enhanced Riot component, with typed props, state and fields assigned at runtime. It returns the object unchanged, so it works as the default export of a `.riot` file.

  ```ts
  export default defineComponent<Props, State, Fields>()({
    onBeforeMount(props) {
      this.counter = useReactive(this, { count: props.initial });
    },
  });
  ```

- `isEnhancedComponent` type guard.
- New public types: `ComponentInstance`, `ComputedRef`, `WatchSource`, `ComposablesMethods`, `ComponentLifecycle`, `ComponentThis`, `DefineComponentOptions`, `DefaultProps` and `DefaultState`.
- `EnhancedComponent<Props, State>` now takes type parameters for props and state.
- `createWatchMultiple` infers the value type of each watcher.
- Type definitions for CommonJS consumers (`dist/index.d.cts`).

### Changed

- Composables and low-level `create*` functions accept any Riot component. If the plugin has not enhanced the component, they throw an error asking you to call `installComposables()`.
- Mutating array methods (`push`, `pop`, `shift`, `unshift`, `splice`, `sort`, `reverse`, `fill`, `copyWithin`) trigger a single update per call.
- `riot` (`^10.0.0`) is now declared as a peer dependency.

### Fixed

- Reactive arrays: mutating an array in reactive state did not trigger a component update.
- Reading the same nested object returned a new proxy each time (`state.user !== state.user`).
- `isReactive` always returned `false` for reactive state.
- `toRaw` returned a shallow copy instead of the original object.
- Assigning a reactive object stored the proxy inside the raw state.
- CommonJS consumers could not resolve the types (TS1479), because the CommonJS build was shipped as `index.js` in a `"type": "module"` package.
- `installComposables()` threw a `ReferenceError` in browsers without a bundler, because `process` is undefined there.
- The TypeScript examples in the documentation did not compile.

### Breaking changes

These affect you only if you relied on the previous behavior:

- `toRaw(value)` returns the original object behind a reactive proxy, and returns non-reactive objects as-is. It used to return a shallow copy.
- `isReactive` no longer returns `true` for plain objects that have a `__isReactive__` property.
- The CommonJS build moved from `dist/index.js` to `dist/index.cjs`. Imports through the package name (`require('riot-composables')`) are not affected.
- Type changes:
  - `DepsGetter` returns `readonly unknown[]`.
  - `EffectData.deps` is `readonly unknown[]`.
  - The default type parameters of `ComputedData`, `WatchCallback` and `WatchData` are `unknown` instead of `any`.
  - `Composable` returns `unknown` by default.
  - `ComposablesPlugin` is now Riot's `ComponentEnhancer`.

### Known limitations

- Riot's own `withTypes` does not type `this` inside lifecycle hooks as a component. Use `defineComponent` with composables.
- With CommonJS and `moduleResolution: node16`/`nodenext`, Riot's own type definitions report an error. The same error occurs when you import `riot` directly.
- `createWatchObject` does not support deep watching yet. Passing `{ deep: true }` logs a warning.
- `Map` and `Set` inside reactive state are not reactive.

## [0.0.1] - 2025-12-10

Initial release.

[1.0.0]: https://github.com/kkeeth/riot-composables/releases/tag/v1.0.0
[0.0.1]: https://www.npmjs.com/package/riot-composables/v/0.0.1
