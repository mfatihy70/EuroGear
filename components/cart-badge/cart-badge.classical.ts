import { EgElement, fill } from '../../shared/kit';
import { store } from '../../classical/store';
import css from './cart-badge.css';
import html from './cart-badge.html';

class EgCartBadge extends EgElement {
  constructor() {
    super();
    this.mount(css, html);
  }
  connectedCallback() {
    // the store already knows the cart, we only listen for changes
    this.cleanups.push(store.subscribe('cart', () => this.#show()));
    this.#show();
  }
  #show() {
    fill(this.root, { count: store.cartCount });
  }
}
customElements.define('eg-cart-badge', EgCartBadge);
