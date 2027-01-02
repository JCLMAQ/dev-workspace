import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Linter } from 'eslint';
import ts from 'typescript-eslint';
import frontend from './frontend.mjs';

function lint(source) {
  const messages = new Linter().verify(source, [{
    files: ['**/*.ts'],
    languageOptions: { parser: ts.parser },
    plugins: { workspace: frontend },
    rules: { 'workspace/component-api': 'warn', 'workspace/component-size': 'warn' },
  }], { filename: 'example.ts' });
  assert.ok(messages.every(m => !m.fatal && m.severity === 1), JSON.stringify(messages));
  return messages.map(m => m.ruleId);
}

const component = "import { Component as View } from '@angular/core'; @View({}) class Example {}";
const api = "import { RestApi as Rest } from '@workspace/frontend-data-access/rest/api';";

test('détecte les alias REST, HTTP et Apollo dans un fichier de composant', () => {
  for (const dependency of [api, "import { HttpClient } from '@angular/common/http';",
    "import { Apollo } from 'apollo-angular';"]) {
    assert.deepEqual(lint(dependency + component), ['workspace/component-api']);
  }
});

test('autorise les stores, les types et les dépendances de présentation', () => {
  assert.deepEqual(lint(api + 'class ExampleStore {}'), []);
  assert.deepEqual(lint("import { I18n } from '@workspace/frontend-ui/i18n';" +
    "import type { ProjectsQuery } from '@workspace/frontend-data-access/graphql/api';" + component), []);
});

test('applique les seuils au fichier et au template séparément', () => {
  assert.deepEqual(lint(component + '\n'.repeat(199)), []);
  assert.deepEqual(lint(component + '\n'.repeat(200)), ['workspace/component-size']);
  const template = n => component.replace('@View({})', '@View({ template: `' + '\n'.repeat(n - 1) + '` })');
  assert.deepEqual(lint(template(80)), []);
  assert.deepEqual(lint(template(81)), ['workspace/component-size']);
});
