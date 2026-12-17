# EuroGear – Architecture

EuroGear is a marketplace for PC hardware. It exists to answer one thesis question:
**what changes when the same frontend is built as a classical single bundle vs. as micro-frontends?**

To keep the comparison fair, everything that is not architecture is shared, and the
architecture-specific code is as small and visible as possible.

---

## 1. The idea in one page

- Every UI piece is a **native Web Component** (`eg-*` custom element with a Shadow DOM). No framework.
- Every component has the same four files:

  | file             | what it is                                    | shared between variants? |
  | ---------------- | --------------------------------------------- | ------------------------ |
  | `x.css`          | styles of this component                      | yes                      |
  | `x.html`         | markup, a real HTML file with `data-*` hooks  | yes                      |
  | `x.classical.ts` | behaviour for the classical architecture      | no                       |
  | `x.mfe.ts`       | behaviour for the micro-frontend architecture | no                       |

  Visually the two variants are identical by construction (same css, same html). The only
  difference is the TypeScript, i.e. **how a component gets its data and talks to the rest of the app**.

- Each TypeScript flavour follows one rule:

  **Classical rule** – shared state lives in one place (`classical/store.ts`). Components import the
  store and the router directly, call their functions and subscribe to be notified.
  Everything is bundled into one `app.js`.

  **Micro-frontend rule** – a component owns its data (it fetches it itself) and imports
  _nothing_ from other domains, the shell or a store. The only way to talk to the outside is an
  event on `window` (names in `microfrontend/contract.ts`). Each domain is its own bundle
  ("remote") that the shell loads on demand.

- Components that never talk to anything outside their own domain (catalog, account) end up with
  practically identical code in both variants. That is a finding in itself: the architecture only
  matters at the _boundaries_ (cart state, navigation, cross-domain refresh).

---

## 2. Folder structure

```
eurogear/
├── docker-compose.yml        db + backend + both frontends
├── frontend.Dockerfile       one Dockerfile that builds either frontend (build arg VARIANT)
├── package.json              scripts + dev dependencies (esbuild, typescript, concurrently)
├── tsconfig.json             typechecks all frontend code (npm run typecheck)
├── ARCHITECTURE.md           this file
├── README.md                 how to run it
│
├── backend/                  Express + Sequelize + Postgres, own package.json and Dockerfile
├── components/               the 9 components, one folder each (4 files per folder)
├── shared/                   code used by BOTH variants: api client, types, helpers, base css
├── classical/                variant A: entry, router, store, build, server
├── microfrontend/            variant B: shell, remotes, event contract, build, server
└── scripts/                  build + static server code used by both variants
```

---

## 3. `backend/`

A deliberately plain REST API, identical for both frontends and not part of the comparison.

