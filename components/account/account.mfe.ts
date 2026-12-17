import { EgElement, fill, repeat } from "../../shared/kit";
import { api } from "../../shared/api";
import { eur } from "../../shared/format";
import { writeInputs } from "../../shared/form-tools";
import css from "./account.css";
import html from "./account.html";

// no cross-domain communication in here, so classical and micro-frontend end up the same
class EgAccount extends EgElement {
  constructor() {
    super();
    this.mount(css, html);
    this.$("form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const data = new FormData(e.target as HTMLFormElement);
      await api.user.update({
        name: String(data.get("name")),
        email: String(data.get("email")),
        country: String(data.get("country")),
      });
      fill(this.root, { saved: true });
    });
  }
  async connectedCallback() {
    const [me, orders] = await Promise.all([api.user.me(), api.user.orders()]);
    writeInputs(this.$("form"), me);
    repeat(this.root, "orders", orders, (row, o) =>
      fill(row, {
        id: o.id,
        date: new Date(o.createdAt).toLocaleDateString("de-AT"),
        items: o.items.map((i) => `${i.quantity}× ${i.title}`).join(", "),
        total: eur(o.totalCents),
      }),
    );
    fill(this.root, {
      hasOrders: orders.length > 0,
      noOrders: orders.length === 0,
    });
  }
}
customElements.define("eg-account", EgAccount);
