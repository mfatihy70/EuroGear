import { api } from "../shared/api";
import type { Cart, NewProduct } from "../shared/types";

// the classical way to share state: one object everybody imports.
// components read from it, call its actions and subscribe to be told when something changed
type Topic = "cart" | "products";
const listeners: Record<Topic, Set<() => void>> = {
  cart: new Set(),
  products: new Set(),
};

export const store = {
  cart: { items: [], totalCents: 0 } as Cart,

  get cartCount() {
    return this.cart.items.reduce((n, i) => n + i.quantity, 0);
  },

  subscribe(topic: Topic, fn: () => void) {
    listeners[topic].add(fn);
    return () => {
      listeners[topic].delete(fn);
    }; // call this to unsubscribe
  },
  notify(topic: Topic) {
    listeners[topic].forEach((fn) => fn());
  },

  async loadCart() {
    this.cart = await api.cart.get();
    this.notify("cart");
  },
  async addToCart(productId: number) {
    await api.cart.add(productId);
    await this.loadCart();
  },
  async removeFromCart(productId: number) {
    await api.cart.remove(productId);
    await this.loadCart();
  },
  async checkout() {
    await api.cart.checkout();
    await this.loadCart();
    this.notify("products"); // stock changed
  },
  async createProduct(body: NewProduct) {
    await api.products.create(body);
    this.notify("products");
  },
  async deleteProduct(id: number) {
    await api.products.remove(id);
    this.notify("products");
  },
};