| file              | purpose                                                                                                                                                                                                                                                                                                                                  |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Dockerfile`      | node:22-alpine, installs deps, runs `tsx src/index.ts` (no compile step, fine for a thesis)                                                                                                                                                                                                                                              |
| `package.json`    | express 5, sequelize 6, pg                                                                                                                                                                                                                                                                                                               |
| `src/hardware.ts` | **The hardware entities.** Per hardware type, a list of spec fields (key, label, type, unit, options, optional). `brand` and `model` are implicit on every type. This is the single source of truth: the database tables are generated from it and the frontend builds its forms and spec tables from it via `GET /api/hardware/schema`. |
| `src/db.ts`       | Sequelize setup. Models: `User`, `Product`, `CartItem`, `Order`, plus one `hw_<type>` model per entry in `hardware.ts` (`hw_cpu`, `hw_gpu`, `hw_ram`, `hw_storage`, `hw_motherboard`, `hw_psu`, `hw_case`, `hw_cooler`). Also `seed()` with demo hardware and 17 listings.                                                               |
| `src/routes.ts`   | All endpoints (table below).                                                                                                                                                                                                                                                                                                             |
| `src/index.ts`    | Starts express, serves uploaded images, waits for Postgres, runs `sync()` and `seed()`.                                                                                                                                                                                                                                                  |

### Data model

- A **hardware model** is a row in a `hw_*` table: brand + model + the specs of that type
  - CPU: socket, cores, threads, base/boost clock, L3 cache, TDP
  - GPU: chip, VRAM, memory type, boost clock, power draw, card length
  - RAM: DDR type, capacity, modules, speed, CAS latency, form factor
  - Storage: SSD/HDD, interface, form factor, capacity, read/write speed. "M.2 SATA" = form factor M.2 2280 + interface SATA III; "NVMe" = M.2 2280 + NVMe PCIe x.0
  - Motherboard, PSU, case and cooler have their own specs, see `hardware.ts`
- A **product** is a _listing_ of one hardware model: `type` + `modelId` (points into the table of that type),
  price, description, optional image, **optional stock** (`null` = seller doesn't track stock, `0` = sold out) and the seller.
  There is no database foreign key to the hardware table because the target table depends on `type`;
  the API attaches the hardware row as `product.hardware` (`attach()` in `routes.ts`).
- Creating a listing = pick type → pick an existing model **or** describe a new one → price / stock / image.
  The API accepts `modelId` or `newModel` and creates the model on the fly.

### Endpoints (all under `/api`)

| endpoint                                                      | purpose                                                                               |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `GET /hardware/schema`                                        | field definitions per type (drives the forms)                                         |
| `GET /hardware/:type`                                         | known models of one type (for the "pick a model" step)                                |
| `GET/POST /products`, `GET/PUT/DELETE /products/:id`          | listings (`?type=cpu` filters)                                                        |
| `POST /uploads`                                               | body `{dataUrl}` (png/jpeg/webp), saves a file, returns `{url}` below `/api/uploads/` |
| `GET /seller/products`, `GET /seller/stats`                   | seller dashboard (stock stats ignore untracked listings)                              |
| `GET/POST /cart`, `DELETE /cart/:productId`, `POST /checkout` | cart; checkout creates an order and only reduces stock where it is tracked            |
| `GET/PUT /users/me`, `GET /orders`                            | account                                                                               |

The logged-in user is hard-coded (`ME = 1` in `routes.ts`). Authentication is out of scope.

---

## 4. `components/` – the nine components

Folder `foo-bar/` contains `foo-bar.css`, `foo-bar.html`, `foo-bar.classical.ts`, `foo-bar.mfe.ts`.
Importing a `.ts` file registers the custom element (importing `cart.mfe.ts` defines `<eg-cart>`).
Both variants define the **same tag names with the same attributes/properties**, so one test suite can run against either.

| component (tag)                            | shows                                          | input                  | where classical and mfe differ                                                                |
| ------------------------------------------ | ---------------------------------------------- | ---------------------- | --------------------------------------------------------------------------------------------- |
| `header` (`eg-header`)                     | logo, nav links, cart badge                    | –                      | active link: classical subscribes to the router, mfe listens to the `navigated` event         |
| `cart-badge` (`eg-cart-badge`)             | "Cart (n)"                                     | –                      | classical reads `store.cartCount`; mfe fetches the cart itself and refetches on `cartChanged` |
| `product-card` (`eg-product-card`)         | image, name, type, seller, price, add button   | property `product`     | "Add to cart": `store.addToCart` vs. API call + `cartChanged` event                           |
| `catalog` (`eg-catalog`)                   | card grid + type filter                        | –                      | no behaviour difference, only imports the matching card flavour                               |
| `product-detail` (`eg-product-detail`)     | image, description, **spec table**, add button | attribute `product-id` | same as card                                                                                  |
| `cart` (`eg-cart`)                         | lines, remove, total, checkout                 | –                      | state from store vs. own fetch; checkout navigates via `router.go` vs. `navigate` event       |
| `product-form` (`eg-product-form`)         | 3-step "new listing" wizard                    | –                      | only `save()`: `store.createProduct` vs. API call + `productsChanged` event                   |
| `seller-dashboard` (`eg-seller-dashboard`) | stats, own listings, delete, embeds the form   | –                      | reload trigger: store topic `products` vs. `productsChanged` event                            |
| `account` (`eg-account`)                   | profile form + order history                   | –                      | no behaviour difference                                                                       |

Details worth knowing:

- **HTML templates**: a component's `.html` is plain HTML. Dynamic spots are marked with `data-text="key"`,
  `data-src`, `data-href`, `data-show` (toggles `hidden`). Repeated rows are a `<template data-tpl="rows">`
  that is stamped into the element with `data-list="rows"`. `shared/kit.ts` (`fill`, `repeat`) is the whole template engine
  (about 30 lines). It works on real DOM nodes, so nothing needs escaping.
- **Product form** (`product-form.base.ts`): the wizard is big and identical in both variants, so it is written once in a base class.
  `product-form.classical.ts` / `.mfe.ts` only implement `save()`. For a fully symmetric pair, inline the base class into both files.
  Flow: choose type → build the spec inputs from the schema and load the known models → picking a known model fills the inputs and makes them
  read-only, picking "Not listed" makes them editable → price, optional stock, description, optional image (uploaded first, its URL goes into the listing).
- **Images**: no image → grey placeholder with the type name. Upload → `/api/uploads/<uuid>.png`.

---

## 5. `shared/` – identical in both variants

| file            | purpose                                                                                                                                                    |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `kit.ts`        | `EgElement` base class (shadow root, `mount(css, html)`, `listen()` that cleans up automatically), plus `fill()` and `repeat()`                            |
| `base.css`      | the shared look (buttons, tables, forms, cards), injected into every shadow root. Component css only adds tweaks                                           |
| `global.css`    | page-level css and the colour tokens (`--accent`, …). Copied next to `index.html` by the builds                                                            |
| `index.html`    | the one HTML page: `<eg-header>` and `<main id="outlet">`. Both variants serve this exact file                                                             |
| `routes.ts`     | route table (path → page tag → remote name), `match()`, and `clickedPath()` which turns a click on any in-app link (even inside a shadow root) into a path |
| `api.ts`        | fetch wrapper for every endpoint. Each micro-frontend bundle gets its own copy                                                                             |
| `types.ts`      | TypeScript interfaces for API data                                                                                                                         |
| `format.ts`     | `eur()`, type labels, `productTitle()`, stock text, spec rows for the detail page, values for the card                                                     |
| `form-tools.ts` | builds spec inputs from the schema, reads/writes them, file → data URL                                                                                     |
| `text.d.ts`     | tells TypeScript that `*.css` / `*.html` imports are strings                                                                                               |

---

## 6. `classical/` – variant A (port 3001)

| file         | purpose                                                                                                                                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `main.ts`    | imports all nine `*.classical.ts` files (→ one bundle), loads the cart, starts the router                                                                                                                                                    |
| `store.ts`   | **the shared state**: `cart`, `cartCount`, actions (`addToCart`, `removeFromCart`, `checkout`, `createProduct`, `deleteProduct`) and `subscribe(topic, fn)` with topics `cart` and `products`. Actions call the API, then notify subscribers |
| `router.ts`  | `render()` puts the page element of the current URL into `#outlet`; `go(path)`, `subscribe()`, `start()` (link clicks + back button)                                                                                                         |
| `build.mjs`  | copies `index.html` + `global.css`, bundles `main.ts` → `dist/app.js`                                                                                                                                                                        |
| `server.mjs` | serves `dist/`, falls back to `index.html` for client-side routes, proxies `/api` to the backend                                                                                                                                             |

