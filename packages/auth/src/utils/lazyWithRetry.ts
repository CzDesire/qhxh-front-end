import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import { reloadOnceOnStaleChunk } from '@qhxh/utils';

type DefaultExport = { default: ComponentType };

/**
 * Drop-in replacement for React.lazy(). After a deploy, hashed chunks
 * disappear; reload once so the new index.html is picked up instead of
 * surfacing "Failed to fetch dynamically imported module".
 */
export function lazyWithRetry<T extends DefaultExport>(
  factory: () => Promise<T>,
): LazyExoticComponent<T['default']> {
  return lazy(() =>
    factory().catch((error: unknown) => {
      if (reloadOnceOnStaleChunk(error)) {
        return new Promise<T>(() => {
          /* wait for the reload */
        });
      }
      throw error;
    }),
  );
}
