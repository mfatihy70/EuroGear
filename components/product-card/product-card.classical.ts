import { EgElement, fill } from "../../shared/kit";
import { cardValues } from "../../shared/format";
import { store } from "../../classical/store";
import type { Product } from "../../shared/types";
import css from "./product-card.css";
import html from "./product-card.html";

class EgProductCard extends EgElement {
  #product?: Product;

  constructor() {
    super();
    this.mount(css, html);
    // classical: the button talks to the store directly
    this.$("[data-action=add]").addEventListener("click", () =>
      store.addToCart(this.#product!.id),
    );
  }
  // the parent hands the product in as a property: card.product = {...}
  set product(p: Product) {
    this.#product = p;
    fill(this.root, cardValues(p));
    this.$<HTMLButtonElement>("[data-action=add]").disabled = p.stock === 0; // null = untracked, still buyable
  }
}
customElements.define("eg-product-card", EgProductCard);
