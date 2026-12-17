import { EgElement, fill } from "../../shared/kit";
import { api } from "../../shared/api";
import { TYPE_LABELS } from "../../shared/format";
import type { Product } from "../../shared/types";
import "../product-card/product-card.mfe";
import css from "./catalog.css";
import html from "./catalog.html";

// micro-frontend: the card ships inside the catalog remote, same idea but its own bundle
// (the catalog never talks to other domains, so both variants are practically identical)
class EgCatalog extends EgElement {
  #products: Product[] = [];

  constructor() {
    super();
    this.mount(css, html);
    const filter = this.$<HTMLSelectElement>("[data-action=filter]");
    for (const [value, label] of Object.entries(TYPE_LABELS))
      filter.add(new Option(label, value));
    filter.addEventListener("change", () => this.#render());
  }
  async connectedCallback() {
    this.#products = await api.products.list();
    this.#render();
  }
  #render() {
    const type = this.$<HTMLSelectElement>("[data-action=filter]").value;
    const shown = this.#products.filter((p) => !type || p.type === type);
    const cards = shown.map((product) =>
      Object.assign(document.createElement("eg-product-card"), { product }),
    );
    this.$("[data-slot=grid]").replaceChildren(...cards);
    fill(this.root, { empty: shown.length === 0 });
  }
}
customElements.define("eg-catalog", EgCatalog);
