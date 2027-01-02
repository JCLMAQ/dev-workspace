# Testing NgRx SignalStore

## Guiding Principles

- **Public API only** - don't assert on internal state
- **TestBed** is required for injection context

## Globally Provided Store

```ts
const CounterStore = signalStore({ providedIn: 'root' }, withState({ count: 0 }));

describe('CounterStore', () => {
  it('is defined with initial count', () => {
    const store = TestBed.inject(CounterStore);
    expect(store.count()).toBe(0);
  });
});
```

## Locally Provided Store

```ts
const CounterStore = signalStore(withState({ count: 0 }));

describe('CounterStore', () => {
  it('is defined with initial count', () => {
    TestBed.configureTestingModule({ providers: [CounterStore] });
    const store = TestBed.inject(CounterStore);
    expect(store.count()).toBe(0);
  });
});
```

## Testing Computed and Methods

```ts
const CounterStore = signalStore(
  { providedIn: 'root' },
  withState({ count: 0 }),
  withComputed(({ count }) => ({
    doubleCount: () => count() * 2,
  })),
  withMethods((store) => ({
    increment() {
      patchState(store, ({ count }) => ({ count: count + 1 }));
    },
  })),
);

it('updates doubleCount on increment', () => {
  const store = TestBed.inject(CounterStore);
  store.increment();
  expect(store.count()).toBe(1);
  expect(store.doubleCount()).toBe(2);
});
```

## The `unprotected` Helper

Bypass protected state in tests:

```ts
import { unprotected } from '@ngrx/signals/testing';

it('recomputes doubleCount when patched via unprotected', () => {
  const store = TestBed.inject(CounterStore);
  patchState(unprotected(store), { count: 5 });
  expect(store.count()).toBe(5);
  expect(store.doubleCount()).toBe(10);
});
```

## Mocking Dependencies

```ts
it('increments by step from injected service', () => {
  const mockStepService = { getStep: () => 3 };
  TestBed.configureTestingModule({
    providers: [{ provide: StepService, useValue: mockStepService }],
  });
  const store = TestBed.inject(CounterStore);
  store.increment();
  expect(store.count()).toBe(3);
});
```

## Testing signalMethod

```ts
it('increments by static step synchronously', () => {
  const store = TestBed.inject(CounterStore);
  store.increment(1);
  expect(store.count()).toBe(1);
  store.increment(2);
  expect(store.count()).toBe(3);
});

it('increments by signal step after tick', async () => {
  const store = TestBed.inject(CounterStore);
  const step = signal(2);
  TestBed.runInInjectionContext(() => store.increment(step));
  expect(store.count()).toBe(0);
  await expect.poll(() => store.count()).toBe(2);

  step.set(3);
  await expect.poll(() => store.count()).toBe(5);

  // Alternative: TestBed.tick()
  step.set(1);
  TestBed.tick();
  expect(store.count()).toBe(6);
});
```

## Testing rxMethod

```ts
it('works with synchronous Observable', () => {
  const store = TestBed.inject(CounterStore);
  store.increment(of(1, 2, 3));
  expect(store.count()).toBe(6);
});

it('works with asynchronous Observable', async () => {
  const store = TestBed.inject(CounterStore);
  store.increment(scheduled([1, 2, 3], asyncScheduler));
  expect(store.count()).toBe(0);
  await expect.poll(() => store.count()).toBe(6);
});
```

## Mocking the Store for Component Tests

```ts
it('uses mock store', async () => {
  const count = signal(0);
  const mockStore = {
    count,
    increment() {
      count.set(count() + 1);
    },
  };

  TestBed.configureTestingModule({
    providers: [{ provide: CounterStore, useValue: mockStore }],
  }).createComponent(CounterComponent);
});
```

Best practice: assert on state rather than method calls.

## Testing Custom Features

Create a minimal store wrapping the feature:

```ts
describe('withCounter', () => {
  it('works', () => {
    const CounterStore = signalStore({ providedIn: 'root' }, withCounter());
    const store = TestBed.inject(CounterStore);
    expect(store.count()).toBe(0);
    store.increment();
    expect(store.count()).toBe(1);
    expect(store.doubleCount()).toBe(2);
  });
});
```
