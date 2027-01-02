import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Linter } from 'eslint';
import ts from 'typescript-eslint';
import frontend from './frontend.mjs';

function check(file, source) {
  const messages = new Linter().verify(
    source,
    [
      {
        files: ['**/*.ts'],
        languageOptions: { parser: ts.parser },
        plugins: { workspace: frontend },
        rules: {
          'workspace/signalstore-structure': 'error',
          'workspace/toolkit-mutations': 'error',
          'workspace/feature-view': 'error',
        },
      },
    ],
    { filename: file },
  );
  assert.ok(
    messages.every(m => !m.fatal && m.severity === 2),
    JSON.stringify(messages),
  );
  return messages.map(m => m.messageId ?? m.ruleId);
}

const signals =
  "import { signalStore as create, withState, withMethods, signalStoreFeature as feature } from '@ngrx/signals';";
const toolkit = "import * as kit from '@ngrx-toolkit/core';";
const store =
  signals +
  "import { initialState } from './todo-slice'; const TodoStore = create(withState(initialState));";

test('impose le dossier store et le radical du slice avec alias', () => {
  assert.deepEqual(check('todo/store/todo-store.ts', store), []);
  assert.deepEqual(check('todo/stores/todo-store.ts', store), ['location']);
  assert.deepEqual(check('todo/todo.store.ts', store), ['location']);
  assert.deepEqual(check('todo/store/todo-store.ts', store.replace('todo-slice', 'other-slice')), [
    'slice',
  ]);
  assert.deepEqual(check('todo/store/todo-store.ts', signals + 'create(withState({}));'), [
    'slice',
  ]);
});

test('isole les méthodes, les injections et les mutations dans les bonnes features', () => {
  const methods = signals + 'feature(withMethods(() => ({})));';
  const mutations =
    signals + toolkit + 'feature(kit.withMutations(() => ({save: kit.rxMutation(operation)})));';
  assert.deepEqual(check('store/todo-store.ts', methods), ['location']);
  assert.deepEqual(check('store/todo-store-methods.ts', methods), []);
  assert.deepEqual(check('store/todo-store-methods.ts', signals + 'withMethods(factory);'), [
    'feature',
  ]);
  assert.deepEqual(
    check('store/todo-store-methods.ts', "import {inject} from '@angular/core'; inject(Api);"),
    ['props'],
  );
  assert.deepEqual(check('store/todo-store-mutations.ts', mutations), []);
  assert.deepEqual(check('store/todo-store.ts', mutations), ['location']);
  assert.deepEqual(check('store/todo-store.ts', toolkit + 'kit.httpMutation(options);'), [
    'mutation',
  ]);
  assert.deepEqual(check('services/todo-service.ts', toolkit + 'kit.httpMutation(options);'), []);
});

test('détecte les conversions RxJS du store et ignore les homonymes', () => {
  assert.deepEqual(
    check(
      'store/todo-store-methods.ts',
      "import {firstValueFrom as read} from 'rxjs'; read(data);",
    ),
    ['observable'],
  );
  assert.deepEqual(check('todo.ts', "import {signalStore} from './other'; signalStore();"), []);
});

test('regroupe les composants propriétaires sans contraindre le catalogue de présentation', () => {
  const view =
    "import { Component } from '@angular/core'; @Component({providers: [TodoStore]}) class Todo {}";
  assert.deepEqual(check('src/todo.ts', view), ['workspace/feature-view']);
  assert.deepEqual(check('src/todo/todo.component.ts', view), []);
  assert.deepEqual(check('catalog/widgets.ts', view.replace('TodoStore', '')), []);
});
