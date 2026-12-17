// classical: every component is imported here, so esbuild packs everything into ONE app.js
import "../components/header/header.classical";
import "../components/cart-badge/cart-badge.classical";
import "../components/product-card/product-card.classical";
import "../components/catalog/catalog.classical";
import "../components/product-detail/product-detail.classical";
import "../components/cart/cart.classical";
import "../components/product-form/product-form.classical";
import "../components/seller-dashboard/seller-dashboard.classical";
import "../components/account/account.classical";
import { router } from "./router";
import { store } from "./store";

store.loadCart(); // fills the cart badge
router.start();
