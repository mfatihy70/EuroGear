import { EgElement, fill, repeat } from "../../shared/kit";
import { api } from "../../shared/api";
import { eur, productTitle } from "../../shared/format";
import { announce, EVENTS } from "../../microfrontend/contract";
import type { Cart } from "../../shared/types";
import css from "./cart.css";
import html from "./cart.html";

class EgCart extends EgElement {
  #cart: Cart = { items: [], totalCents: 0 };

  constructor() {
    super();
    this.mount(css, html);
    this.$("[data-action=checkout]").addEventListener("click", async () => {
      await api.cart.checkout();
      announce(EVENTS.cartChanged);
      announce(EVENTS.navigate, "/account"); // micro-frontend: ask the shell to navigate, we can't import the router
    });
  }
  connectedCallback() {
    // we own our data: load it ourselves and reload whenever anybody changes the cart
    this.listen(window, EVENTS.cartChanged, () => this.#load());
    this.#load();
  }
  async #load() {
    this.#cart = await api.cart.get();
    this.#render();
  }
  #render() {
    const { items, totalCents } = this.#cart;
    repeat(this.root, "rows", items, (row, item) => {
      fill(row, {
        name: productTitle(item.product),
        qty: item.quantity,
        line: eur(item.product.priceCents * item.quantity),
      });
      row
        .querySelector("[data-action=remove]")!
        .addEventListener("click", async () => {
          await api.cart.remove(item.productId);
          announce(EVENTS.cartChanged);
        });
    });
    fill(this.root, {
      total: eur(totalCents),
      empty: items.length === 0,
      filled: items.length > 0,
    });
  }
}
customElements.define("eg-cart", EgCart);
