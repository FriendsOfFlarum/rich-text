import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import TiptapEditorDriver from '../src/common/tiptap/TiptapEditorDriver';

// ProseMirror detects iOS once, when it is imported.
vi.hoisted(() => Object.defineProperty(navigator, 'maxTouchPoints', { value: 5 }));

let driver: TiptapEditorDriver;
let target: HTMLDivElement;

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('app', { forum: { attribute: () => false }, session: { user: null } });
  vi.stubGlobal('m', { redraw: vi.fn() });
  target = document.createElement('div');
  document.body.append(target);
  driver = new TiptapEditorDriver(target, {
    value: 'text',
    classNames: [],
    disabled: false,
    placeholder: '',
    oninput: vi.fn(),
    inputListeners: [],
    onsubmit: vi.fn(),
  });
});

afterEach(() => {
  driver.destroy();
  target.remove();
  vi.useRealTimers();
});

function pressEnter() {
  driver.editor.view.dom.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, bubbles: true, cancelable: true }));
  vi.advanceTimersByTime(300);
}

it('adds a paragraph for Enter on iOS', () => {
  pressEnter();

  expect(driver.editor.state.doc.childCount).toBe(2);
});

it('does not add a paragraph for an Enter that the autocomplete has handled on iOS', () => {
  driver.editor.view.dom.addEventListener('keydown', (e) => e.preventDefault());

  pressEnter();

  expect(driver.editor.state.doc.childCount).toBe(1);
});
