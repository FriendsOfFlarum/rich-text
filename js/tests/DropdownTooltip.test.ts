import m from 'mithril';
import type Mithril from 'mithril';
import $ from 'jquery';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import patchMithril from 'flarum/common/utils/patchMithril';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import NodeTypeDropdown from '../src/common/components/NodeTypeDropdown';
import InsertLinkDropdown from '../src/common/components/InsertLinkDropdown';
import InsertImageDropdown from '../src/common/components/InsertImageDropdown';
import HiddenItemsDropdown from '../src/common/components/HiddenItemsDropdown';

vi.mock('flarum/common/app', () => ({
  default: { screen: () => 'desktop', translator: { trans: (key: string) => key }, forum: { attribute: () => null } },
}));
vi.mock('flarum/common/components/Tooltip', () => ({
  default: {
    view: ({ attrs, children }: { attrs: Record<string, unknown>; children: Mithril.Children }) =>
      m(
        'div.TooltipStub',
        { 'data-text': attrs.text, 'data-position': attrs.position ?? 'top', 'data-visible': String(attrs.tooltipVisible) } as Mithril.Attributes,
        children
      ),
  },
}));

describe('toolbar dropdown tooltips', () => {
  let editor: Editor;
  let root: HTMLDivElement;

  beforeEach(() => {
    vi.stubGlobal('m', m);
    Object.assign(m, { Fragment: '[' });
    vi.stubGlobal('$', $);
    vi.stubGlobal(
      'requestAnimationFrame',
      vi.fn(() => 0)
    );
    patchMithril(globalThis);
    editor = new Editor({ extensions: [StarterKit] });
    root = document.createElement('div');
    document.body.append(root);
  });

  afterEach(() => {
    m.mount(root, null);
    root.remove();
    editor.destroy();
  });

  const textType = () =>
    m(NodeTypeDropdown, {
      tooltip: 'Text type',
      editor,
      options: [
        { title: 'H1', name: 'heading', attrs: { level: 1 }, tooltip: 'Heading 1' },
        { title: 'P', name: 'paragraph', tooltip: 'Paragraph' },
      ],
    } as any);

  const cases: [string, () => Mithril.Vnode<any, any>][] = [
    ['text type', textType],
    ['link', () => m(InsertLinkDropdown, { tooltip: 'Link', icon: 'fas fa-link', editor, label: '', helperText: '' } as any)],
    ['image', () => m(InsertImageDropdown, { tooltip: 'Image', icon: 'fas fa-image', editor, label: '', helperText: '' } as any)],
    [
      'additional controls',
      () => m(HiddenItemsDropdown, { tooltip: 'More', icon: 'fas fa-plus', state: editor, buttons: [], label: '', helperText: '' } as any),
    ],
  ];

  it.each(cases)('%s toggle has one tooltip, on the button, above the toolbar', (_name, view) => {
    m.mount(root, { view });

    const toggle = root.querySelector('.Dropdown-toggle')!;
    const tooltips = Array.from(root.querySelectorAll('.TooltipStub')).filter((el) => el.contains(toggle) || toggle.contains(el));

    expect(tooltips).toHaveLength(1);
    expect(tooltips[0].contains(toggle)).toBe(true);
    expect(tooltips[0].getAttribute('data-position')).toBe('top');
  });

  it.each(cases)('%s toggle tooltip is suppressed while the menu is open', (_name, view) => {
    m.mount(root, { view });

    $(root).find('.Dropdown').trigger('shown.bs.dropdown');
    m.redraw.sync();
    const tooltip = root.querySelector('.TooltipStub:has(> .Dropdown-toggle)')!;
    expect(tooltip.getAttribute('data-visible')).toBe('false');

    $(root).find('.Dropdown').trigger('hidden.bs.dropdown');
    m.redraw.sync();
    expect(root.querySelector('.TooltipStub:has(> .Dropdown-toggle)')!.getAttribute('data-visible')).toBe('undefined');
  });

  it.each(cases)('%s dropdown gets core default attrs', (_name, view) => {
    m.mount(root, { view });

    expect(root.querySelector('.Dropdown')!.className.split(' ')).not.toContain('undefined');
  });

  it.each(cases.slice(1))('%s toggle is named by its tooltip', (_name, view) => {
    m.mount(root, { view });

    const toggle = root.querySelector('.Dropdown-toggle')!;
    expect(toggle.getAttribute('aria-label')).toBe(root.querySelector('.TooltipStub')!.getAttribute('data-text'));
  });

  it('text type toggle shows the active node type and names itself with it', () => {
    m.mount(root, { view: textType });
    const toggle = () => root.querySelector('.Dropdown-toggle')!;
    const menu = () => Array.from(root.querySelectorAll('.NodeTypeDropdownMenu button')).map((b) => b.textContent);

    expect(toggle().textContent).toBe('P');
    expect(toggle().getAttribute('aria-label')).toBe('P, Text type');
    expect(menu()).toEqual(['H1']);

    editor.commands.setContent('<h1>Title</h1>');
    m.redraw.sync();

    expect(toggle().textContent).toBe('H1');
    expect(toggle().getAttribute('aria-label')).toBe('H1, Text type');
    expect(menu()).toEqual(['P']);
  });
});
