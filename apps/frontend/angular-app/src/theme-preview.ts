const builderOrigins = new Set([
  'https://materialthemebuilder.com',
  'https://www.materialthemebuilder.com',
  'http://localhost:4200',
]);

export function listenForThemePreview(view: Window) {
  const builder: Window | null = view.opener;
  if (!builder) return;

  const { document } = view;
  const root = document.documentElement;
  let origin: string | undefined;
  let keys: string[] = [];
  let densityClass = '';
  const fonts = new Set<string>();

  view.addEventListener('message', (event) => {
    if (event.source !== builder || !builderOrigins.has(event.origin)) return;
    const message = event.data;
    if (!origin) {
      if (message?.type !== 'mtb-bootstrap' || message.parentOrigin !== event.origin) return;
      origin = event.origin;
      builder.postMessage({ type: 'mtb-ready' }, origin);
      return;
    }
    if (event.origin !== origin || !['mtb-init', 'mtb-theme-update'].includes(message?.type)) return;

    // Each update is a complete snapshot. Drop overrides that the builder removed.
    const variables = message.variables ?? {};
    for (const key of keys) {
      if (!Object.hasOwn(variables, key)) root.style.removeProperty(key);
    }
    keys = Object.keys(variables).filter(key => /^--(mat|mdc)-/.test(key));
    for (const key of keys) root.style.setProperty(key, variables[key]);

    if (message.type === 'mtb-init' && message.densityCss && !document.getElementById('mtb-density-styles')) {
      const style = document.createElement('style');
      style.id = 'mtb-density-styles';
      style.textContent = message.densityCss;
      document.head.append(style);
    }
    if (densityClass) root.classList.remove(densityClass);
    const density = message.density;
    densityClass = Number.isInteger(density) && density < 0 && density >= -5
      ? 'mtb-density-neg' + Math.abs(density) : 'mtb-density-0';
    root.classList.add(densityClass);

    for (const url of message.fonts ?? []) {
      if (typeof url !== 'string' || !url.startsWith('https://fonts.googleapis.com/') || fonts.has(url)) continue;
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = url;
      document.head.append(link);
      fonts.add(url);
    }
  });
}
