export interface Field {
  key: string;
  label: string;
  type: "int" | "float" | "text" | "select";
  unit?: string;
  options?: string[];
  optional?: boolean;
}
// brand + model are always there, the rest depends on the hardware type (see backend/src/hardware.ts)
export interface Hardware {
  id: number;
  brand: string;
  model: string;
  [spec: string]: string | number | null;
}
export interface Product {
  id: number;
  type: string;
  modelId: number;
  description: string;
  priceCents: number;
  stock: number | null;
  imageUrl: string | null;
  hardware: Hardware;
  seller?: { id: number; name: string };
}
export interface NewProduct {
  type: string;
  modelId?: number;
  newModel?: Record<string, unknown>;
  description: string;
  priceCents: number;
  stock: number | null;
  imageUrl: string | null;
}
export interface CartLine {
  productId: number;
  quantity: number;
  product: Product;
}
export interface Cart {
  items: CartLine[];
  totalCents: number;
}
export interface Order {
  id: number;
  totalCents: number;
  status: string;
  createdAt: string;
  items: { title: string; quantity: number }[];
}
export interface User {
  id: number;
  name: string;
  email: string;
  country: string;
}
export interface SellerStats {
  productCount: number;
  unitsInStock: number;
  inventoryValueCents: number;
}
