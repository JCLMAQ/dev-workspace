import { TestBed } from '@angular/core/testing';
import { afterEach, expect, test } from 'vitest';
import { Layout } from '@workspace/frontend-ui/layout';

afterEach(() => {
  localStorage.removeItem('theme.color');
  localStorage.removeItem('theme.lightDark');
});

test('applique les cinq couleurs et restaure le choix indépendamment du mode', async () => {
  localStorage.setItem('theme.lightDark', 'dark');
  const fixture = TestBed.createComponent(Layout);
  const layout: HTMLElement = fixture.nativeElement;
  fixture.detectChanges();

  const toggle = layout.querySelector<HTMLButtonElement>('.color-toggle')!;
  const colors = ['blue', 'green', 'orange', 'purple', 'red'];
  expect(layout.dataset['themeColor']).toBe('blue');

  const openColors = async () => {
    toggle.click();
    fixture.detectChanges();
    await fixture.whenStable();
    const options = document.querySelectorAll<HTMLButtonElement>('.theme-color-option');
    expect(options).toHaveLength(colors.length);
    return options;
  };

  let options = await openColors();
  for (const [index, color] of colors.entries()) {
    options[index].click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(layout.dataset['themeColor']).toBe(color);
    expect(layout.dataset['theme']).toBe('dark');
    expect(localStorage.getItem('theme.color')).toBe(color);
    options = await openColors();
    expect(options[index].getAttribute('aria-checked')).toBe('true');
  }

  fixture.destroy();
  const restored = TestBed.createComponent(Layout);
  restored.detectChanges();
  const restoredLayout: HTMLElement = restored.nativeElement;
  expect(restoredLayout.dataset['themeColor']).toBe('red');
  expect(restoredLayout.dataset['theme']).toBe('dark');
});
