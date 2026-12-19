# ngrx-toolkit: Storage Sync & Miscellaneous Features

Package: `@ngrx-toolkit/core`

## withStorageSync

Synchronizes state with Web Storage or IndexedDB. Falls back to stub on server.

### Basic (localStorage)

```ts
import { withStorageSync } from '@ngrx-toolkit/core';

const UserStore = signalStore(withState({ name: 'John' }), withStorageSync('user'));
```

### Disabling Auto Sync

```ts
const UserStore = signalStore(
  withState({ name: 'John' }),
  withStorageSync({ key: 'user', autoSync: false }),
);

// Manual:
store.readFromStorage();
store.writeToStorage();
store.clearStorage();
```

### Custom Serialization

```ts
withStorageSync({
  key: 'user',
  stringify: (state) => JSON.stringify({
    ...state,
    birthday: state.birthday.toISOString(),
  }),
  parse: (stateString) => {
    const serialized = JSON.parse(stateString);
    return { ...serialized, birthday: new Date(serialized.birthday) };
  },
}),
```

### Select Subset

```ts
withStorageSync({
  key: 'user',
  select: ({ name, birthday }) => ({ name, birthday }),
}),
```

### Session Storage

```ts
import { withSessionStorage, withStorageSync } from '@ngrx-toolkit/core';

withStorageSync('user', withSessionStorage());
```

### IndexedDB (Async)

```ts
import { withIndexedDB, withStorageSync } from '@ngrx-toolkit/core';

// Recommended: disabled auto sync
const UserStore = signalStore(
  withState({ name: 'John', birthday: new Date('1990-01-01') }),
  withStorageSync({ key: 'user', autoSync: false }, withIndexedDB()),
  withHooks({
    async onInit(store) {
      await store.readFromStorage();
    },
  }),
);

// With auto sync
const UserStore2 = signalStore(
  withState({ name: 'John' }),
  withStorageSync({ key: 'user' }, withIndexedDB()),
);

await store.whenSynced(); // wait for init/write completion
```

---

## withConditional

Conditionally activates a feature. Both branches must have identical state/props/methods types.

```ts
import { withConditional } from '@ngrx-toolkit/core';

signalStore(
  withMethods(() => ({
    useRealUser: () => true,
  })),
  withConditional(
    (store) => store.useRealUser(),
    withUser, // feature if true
    withFakeUser, // feature if false
  ),
);
```

---

## withReset

Adds `resetState()` to restore initial state:

```ts
import { withReset, setResetState } from '@ngrx-toolkit/core';

const Store = signalStore(
  withState({
    user: { id: 1, name: 'Konrad' },
    address: { city: 'Vienna', zip: '1010' },
  }),
  withReset(),
);

// Reset to initial:
store.resetState();

// Set custom reset point:
setResetState(store, {
  user: { id: 3, name: 'Jane' },
  address: { city: 'Berlin', zip: '10115' },
});
```

---

## withImmutableState

Runtime mutation protection (throws errors on direct mutations):

```ts
import { withImmutableState } from '@ngrx-toolkit/core';

const UserStore = signalStore(
  { providedIn: 'root' },
  withImmutableState({ user: { id: 1, name: 'Konrad' } }),
  withMethods((store) => ({
    mutateState() {
      patchState(store, (state) => {
        state.user.id = 2; // THROWS RUNTIME ERROR
        return state;
      });
    },
  })),
);
```

Protects against: mutations in `patchState`, external initial state changes, third-party mutations.

```ts
// Enable in production (default: dev only)
withImmutableState(initialState, { enableInProduction: true });
```

---

## withPagination

Pagination state and helpers for entity collections.

### Usage

```ts
import { withPagination } from '@ngrx-toolkit/core';

// Without collection
withPagination<Todo>();

// With collection
withPagination({ collection: 'todo', entity: type<Todo>() });
```

### State & Signals

- `currentPage`, `pageCount`, `pageSize`, `totalCount`
- `selectedPageEntities: Signal<E[]>`
- `hasNextPage`, `hasPreviousPage`
- `pageNavigationArray: Signal<Page[]>`

### Helper Functions

```ts
import {
  gotoPage,
  nextPage,
  previousPage,
  firstPage,
  setPageSize,
  setMaxPageNavigationArrayItems,
} from '@ngrx-toolkit/core';

patchState(store, gotoPage(3));
patchState(store, nextPage());
patchState(store, previousPage());
patchState(store, firstPage());
patchState(store, setPageSize(25));
patchState(store, setMaxPageNavigationArrayItems(7));

// With collection:
patchState(store, gotoPage(3, { collection: 'todo' }));
patchState(store, nextPage({ collection: 'todo' }));
```
