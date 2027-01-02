import { signalStoreStructure, toolkitMutations } from './signalstore.mjs';

// Look up named imports so aliases keep the same checks.
function componentRule(check) {
  return {
    meta: { type: 'suggestion', schema: [] },
    create(context) {
      const imports = new Map();
      for (const statement of context.sourceCode.ast.body) {
        if (statement.type !== 'ImportDeclaration' || statement.importKind === 'type') continue;
        for (const spec of statement.specifiers) {
          if (spec.type !== 'ImportSpecifier' || spec.importKind === 'type') continue;
          imports.set(spec.local.name, { name: spec.imported.name, from: statement.source.value, spec });
        }
      }
      return {
        ClassDeclaration(node) {
          const decorator = node.decorators.find(({ expression }) => {
            if (expression.type !== 'CallExpression') return false;
            const symbol = imports.get(expression.callee.name);
            return symbol?.name === 'Component' && symbol.from === '@angular/core';
          });
          if (decorator) check(context, node, decorator.expression.arguments[0], imports);
        },
      };
    },
  };
}

export default {
  rules: {
    'signalstore-structure': signalStoreStructure,
    'toolkit-mutations': toolkitMutations,
    'feature-view': componentRule((context, node, metadata) => {
      const providers = metadata?.properties?.find(p => p.key?.name === 'providers')?.value;
      if (!providers?.elements?.some(p => /Store$/.test(p?.name))) return;
      const [folder, filename] = context.filename.replaceAll('\\', '/').split('/').slice(-2);
      const stem = filename.replace(/(\.component)?\.ts$/, '');
      if (folder !== stem) {
        context.report({ node: node.id, message: `Regrouper la vue et ses fichiers dans le dossier ${stem}/.` });
      }
    }),
    'component-api': componentRule((context, _node, _metadata, imports) => {
      for (const { name, from, spec } of imports.values()) {
        if (from.startsWith('@workspace/frontend-data-access/') ||
            (from === '@angular/common/http' && name === 'HttpClient') ||
            (from === 'apollo-angular' && name === 'Apollo')) {
          context.report({ node: spec, message: `Déplacer l’accès à ${name} dans un service ou un store. Le composant délègue au store local.` });
        }
      }
    }),
    'component-size': componentRule((context, node, metadata) => {
      if (context.sourceCode.lines.length > 200) {
        context.report({ node: node.id, message: 'Fichier de composant de plus de 200 lignes. Isoler une section de vue ou extraire la logique dans un store.' });
      }
      const template = metadata?.properties?.find(p => (p.key?.name ?? p.key?.value) === 'template')?.value;
      if (template && template.loc.end.line - template.loc.start.line + 1 > 80) {
        context.report({ node: template, message: 'Template de plus de 80 lignes. Identifier une section pouvant devenir un composant enfant.' });
      }
    }),
  },
};
