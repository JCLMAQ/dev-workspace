import { TestBed } from '@angular/core/testing';
import { afterEach, expect, test } from 'vitest';
import { Layout } from '@workspace/frontend-ui/layout';

afterEach(() => {
  localStorage.removeItem('theme.color');
  localStorage.removeItem('theme.lightDark');
});

test('applique les cinq couleurs et restaure le choix indépendamment du mode', () => {
  localStorage.setItem('theme.lightDark', 'dark');
  const fixture = TestBed.createComponent(Layout);
  const layout: HTMLElement = fixture.nativeElement;
  fixture.detectChanges();

  const options = layout.querySelectorAll<HTMLButtonElement>('.theme-color-option');
  const colors = ['blue', 'green', 'orange', 'purple', 'red'];
  expect(options).toHaveLength(colors.length);
  expect(layout.dataset['themeColor']).toBe('blue');

  colors.forEach((color, index) => {
    options[index].click();
    fixture.detectChanges();

    expect(layout.dataset['themeColor']).toBe(color);
    expect(layout.dataset['theme']).toBe('dark');
    expect(options[index].getAttribute('aria-pressed')).toBe('true');
    expect(localStorage.getItem('theme.color')).toBe(color);
  });

  fixture.destroy();
  const restored = TestBed.createComponent(Layout);
  restored.detectChanges();
  const restoredLayout: HTMLElement = restored.nativeElement;
  expect(restoredLayout.dataset['themeColor']).toBe('red');
  expect(restoredLayout.dataset['theme']).toBe('dark');
});
