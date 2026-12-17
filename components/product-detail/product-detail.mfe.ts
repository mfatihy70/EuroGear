import { EgElement, fill, repeat } from "../../shared/kit";
import { api } from "../../shared/api";
import { eur, productTitle, specRows, stockText } from "../../shared/format";
import { announce, EVENTS } from "../../microfrontend/contract";
import type { Product } from "../../shared/types";
import css from "./product-detail.css";
import html from "./product-detail.html";

class EgProductDetail extends EgElement {
  #product?: Product;

  constructor() {
    super();
    this.mount(css, html);
    // only difference to the classical one: api call + event instead of the store
    this.$("[data-action=add]").addEventListener("click", async () => {
      await api.cart.add(this.#product!.id);
      announce(EVENTS.cartChanged);
    });
  }
  async connectedCallback() {
    const id = Number(this.getAttribute("product-id"));
    const [product, schema] = await Promise.all([
      api.products.get(id),
      api.hardware.schema(),
    ]);
    this.#product = product;
    fill(this.root, {
      title: productTitle(product),
      description: product.description,
      price: eur(product.priceCents),
      stockText: stockText(product),
      image: product.imageUrl,
    });
    repeat(
      this.root,
      "specs",
      specRows(schema[product.type], product.hardware),
      (row, spec) => fill(row, spec),
    );
    this.$<HTMLButtonElement>("[data-action=add]").disabled =
      product.stock === 0;
  }
}
customElements.define("eg-product-detail", EgProductDetail);
