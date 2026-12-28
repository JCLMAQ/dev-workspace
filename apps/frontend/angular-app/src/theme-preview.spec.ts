import { expect, test, vi } from 'vitest';
import { listenForThemePreview } from './theme-preview';

test('applique les instantanés du Builder uniquement après connexion à la fenêtre parente', () => {
  const frame = document.createElement('iframe');
  document.body.append(frame);
  try {
    const view = frame.contentWindow!;
    Object.defineProperty(view, 'opener', { value: window });
    const ready = vi.spyOn(window, 'postMessage').mockImplementation(() => undefined);
    const origin = 'https://www.materialthemebuilder.com';
    const send = (data: object, from = origin, source: Window = window) =>
      view.dispatchEvent(new MessageEvent('message', { data, origin: from, source }));
    const root = view.document.documentElement;
    const toolbar = '--mat-toolbar-container-background-color';
    const sidebar = '--mat-sidenav-container-background-color';
    const init = {
      type: 'mtb-init', density: -2, densityCss: '.mtb-density-neg2 { --mat-toolbar-standard-height: 56px; }',
      variables: { [toolbar]: '#123456', [sidebar]: '#abcdef', '--layout-primary': 'red' },
    };
    listenForThemePreview(view);
    send(init);
    expect(root.style.getPropertyValue(toolbar)).toBe('');
    send({ type: 'mtb-bootstrap', parentOrigin: 'https://example.org' }, 'https://example.org');
    send({ type: 'mtb-bootstrap', parentOrigin: origin }, origin, view);
    expect(ready).not.toHaveBeenCalled();
    send({ type: 'mtb-bootstrap', parentOrigin: origin });
    expect(ready).toHaveBeenCalledWith({ type: 'mtb-ready' }, origin);
    send(init);
    expect(root.style.getPropertyValue(toolbar)).toBe('#123456');
    expect(root.style.getPropertyValue(sidebar)).toBe('#abcdef');
    expect(root.style.getPropertyValue('--layout-primary')).toBe('');
    expect(view.getComputedStyle(root).getPropertyValue('--mat-toolbar-standard-height')).toBe('56px');

    const update = { type: 'mtb-theme-update', variables: { [toolbar]: '#987654' }, density: 0 };
    send(update, 'https://materialthemebuilder.com');
    expect(root.style.getPropertyValue(toolbar)).toBe('#123456');
    send(update);
    expect(root.style.getPropertyValue(toolbar)).toBe('#987654');
    expect(root.style.getPropertyValue(sidebar)).toBe('');
    expect(root.classList.contains('mtb-density-neg2')).toBe(false);
  } finally {
    vi.restoreAllMocks();
    frame.remove();
  }
});
