import { EgElement, fill, repeat } from "../../shared/kit";
import { api } from "../../shared/api";
import { eur, productTitle, TYPE_LABELS } from "../../shared/format";
import { store } from "../../classical/store";
import "../product-form/product-form.classical";
import css from "./seller-dashboard.css";
import html from "./seller-dashboard.html";

class EgSellerDashboard extends EgElement {
  constructor() {
    super();
    this.mount(css, html);
  }
  connectedCallback() {
    // the form calls store.createProduct(), the store notifies, we reload
    this.cleanups.push(store.subscribe("products", () => this.#load()));
    this.#load();
  }
  async #load() {
    const [stats, products] = await Promise.all([
      api.seller.stats(),
      api.seller.products(),
    ]);
    fill(this.root, {
      listings: stats.productCount,
      units: stats.unitsInStock,
      value: eur(stats.inventoryValueCents),
    });
    repeat(this.root, "rows", products, (row, p) => {
      fill(row, {
        name: productTitle(p),
        type: TYPE_LABELS[p.type],
        price: eur(p.priceCents),
        stock: p.stock ?? "–",
      });
      row
        .querySelector("[data-action=delete]")!
        .addEventListener("click", () => store.deleteProduct(p.id));
    });
  }
}
customElements.define("eg-seller-dashboard", EgSellerDashboard);
