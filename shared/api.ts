import type {
  Cart,
  Field,
  Hardware,
  NewProduct,
  Order,
  Product,
  SellerStats,
  User,
} from "./types";

// thin fetch wrapper. /api is proxied to the backend by the frontend servers
async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch("/api" + path, {
    ...init,
    headers: { "content-type": "application/json" },
  });
  if (!res.ok)
    throw new Error(`${init.method ?? "GET"} ${path} failed (${res.status})`);
  return res.status === 204 ? (undefined as T) : res.json();
}
const send = (method: string, body?: unknown): RequestInit => ({
  method,
  body: body === undefined ? undefined : JSON.stringify(body),
});

let schema: Promise<Record<string, Field[]>> | undefined; // never changes at runtime, so fetch it once

export const api = {
  products: {
    list: () => call<Product[]>("/products"),
    get: (id: number) => call<Product>(`/products/${id}`),
    create: (body: NewProduct) =>
      call<Product>("/products", send("POST", body)),
    remove: (id: number) => call<void>(`/products/${id}`, send("DELETE")),
  },
  hardware: {
    schema: () =>
      (schema ??= call<Record<string, Field[]>>("/hardware/schema")),
    list: (type: string) => call<Hardware[]>(`/hardware/${type}`),
  },
  uploads: {
    create: (dataUrl: string) =>
      call<{ url: string }>("/uploads", send("POST", { dataUrl })),
  },
  seller: {
    products: () => call<Product[]>("/seller/products"),
    stats: () => call<SellerStats>("/seller/stats"),
  },
  cart: {
    get: () => call<Cart>("/cart"),
    add: (productId: number) =>
      call<void>("/cart", send("POST", { productId })),
    remove: (productId: number) =>
      call<void>(`/cart/${productId}`, send("DELETE")),
    checkout: () => call<Order>("/checkout", send("POST")),
  },
  user: {
    me: () => call<User>("/users/me"),
    update: (u: Partial<User>) => call<User>("/users/me", send("PUT", u)),
    orders: () => call<Order[]>("/orders"),
  },
};
