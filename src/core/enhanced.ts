/**
 * Helpers to access the composables API of a component
 */

import type { ComponentInstance, EnhancedComponent } from '../types';

/**
 * Check whether a component has been enhanced by the composables plugin
 */
export function isEnhancedComponent(
  component: unknown,
): component is EnhancedComponent {
  return (
    component !== null &&
    typeof component === 'object' &&
    '__composables__' in component
  );
}

/**
 * Return the component typed as an `EnhancedComponent`,
 * or throw a helpful error if the plugin has not enhanced it
 */
export function toEnhancedComponent<Component extends ComponentInstance>(
  component: Component,
): Component & EnhancedComponent {
  if (!isEnhancedComponent(component)) {
    throw new Error(
      '[riot-composables] The component is not enhanced. ' +
        'Call installComposables() before mounting any component.',
    );
  }

  return component as Component & EnhancedComponent;
}