Flow "add to cart": `product-card` → `store.addToCart(id)` → API → `store.loadCart()` → `store.notify('cart')` → badge and cart page re-render.
One module graph, so a component can import anything. Convenient, and also what makes it tightly coupled.

---

## 7. `microfrontend/` – variant B (port 3002)

| file               | purpose                                                                                                                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `contract.ts`      | **the only shared agreement**: event names (`cartChanged`, `productsChanged`, `navigate`, `navigated`) and `announce()` (= `window.dispatchEvent(new CustomEvent(...))`)                   |
| `shell/main.ts`    | imports only the header, eagerly loads the cart remote (the header's badge lives there), starts the router                                                                                 |
| `shell/remotes.ts` | **where each remote lives** (name → URL). Change a URL and the remote can be served from another server/CDN                                                                                |
| `shell/router.ts`  | like the classical router, but does `await import(remoteUrl)` before creating the page element; shows a message if a remote fails; listens for the `navigate` event; announces `navigated` |
| `remotes/*.ts`     | one tiny entry file per domain: `catalog` (catalog + card), `product-detail`, `cart` (cart + badge), `seller` (dashboard + form), `account`. Each becomes its own `dist/remotes/<name>.js` |
| `build.mjs`        | `node microfrontend/build.mjs` builds shell + all remotes; `node microfrontend/build.mjs cart` rebuilds **only** the cart remote (the independent-deployment demo)                         |
| `server.mjs`       | serves the shell at `/` and the remotes at `/remotes`, proxies `/api`                                                                                                                      |

Flow "add to cart": `product-card` → API call → `announce('eg:cart-changed')` → badge and cart page each fetch the cart again.
Nobody imports anybody. The price: duplicated code in every bundle (api client, base class) and more requests.

---

## 8. `scripts/`, Docker, running

- `scripts/common.mjs` – esbuild call used by both builds (css/html imported as text, ESM output, `--watch`).
- `scripts/serve.mjs` – the tiny static server (prefix → folder, SPA fallback, `/api` proxy, `BACKEND_URL` env).
- `docker compose up --build` starts `db` (Postgres), `backend` (:4000, uploads in a volume), `classical` (:3001), `microfrontend` (:3002).
  Both frontend containers use `frontend.Dockerfile`; the `VARIANT` build arg decides which one is built and started.
- Without Docker: run Postgres yourself, `npm --prefix backend install && npm run backend`, then `npm install && npm run dev`.
- After changing the data model run `docker compose down -v` (tables are created, never migrated).

---

## 9. Testing a component in isolation

Every `*.classical.ts` / `*.mfe.ts` file is a self-contained entry point:

```ts
import "../components/cart-badge/cart-badge.mfe"; // registers <eg-cart-badge>
globalThis.fetch = async () =>
  new Response(JSON.stringify({ items: [], totalCents: 0 }));
const el = document.createElement("eg-cart-badge");
document.body.append(el);
await settle(); // wait for the fetch + render
expect(el.shadowRoot!.querySelector("[data-text=count]")!.textContent).toBe(
  "0",
);
```

- **mfe**: only `fetch` has to be mocked, then events can be dispatched on `window`.
- **classical**: also needs the `store` (and the router for components that navigate) to be in a known state.
  How much setup each variant needs is part of the testability criterion.
- Everything is addressable through `data-text`, `data-action`, `data-list` hooks and the shadow root.

---

## 10. Known simplifications

- Hard-coded user, no auth; any product can be deleted by id (no ownership check).
- No error UI when the API fails (errors end up in the console).
- Seed specs are approximate demo values.
- Every micro-frontend bundle contains its own copy of `shared/` (intentional, it is a cost to measure).
- No unit or e2e tests yet, that is the thesis work.
