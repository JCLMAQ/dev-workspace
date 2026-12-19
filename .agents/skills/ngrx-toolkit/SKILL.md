---
name: ngrx-toolkit
description: Generates code and provides guidance for @ngrx-toolkit/core, the community extension library for NgRx SignalStore. Trigger when working with withDevtools, updateState, withCallState, withDataService, withUndoRedo, withRedux, withResource, withEntityResources, withMutations, httpMutation, rxMutation, withStorageSync, withConditional, withReset, withImmutableState, withPagination, or any @ngrx-toolkit/core import.
license: MIT
metadata:
  author: Community
  version: '1.0'
---

# @ngrx-toolkit/core Developer Guidelines

**Package:** `@ngrx-toolkit/core`
**Install:** `npm i @ngrx-toolkit/core`

Community extension library for NgRx SignalStore. Consult the following references based on the task:

- **DevTools**: `withDevtools`, `updateState`, `renameDevtoolsName`, glitch tracking, production tree-shaking with `withDevtoolsStub`. Read [devtools.md](references/devtools.md)
- **Call State**: `withCallState` for loading/loaded/error tracking with named collections, `setLoading`, `setLoaded`, `setError`. Read [callstate-dataservice.md](references/callstate-dataservice.md)
- **Data Service**: `withDataService` for CRUD operations with entity stores via the `DataService` interface. Read [callstate-dataservice.md](references/callstate-dataservice.md)
- **Undo/Redo**: `withUndoRedo` for state history with configurable stack size, `clearUndoRedo`. Read [callstate-dataservice.md](references/callstate-dataservice.md)
- **Redux Pattern**: `withRedux` for actions/reducers/effects in SignalStore, `payload`, `noPayload`, `createReducer`, `createEffects`. Read [redux.md](references/redux.md)
- **Resources**: `withResource` for Angular Resource API integration, `withEntityResources` for entity-based resources, `mapToResource`. Read [resources.md](references/resources.md)
- **Mutations**: `withMutations`, `httpMutation`, `rxMutation` for write operations (POST/PUT/DELETE), flattening operators (`concatOp`, `switchOp`, `mergeOp`, `exhaustOp`). Read [mutations.md](references/mutations.md)
- **Storage Sync**: `withStorageSync` for localStorage, sessionStorage (`withSessionStorage`), IndexedDB (`withIndexedDB`) persistence. Read [storage-misc.md](references/storage-misc.md)
- **Conditional Features**: `withConditional` for feature toggling based on runtime conditions. Read [storage-misc.md](references/storage-misc.md)
- **Reset State**: `withReset` and `setResetState` for restoring initial state. Read [storage-misc.md](references/storage-misc.md)
- **Immutable State**: `withImmutableState` for runtime mutation protection. Read [storage-misc.md](references/storage-misc.md)
- **Pagination**: `withPagination` for paginated entity collections, `gotoPage`, `nextPage`, `previousPage`, `setPageSize`. Read [storage-misc.md](references/storage-misc.md)
