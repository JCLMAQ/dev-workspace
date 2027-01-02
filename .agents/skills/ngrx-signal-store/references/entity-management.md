# Entity Management (@ngrx/signals/entities)

## withEntities Feature

```ts
import { signalStore } from '@ngrx/signals';
import { withEntities } from '@ngrx/signals/entities';

type Todo = { id: number; text: string; completed: boolean };

export const TodosStore = signalStore(withEntities<Todo>());
```

Adds signals:

- `ids: Signal<EntityId[]>` - array of all entity IDs
- `entityMap: Signal<EntityMap<Todo>>` - map of entities by ID
- `entities: Signal<Todo[]>` - computed array of all entities

## Entity Updaters

```ts
import { patchState, signalStore, withMethods } from '@ngrx/signals';
import {
  addEntity,
  addEntities,
  prependEntity,
  prependEntities,
  updateEntity,
  updateEntities,
  updateAllEntities,
  setEntity,
  setEntities,
  setAllEntities,
  upsertEntity,
  upsertEntities,
  removeEntity,
  removeEntities,
  removeAllEntities,
  withEntities,
} from '@ngrx/signals/entities';
```

### Add

```ts
patchState(store, addEntity(todo));
patchState(store, addEntities([todo1, todo2]));
patchState(store, prependEntity(todo)); // add to beginning
patchState(store, prependEntities([todo1, todo2]));
```

### Update

```ts
// By ID with partial changes
patchState(store, updateEntity({ id: 1, changes: { completed: true } }));

// By ID with updater function
patchState(
  store,
  updateEntity({
    id: 1,
    changes: (todo) => ({ completed: !todo.completed }),
  }),
);

// Multiple by IDs
patchState(store, updateEntities({ ids: [1, 2], changes: { completed: true } }));

// Multiple by predicate
patchState(
  store,
  updateEntities({
    predicate: ({ text }) => text.endsWith('done'),
    changes: { text: '' },
  }),
);

// All entities
patchState(store, updateAllEntities({ completed: true }));
patchState(
  store,
  updateAllEntities((todo) => ({ text: `${todo.text} ${todo.id}` })),
);
```

### Set (add or replace)

```ts
patchState(store, setEntity(todo));
patchState(store, setEntities([todo1, todo2]));
patchState(store, setAllEntities([todo1, todo2, todo3])); // replace entire collection
```

### Upsert (add or merge)

```ts
patchState(store, upsertEntity(todo));
patchState(store, upsertEntities([todo1, todo2]));
```

### Remove

```ts
patchState(store, removeEntity(1));
patchState(store, removeEntities([1, 2]));
patchState(
  store,
  removeEntities((todo) => todo.completed),
);
patchState(store, removeAllEntities());
```

## Custom Entity Identifier

```ts
import { SelectEntityId } from '@ngrx/signals/entities';

type Todo = { key: number; text: string; completed: boolean };

const selectId: SelectEntityId<Todo> = (todo) => todo.key;

export const TodosStore = signalStore(
  withEntities<Todo>(),
  withMethods((store) => ({
    addTodos(todos: Todo[]): void {
      patchState(store, addEntities(todos, { selectId }));
    },
    setTodo(todo: Todo): void {
      patchState(store, setEntity(todo, { selectId }));
    },
    completeAllTodos(): void {
      patchState(store, updateAllEntities({ completed: true }, { selectId }));
    },
    removeTodo(key: number): void {
      patchState(store, removeEntity(key)); // remove* auto-selects correct ID
    },
  })),
);
```

## Named Entity Collections

```ts
import { signalStore, type } from '@ngrx/signals';
import { withEntities, addEntity, removeEntity } from '@ngrx/signals/entities';

type Todo = { id: number; text: string; completed: boolean };

export const TodosStore = signalStore(withEntities({ entity: type<Todo>(), collection: 'todo' }));
// Properties: todoIds, todoEntityMap, todoEntities
```

Updaters require collection name:

```ts
patchState(store, addEntity(todo, { collection: 'todo' }));
patchState(store, removeEntity(id, { collection: 'todo' }));
```

### Multiple Collections

```ts
export const LibraryStore = signalStore(
  withEntities({ entity: type<Book>(), collection: 'book' }),
  withEntities({ entity: type<Author>(), collection: 'author' }),
  withEntities({ entity: type<Category>(), collection: 'category' }),
  withMethods((store) => ({
    addBook(book: Book): void {
      patchState(store, addEntity(book, { collection: 'book' }));
    },
    addAuthor(author: Author): void {
      patchState(store, addEntity(author, { collection: 'author' }));
    },
  })),
);
```

## entityConfig

Reduces repetition for custom entity configurations:

```ts
import { entityConfig, withEntities, addEntity, removeEntity } from '@ngrx/signals/entities';

type Todo = { key: number; text: string; completed: boolean };

const todoConfig = entityConfig({
  entity: type<Todo>(),
  collection: 'todo',
  selectId: (todo) => todo.key,
});

export const TodosStore = signalStore(
  withEntities(todoConfig),
  withMethods((store) => ({
    addTodo(todo: Todo): void {
      patchState(store, addEntity(todo, todoConfig));
    },
    removeTodo(todo: Todo): void {
      patchState(store, removeEntity(todo, todoConfig));
    },
  })),
);
```

## Private Entity Collections

Use `_` prefix for the collection name:

```ts
const todoConfig = entityConfig({
  entity: type<Todo>(),
  collection: '_todo',
});

const TodosStore = signalStore(
  withEntities(todoConfig),
  withComputed(({ _todoEntities }) => ({
    todos: _todoEntities, // expose publicly
  })),
);
```
