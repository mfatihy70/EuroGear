import { EgElement, fill } from "../../shared/kit";
import { api } from "../../shared/api";
import { EVENTS } from "../../microfrontend/contract";
import css from "./cart-badge.css";
import html from "./cart-badge.html";

class EgCartBadge extends EgElement {
  constructor() {
    super();
    this.mount(css, html);
  }
  connectedCallback() {
    // no shared state: whenever someone says "cart changed" we just ask the backend again
    this.listen(window, EVENTS.cartChanged, () => this.#load());
    this.#load();
  }
  async #load() {
    const cart = await api.cart.get();
    fill(this.root, { count: cart.items.reduce((n, i) => n + i.quantity, 0) });
  }
}
customElements.define("eg-cart-badge", EgCartBadge);
