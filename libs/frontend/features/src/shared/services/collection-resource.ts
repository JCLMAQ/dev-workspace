import { DestroyRef, effect, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import type { Observable } from 'rxjs';

// Bridge explicit commands (await load()) to Angular's reactive resource lifecycle.
export function collectionResource<T>(read: () => Observable<T[]>) {
  const request = signal<number | undefined>(undefined);
  const ref = rxResource({ params: request, stream: read });
  let pending:
    { resolve: () => void; reject: (error: unknown) => void; previous?: T[] } | undefined;

  function reset() {
    request.set(undefined);
    pending?.resolve();
    pending = undefined;
  }

  inject(DestroyRef).onDestroy(reset);
  effect(() => {
    const snapshot = ref.snapshot();
    if (!pending) return;
    if (snapshot.status === 'error') {
      if (pending.previous) ref.set(pending.previous);
      pending.reject(snapshot.error);
    } else if (snapshot.status === 'resolved') {
      pending.resolve();
    } else return;
    pending = undefined;
  });

  function load() {
    return new Promise<void>((resolve, reject) => {
      if (pending) throw new Error('Collection request already in progress');
      pending = { resolve, reject, previous: ref.hasValue() ? ref.value() : undefined };
      request.update(value => (value ?? 0) + 1);
    });
  }

  return { ref, load, reset };
}
