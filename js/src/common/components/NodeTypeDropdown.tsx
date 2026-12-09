import app from 'flarum/common/app';
import Dropdown, { IDropdownAttrs } from 'flarum/common/components/Dropdown';
import Tooltip, { type TooltipAttrs } from 'flarum/common/components/Tooltip';
import extractText from 'flarum/common/utils/extractText';
import SafariModalHack from './SafariModalHack';
import type Mithril from 'mithril';
import type { Editor } from '@tiptap/core';

export interface INodeTypeOption {
  title: string;
  name: string;
  attrs?: Record<string, unknown>;
  tooltip: Mithril.Children;
}

export interface INodeTypeDropdownAttrs extends IDropdownAttrs {
  tooltip: string;
  editor: Editor;
  options: INodeTypeOption[];
  onclick?: () => void;
  buttonAttrs?: Record<string, string>;
}

export default class NodeTypeDropdown extends Dropdown<INodeTypeDropdownAttrs> {
  activeIndex!: number;

  static initAttrs(attrs: INodeTypeDropdownAttrs) {
    attrs.buttonClassName = 'Button Button--icon Button--link NodeTypeButton Button--menuDropdown';
    attrs.accessibleToggleLabel ||= attrs.tooltip;
    super.initAttrs(attrs);
  }

  oninit(vnode: Mithril.Vnode<INodeTypeDropdownAttrs, this>) {
    super.oninit(vnode);
    this.activeIndex = -1;
  }

  view(vnode: Mithril.Vnode<INodeTypeDropdownAttrs, this>) {
    const active = this.attrs.options.findIndex((option) => this.attrs.editor?.isActive(option.name, option.attrs));

    // Inside nodes with no option (code blocks), keep showing the last text type.
    if (active !== -1) this.activeIndex = active;

    return super.view(vnode);
  }

  oncreate(vnode: Mithril.VnodeDOM<INodeTypeDropdownAttrs, this>) {
    super.oncreate(vnode);

    this.$().on('click', (e) => {
      if (app.screen() === 'phone') {
        app.modal.show(SafariModalHack, {
          title: this.attrs.tooltip,
          vnodeContent: this.getNodeTypeButtons(),
        });
        e.stopPropagation();
      }
    });
  }

  protected getButtonTooltip(button: Mithril.Vnode<any, any>): TooltipAttrs | undefined {
    const tooltip = super.getButtonTooltip(button);

    // Core puts dropdown hints below the toggle; the toolbar's other buttons show theirs above.
    return tooltip && { ...tooltip, position: 'top' };
  }

  getVisibleLabel(_children: Mithril.ChildArray): string {
    return this.attrs.options[this.activeIndex]?.title ?? '';
  }

  getButtonContent(children: Mithril.ChildArray) {
    return <span className="NodeTypeButton-label">{this.getVisibleLabel(children)}</span>;
  }

  getNodeTypeButtons() {
    return this.attrs.options
      .filter((_, i) => i !== this.activeIndex)
      .map((option) => (
        <Tooltip text={extractText(option.tooltip)} key={option.title}>
          <button
            className="Button Button--icon Button--link NodeTypeButton"
            onclick={this.click.bind(this, option.name, option.attrs)}
            onkeydown={this.keydown.bind(this, option.name, option.attrs)}
          >
            {option.title}
          </button>
        </Tooltip>
      ));
  }

  getMenu(_items: Mithril.Vnode[]) {
    return <ul className={'Dropdown-menu dropdown-menu NodeTypeDropdownMenu'}>{this.getNodeTypeButtons()}</ul>;
  }

  keydown(name: string, attrs: Record<string, unknown> | undefined, e: KeyboardEvent) {
    if (e.key === ' ' || e.key === 'Enter') {
      this.click(name, attrs, e);
    }
  }

  click(name: string, attrs: Record<string, unknown> | undefined, e: Event) {
    app.modal.close();
    e.preventDefault();

    const editor = this.attrs.editor;
    if (!editor) return;

    if (name === 'paragraph') {
      editor.chain().focus().setParagraph().run();
    } else if (name === 'heading') {
      editor
        .chain()
        .focus()
        .setHeading(attrs as { level: 1 | 2 | 3 | 4 | 5 | 6 })
        .run();
    }
  }
}
