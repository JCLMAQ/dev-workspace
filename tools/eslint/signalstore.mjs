const signals = '@ngrx/signals';
const toolkit = '@ngrx-toolkit/core';

function importedCalls(program) {
  const imports = new Map();
  for (const statement of program.body) {
    if (statement.type !== 'ImportDeclaration' || statement.importKind === 'type') continue;
    for (const spec of statement.specifiers) {
      if (spec.importKind === 'type') continue;
      imports.set(spec.local.name, { source: statement.source.value, name: spec.imported?.name });
    }
  }
  return callee => {
    if (callee.type === 'Identifier') return imports.get(callee.name);
    if (callee.type === 'MemberExpression' && !callee.computed) {
      const namespace = imports.get(callee.object.name);
      if (namespace && !namespace.name)
        return { source: namespace.source, name: callee.property.name };
    }
  };
}

const suffixes = new Map([
  [signals, { signalStore: '-store', withMethods: '-store-methods' }],
  [toolkit, { withMutations: '-store-mutations' }],
]);

export const signalStoreStructure = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      location: 'Placer {{name}} dans store/<fonctionnalité>{{suffix}}.ts.',
      slice: 'Importer l’état initial de {{file}} pour withState.',
      feature: 'Composer {{name}} avec signalStoreFeature dans une feature dédiée.',
      props: 'Injecter les dépendances privées avec withProps dans le store.',
    },
  },
  create(context) {
    const file = context.filename.replaceAll('\\', '/');
    const resolve = importedCalls(context.sourceCode.ast);
    return {
      CallExpression(node) {
        const { source, name } = resolve(node.callee) ?? {};
        if (
          source === '@angular/core' &&
          name === 'inject' &&
          /-store-(methods|mutations)\.ts$/.test(file)
        ) {
          context.report({ node, messageId: 'props' });
          return;
        }
        if (source === signals && name === 'withState' && file.endsWith('-store.ts')) {
          const slice =
            './' +
            file
              .split('/')
              .pop()
              .replace(/-store\.ts$/, '-slice');
          if (node.arguments.length !== 1 || resolve(node.arguments[0])?.source !== slice) {
            context.report({ node, messageId: 'slice', data: { file: slice } });
          }
          return;
        }
        const suffix = suffixes.get(source)?.[name];
        if (typeof suffix !== 'string') return;
        const stem = file
          .split('/')
          .pop()
          .slice(0, -suffix.length - 3);
        if (
          !/(^|\/)store\/[^/]+$/.test(file) ||
          !file.endsWith(suffix + '.ts') ||
          !/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(stem)
        ) {
          context.report({ node, messageId: 'location', data: { name, suffix } });
          return;
        }
        if (name === 'signalStore') return;
        const parent = node.parent;
        const wrapper = parent.type === 'CallExpression' && resolve(parent.callee);
        if (wrapper?.source !== signals || wrapper.name !== 'signalStoreFeature') {
          context.report({ node, messageId: 'feature', data: { name } });
        }
      },
    };
  },
};

export const toolkitMutations = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      mutation:
        'Déclarer {{name}} avec withMutations dans store/<fonctionnalité>-store-mutations.ts.',
      observable:
        'Utiliser les ressources ou mutations de @ngrx-toolkit/core pour les appels du store.',
    },
  },
  create(context) {
    const resolve = importedCalls(context.sourceCode.ast);
    return {
      CallExpression(node) {
        const { source, name } = resolve(node.callee) ?? {};
        if (
          source === 'rxjs' &&
          ['firstValueFrom', 'lastValueFrom'].includes(name) &&
          /(^|[/\\])store[/\\].+\.ts$/.test(context.filename)
        ) {
          context.report({ node, messageId: 'observable' });
        }
        if (source !== toolkit || !['httpMutation', 'rxMutation'].includes(name)) return;
        if (
          !context.sourceCode.getAncestors(node).some(ancestor => {
            if (ancestor.type !== 'CallExpression') return false;
            const symbol = resolve(ancestor.callee);
            return symbol?.source === toolkit && symbol.name === 'withMutations';
          }) &&
          !/(^|[/\\])services[/\\]/.test(context.filename)
        ) {
          context.report({ node, messageId: 'mutation', data: { name } });
        }
      },
    };
  },
};
