// Where each remote lives. To deploy a remote somewhere else, change its url here
// (e.g. 'https://cart.eurogear.eu/cart.js') and nothing else.
export const remotes: Record<string, string> = {
  catalog: "/remotes/catalog.js",
  "product-detail": "/remotes/product-detail.js",
  cart: "/remotes/cart.js",
  seller: "/remotes/seller.js",
  account: "/remotes/account.js",
};
