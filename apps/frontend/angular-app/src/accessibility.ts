import axe from 'axe-core';
import { expect } from 'vitest';

export async function expectAccessible(root: HTMLElement) {
  // jsdom ne calcule pas le rendu des couleurs. Vérifier le contraste en navigateur.
  const { violations } = await axe.run(root, { rules: { 'color-contrast': { enabled: false } } });
  expect(violations.flatMap(({ id, nodes }) =>
    nodes.map(node => ({ id, target: node.target, reason: node.failureSummary })),
  )).toEqual([]);
}
