import { EgElement, fill, repeat } from "../../shared/kit";
import { eur, productTitle } from "../../shared/format";
import { store } from "../../classical/store";
import { router } from "../../classical/router";
import css from "./cart.css";
import html from "./cart.html";

class EgCart extends EgElement {
  constructor() {
    super();
    this.mount(css, html);
    this.$("[data-action=checkout]").addEventListener("click", async () => {
      await store.checkout();
      router.go("/account"); // classical: call the router directly
    });
  }
  connectedCallback() {
    this.cleanups.push(store.subscribe("cart", () => this.#render()));
    this.#render();
  }
  #render() {
    const { items, totalCents } = store.cart;
    repeat(this.root, "rows", items, (row, item) => {
      fill(row, {
        name: productTitle(item.product),
        qty: item.quantity,
        line: eur(item.product.priceCents * item.quantity),
      });
      row
        .querySelector("[data-action=remove]")!
        .addEventListener("click", () => store.removeFromCart(item.productId));
    });
    fill(this.root, {
      total: eur(totalCents),
      empty: items.length === 0,
      filled: items.length > 0,
    });
  }
}
customElements.define("eg-cart", EgCart);
