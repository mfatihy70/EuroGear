import { EgElement, fill } from '../../shared/kit';
import { cardValues } from '../../shared/format';
import { api } from '../../shared/api';
import { announce, EVENTS } from '../../microfrontend/contract';
import type { Product } from '../../shared/types';
import css from './product-card.css';
import html from './product-card.html';

class EgProductCard extends EgElement {
  #product?: Product;

  constructor() {
    super();
    this.mount(css, html);
    // micro-frontend: do the api call ourselves, then tell everybody else via event
    this.$('[data-action=add]').addEventListener('click', async () => {
      await api.cart.add(this.#product!.id);
      announce(EVENTS.cartChanged);
    });
  }
  set product(p: Product) {
    this.#product = p;
    fill(this.root, cardValues(p));
    this.$<HTMLButtonElement>('[data-action=add]').disabled = p.stock === 0;
  }
}
customElements.define('eg-product-card', EgProductCard);
