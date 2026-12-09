import app from 'flarum/common/app';
import Dropdown, { IDropdownAttrs } from 'flarum/common/components/Dropdown';
import Icon from 'flarum/common/components/Icon';
import type { TooltipAttrs } from 'flarum/common/components/Tooltip';
import SafariModalHack from './SafariModalHack';
import type Mithril from 'mithril';
import type { Editor } from '@tiptap/core';

export interface IHiddenItemsDropdownAttrs extends IDropdownAttrs {
  tooltip: string;
  icon: string;
  state?: Editor;
  buttons: Mithril.Children[];
  onclick?: () => void;
  buttonAttrs?: Record<string, string>;
}

export default class HiddenItemsDropdown extends Dropdown<IHiddenItemsDropdownAttrs> {
  static initAttrs(attrs: IHiddenItemsDropdownAttrs) {
    attrs.buttonClassName = 'Button Button--icon Button--link Button--menuDropdown';
    attrs.accessibleToggleLabel ||= attrs.tooltip;
    super.initAttrs(attrs);
  }

  oninit(vnode: Mithril.Vnode<IHiddenItemsDropdownAttrs, this>) {
    super.oninit(vnode);
  }

  oncreate(vnode: Mithril.VnodeDOM<IHiddenItemsDropdownAttrs, this>) {
    super.oncreate(vnode);

    this.$().on('click', (e) => {
      if (app.screen() === 'phone') {
        // Mobile Safari doesn't support fixed items
        // So, we wrap them in a modal.
        app.modal.show(SafariModalHack, {
          title: this.attrs.tooltip,
          vnodeContent: this.attrs.buttons.map((button) => {
            return button;
          }),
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

  getButtonContent(_children: Mithril.ChildArray) {
    return (
      <span>
        <Icon name={this.attrs.icon} className="Button-icon" />
      </span>
    );
  }

  getMenu(_items: Mithril.Vnode[]) {
    return <ul className={'Dropdown-menu dropdown-menu HiddenItemsDropdownMenu'}>{this.attrs.buttons}</ul>;
  }
}
