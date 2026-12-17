import { ProductFormBase } from "./product-form.base";
import { api } from "../../shared/api";
import { announce, EVENTS } from "../../microfrontend/contract";
import type { NewProduct } from "../../shared/types";

class EgProductForm extends ProductFormBase {
  // micro-frontend: call the api and announce the change, whoever is interested will reload
  protected async save(body: NewProduct) {
    await api.products.create(body);
    announce(EVENTS.productsChanged);
  }
}
customElements.define("eg-product-form", EgProductForm);
