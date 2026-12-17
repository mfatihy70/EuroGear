import { ProductFormBase } from './product-form.base';
import { store } from '../../classical/store';
import type { NewProduct } from '../../shared/types';

class EgProductForm extends ProductFormBase {
  // classical: give it to the store, the store notifies the dashboard
  protected save(body: NewProduct) {
    return store.createProduct(body);
  }
}
customElements.define('eg-product-form', EgProductForm);
