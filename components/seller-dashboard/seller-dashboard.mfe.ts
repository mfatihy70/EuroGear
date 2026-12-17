import { EgElement, fill, repeat } from "../../shared/kit";
import { api } from "../../shared/api";
import { eur, productTitle, TYPE_LABELS } from "../../shared/format";
import { announce, EVENTS } from "../../microfrontend/contract";
import "../product-form/product-form.mfe";
import css from "./seller-dashboard.css";
import html from "./seller-dashboard.html";

class EgSellerDashboard extends EgElement {
  constructor() {
    super();
    this.mount(css, html);
  }
  connectedCallback() {
    // the form announces "products changed" on window, we reload
    this.listen(window, EVENTS.productsChanged, () => this.#load());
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
        .addEventListener("click", async () => {
          await api.products.remove(p.id);
          announce(EVENTS.productsChanged);
        });
    });
  }
}
customElements.define("eg-seller-dashboard", EgSellerDashboard);
