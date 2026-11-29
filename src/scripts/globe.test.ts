// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mountGlobe } from './globe';

const GROUPS = { languages: ['Python', 'Dart'], frameworks: ['React', 'Flutter'], tools: ['Docker', 'Git'] };

function fixture() {
  document.body.innerHTML = `
    <section>
      ${Object.keys(GROUPS).map((g) => `<button type="button" data-globe-filter="${g}" aria-pressed="false">${g}</button>`).join('')}
      <div data-globe><ul>
        ${Object.entries(GROUPS).flatMap(([g, names]) => names.map((n) => `<li data-globe-item data-group="${g}" tabindex="0" style="--brand:#123456"><svg></svg><span>${n}</span></li>`)).join('')}
      </ul></div>
    </section>`;
  const root = document.querySelector<HTMLElement>('[data-globe]')!;
  const btn = (g: string) => document.querySelector<HTMLButtonElement>(`[data-globe-filter="${g}"]`)!;
  const items = (g: string) => [...document.querySelectorAll<HTMLElement>(`[data-group="${g}"]`)];
  const active = () => [...document.querySelectorAll<HTMLElement>('[data-active="true"]')];
  return { root, btn, items, active };
}

let cleanup: () => void = () => {};
beforeEach(() => {
  // Reduced motion: no animation loop, so the tests exercise state only.
  window.matchMedia = ((q: string) => ({ matches: q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {} })) as never;
});
afterEach(() => cleanup());

describe('mountGlobe', () => {
  it('clicking a filter sets aria-pressed and activates only that group', () => {
    const f = fixture();
    cleanup = mountGlobe(f.root);
    f.btn('languages').click();
    expect(f.btn('languages').getAttribute('aria-pressed')).toBe('true');
    expect(f.active()).toEqual(f.items('languages'));
    expect(f.root.dataset.filter).toBe('languages');
  });

  it('clicking the same filter again clears it', () => {
    const f = fixture();
    cleanup = mountGlobe(f.root);
    f.btn('languages').click();
    f.btn('languages').click();
    expect(f.btn('languages').getAttribute('aria-pressed')).toBe('false');
    expect(f.active()).toHaveLength(0);
    expect(f.root.dataset.filter).toBeUndefined();
  });

  it('switching filters deactivates the previous group', () => {
    const f = fixture();
    cleanup = mountGlobe(f.root);
    f.btn('languages').click();
    f.btn('tools').click();
    expect(f.btn('languages').getAttribute('aria-pressed')).toBe('false');
    expect(f.btn('tools').getAttribute('aria-pressed')).toBe('true');
    expect(f.active()).toEqual(f.items('tools'));
  });

  it('focusing an item pops it, blurring clears it', () => {
    const f = fixture();
    cleanup = mountGlobe(f.root);
    const item = f.items('frameworks')[0];
    item.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    expect(f.active()).toEqual([item]);
    item.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    expect(f.active()).toHaveLength(0);
  });

  it('cleanup removes listeners', () => {
    const f = fixture();
    mountGlobe(f.root)();
    f.btn('languages').click();
    expect(f.btn('languages').getAttribute('aria-pressed')).toBe('false');
    expect(f.active()).toHaveLength(0);
  });
});
