# ngrx-toolkit: withCallState, withDataService, withUndoRedo

Package: `@ngrx-toolkit/core`

## withCallState

Manages async operation states (loading, loaded, error).

### CallState Type

```ts
type CallState = 'init' | 'loading' | 'loaded' | { error: string };
```

### Unnamed (Default)

```ts
import { withCallState } from '@ngrx-toolkit/core';

export const TodosStore = signalStore(withCallState(), ...);
// State: callState
// Signals: loading(), loaded(), error()
```

### Named Collection

```ts
withCallState({ collection: 'todos' });
// State: todosCallState
// Signals: todosLoading(), todosLoaded(), todosError()
```

### Multiple Collections

```ts
withCallState({ collections: ['todos', 'categories'] });
// Creates separate states and signals for each
```

### Helper Methods

```ts
import { setLoading, setLoaded, setError } from '@ngrx-toolkit/core';

patchState(store, setLoading('todos'), setLoading('users'));
patchState(store, setLoaded('todos'));
patchState(store, setError(error, 'todos'));

// Unnamed:
patchState(store, setLoading());
patchState(store, setLoaded());
patchState(store, setError(error));
```

### Complete Example

```ts
import { withCallState, setLoading, setLoaded, setError } from '@ngrx-toolkit/core';

const store = signalStore(
  withCallState({ collections: ['todos', 'users'] }),
  withMethods((store) => ({
    async loadAll() {
      patchState(store, setLoading('todos'), setLoading('users'));
      // async operations
      patchState(store, setLoaded('todos'));
    },
  })),
);
```

## withDataService

Connects a DataService for CRUD operations.

### DataService Interface

```ts
interface DataService<E extends Entity, F extends Filter> {
  load(filter: F): Promise<E[]>;
  loadById(id: EntityId): Promise<E>;
  create(entity: E): Promise<E>;
  update(entity: E): Promise<E>;
  updateAll(entity: E[]): Promise<E[]>;
  delete(entity: E): Promise<void>;
}
```

### Basic Usage

```ts
import { withDataService, withCallState, withUndoRedo } from '@ngrx-toolkit/core';

export const SimpleFlightBookingStore = signalStore(
  { providedIn: 'root' },
  withCallState(),
  withEntities<Flight>(),
  withDataService({
    dataServiceType: FlightService,
    filter: { from: 'Paris', to: 'New York' },
  }),
  withUndoRedo(),
);
```

Provides: `filter`, `entities`, `selectedEntities`, `selectedIds`, `loading`, `load()`, `updateFilter()`, `updateSelected()`.

### With Named Collection

```ts
withCallState({ collection: 'flight' }),
withEntities({ entity: type<Flight>(), collection: 'flight' }),
withDataService({
  dataServiceType: FlightService,
  filter: { from: 'Graz', to: 'Hamburg' },
  collection: 'flight',
}),
withUndoRedo({ collections: ['flight'] }),
```

Generates prefixed properties: `flightFilter`, `flightEntities`, `loadFlightEntities()`, etc.

## withUndoRedo

### Configuration

```ts
import { withUndoRedo } from '@ngrx-toolkit/core';

const SyncStore = signalStore(
  withUndoRedo({
    maxStackSize: 100, // default: 100
    collections: ['flight'], // entity collections to track
    keys: ['test'], // non-entity keys to track
    skip: 0, // initial state changes to skip
  }),
);
```

### Properties & Methods

- `canUndo: Signal<boolean>`
- `canRedo: Signal<boolean>`
- `undo()`: revert to previous state
- `redo()`: move forward in state history

### clearUndoRedo

```ts
import { clearUndoRedo } from '@ngrx-toolkit/core';

clearUndoRedo(store); // soft reset
clearUndoRedo(store, { lastRecord: null }); // hard reset
```
