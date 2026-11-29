// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { mountFolderFaq } from './folder-faq';

const QA = [
  { q: 'How much?', a: 'We quote after a call.' },
  { q: 'How fast?', a: '48–72 hours.' },
];

function fixture(reduced = false) {
  window.matchMedia = ((q: string) => ({ matches: reduced && q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {} })) as never;
  document.body.innerHTML = `
    <section data-faq>
      <div data-faq-list>list</div>
      <div data-faq-stage hidden>
        <div class="folder-float">
          <div class="folder-float__items">
            ${QA.map((x, i) => `<button type="button" class="folder-float__item" tabindex="-1" aria-pressed="false" data-q="${x.q}" data-a="${x.a}" style="--i:${i}">${x.q}</button>`).join('')}
          </div>
          <button type="button" class="folder-float__trigger" aria-expanded="false"></button>
        </div>
        <div data-faq-answer><p data-q></p><p data-a></p></div>
      </div>
    </section>`;
  const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector(s) as unknown as T;
  return { section: $('[data-faq]'), $, pills: [...document.querySelectorAll<HTMLButtonElement>('.folder-float__item')] };
}

let cleanup = () => {};
afterEach(() => cleanup());

describe('mountFolderFaq', () => {
  it('swaps the plain list for the folder', () => {
    const f = fixture();
    cleanup = mountFolderFaq(f.section);
    expect(f.$('[data-faq-list]').hidden).toBe(true);
    expect(f.$('[data-faq-stage]').hidden).toBe(false);
  });

  it('keeps the plain list for reduced motion', () => {
    const f = fixture(true);
    cleanup = mountFolderFaq(f.section);
    expect(f.$('[data-faq-list]').hidden).toBe(false);
    expect(f.$('[data-faq-stage]').hidden).toBe(true);
  });

  it('the folder button opens and closes it', () => {
    const f = fixture();
    cleanup = mountFolderFaq(f.section);
    const trigger = f.$<HTMLButtonElement>('.folder-float__trigger');
    trigger.click();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(f.pills[0].tabIndex).toBe(0);
    trigger.click();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(f.pills[0].tabIndex).toBe(-1);
  });

  it('choosing a question shows its answer and marks it pressed', () => {
    const f = fixture();
    cleanup = mountFolderFaq(f.section);
    f.$<HTMLButtonElement>('.folder-float__trigger').click();
    f.pills[1].click();
    expect(f.$('[data-faq-answer] [data-q]').textContent).toBe('How fast?');
    expect(f.$('[data-faq-answer] [data-a]').textContent).toBe('48–72 hours.');
    expect(f.pills[1].getAttribute('aria-pressed')).toBe('true');
    expect(f.pills[0].getAttribute('aria-pressed')).toBe('false');
  });

  it('Escape closes the folder', () => {
    const f = fixture();
    cleanup = mountFolderFaq(f.section);
    const trigger = f.$<HTMLButtonElement>('.folder-float__trigger');
    trigger.click();
    f.pills[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });
});
