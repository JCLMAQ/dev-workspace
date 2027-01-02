# NgRx SignalStore FAQ

## How to connect SignalStore with Redux DevTools?

Use `withDevtools` from `@angular-architects/ngrx-toolkit` (see the **ngrx-toolkit** skill).

## Can I use the Flux/Redux pattern?

Yes. Since NgRx 19.2, the Events plugin supports Flux-style state management. See [events.md](events.md).

## Can I define SignalStore as a class?

Yes, but the functional style is recommended:

```ts
@Injectable()
export class CounterStore extends signalStore({ protectedState: false }, withState({ count: 0 })) {
  readonly doubleCount = computed(() => this.count() * 2);

  increment(): void {
    patchState(this, { count: this.count() + 1 });
  }
}
```

## How to get the type of a SignalStore?

```ts
const CounterStore = signalStore(withState({ count: 0 }));
type CounterStore = InstanceType<typeof CounterStore>;
```

## Can I inject via constructor?

Yes, by exporting the type with the same name:

```ts
// counter-store.ts
export const CounterStore = signalStore(withState({ count: 0 }));
export type CounterStore = InstanceType<typeof CounterStore>;

// counter.ts
@Component({
  /* ... */
})
export class Counter {
  constructor(readonly store: CounterStore) {}
}
```

## Can withComputed/withMethods reference other members in the same feature?

Yes, by defining local helpers:

```ts
export const BooksStore = signalStore(
  withState(initialState),
  withComputed(({ filter }) => {
    const sortDirection = computed(() => (filter.order() === 'asc' ? 1 : -1));
    return {
      sortDirection,
      sortDirectionReversed: () => sortDirection() * -1,
    };
  }),
);
```
