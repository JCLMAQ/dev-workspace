export default {
  overrides: [{ files: ['**/*.scss'], customSyntax: 'postcss-scss' }],
  rules: {
    'block-no-empty': true,
    'color-no-invalid-hex': true,
    'declaration-block-no-duplicate-properties': [true, { ignore: ['consecutive-duplicates-with-different-values'] }],
    'property-no-unknown': [true, { severity: 'warning' }],
    'selector-pseudo-class-no-unknown': [true, { ignorePseudoClasses: ['host-context'], severity: 'warning' }],
  },
};
