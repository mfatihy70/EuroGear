import { Router } from "express";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { Op } from "sequelize";
import { sequelize, User, Product, CartItem, Order, Hardware } from "./db";
import { hardware } from "./hardware";

const ME = 1; // fake login, everybody is user 1 for now
export const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR ?? "uploads");
const withSeller = [{ model: User, as: "seller", attributes: ["id", "name"] }];

// a product only stores (type, modelId). this looks the hardware row up and attaches it as `hardware`
async function attach(list: any[]) {
  const rows = list.map((p) => (p.toJSON ? p.toJSON() : p));
  for (const type of Object.keys(hardware)) {
    const mine = rows.filter((r) => r.type === type);
    if (!mine.length) continue;
    const found = await Hardware[type].findAll({
      where: { id: mine.map((r) => r.modelId) },
    });
    for (const r of mine)
      r.hardware = found.find((f) => f.get("id") === r.modelId)?.toJSON();
  }
  return rows;
}

export const api = Router();

// ---- hardware catalogue ----
api.get("/hardware/schema", (_req, res) => void res.json(hardware));
api.get("/hardware/:type", async (req, res) => {
  const model = Hardware[req.params.type];
  if (!model)
    return void res.status(404).json({ error: "unknown hardware type" });
  res.json(
    await model.findAll({
      order: [
        ["brand", "ASC"],
        ["model", "ASC"],
      ],
    }),
  );
});

// ---- products ----
api.get("/products", async (req, res) => {
  const where = req.query.type ? { type: String(req.query.type) } : {};
  res.json(
    await attach(
      await Product.findAll({
        where,
        include: withSeller,
        order: [["id", "ASC"]],
      }),
    ),
  );
});
api.get("/products/:id", async (req, res) => {
  const p = await Product.findByPk(req.params.id, { include: withSeller });
  if (!p) return void res.status(404).json({ error: "not found" });
  res.json((await attach([p]))[0]);
});
api.post("/products", async (req, res) => {
  const { type, modelId, newModel, description, priceCents, stock, imageUrl } =
    req.body;
  if (!Hardware[type])
    return void res.status(400).json({ error: "unknown hardware type" });
  if (!modelId && !newModel)
    return void res
      .status(400)
      .json({ error: "pick a model or send newModel" });
  // either an existing model, or the seller describes a new one and we create it right here
  const model = modelId
    ? await Hardware[type].findByPk(modelId)
    : await Hardware[type].create(newModel);
  if (!model) return void res.status(400).json({ error: "model not found" });
  const p = await Product.create({
    type,
    modelId: model.get("id"),
    description,
    priceCents,
    stock: stock ?? null,
    imageUrl: imageUrl ?? null,
    sellerId: ME,
  });
  res.status(201).json((await attach([p]))[0]);
});
api.put("/products/:id", async (req, res) => {
  const p = await Product.findByPk(req.params.id);
  if (!p) return void res.status(404).json({ error: "not found" });
  const { description, priceCents, stock, imageUrl } = req.body;
  res.json(await p.update({ description, priceCents, stock, imageUrl }));
});
api.delete("/products/:id", async (req, res) => {
  await Product.destroy({ where: { id: req.params.id } });
  res.status(204).end();
});

// ---- image upload: the browser sends a data url, we save it as a file and hand back the url ----
api.post("/uploads", async (req, res) => {
  const m = /^data:image\/(png|jpeg|webp);base64,(.+)$/.exec(
    req.body.dataUrl ?? "",
  );
  if (!m) return void res.status(400).json({ error: "png, jpeg or webp only" });
  const name = `${randomUUID()}.${m[1] === "jpeg" ? "jpg" : m[1]}`;
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, name), Buffer.from(m[2], "base64"));
  res.status(201).json({ url: `/api/uploads/${name}` });
});

// ---- seller dashboard ----
api.get("/seller/products", async (_req, res) => {
  res.json(
    await attach(
      await Product.findAll({
        where: { sellerId: ME },
        order: [["id", "ASC"]],
      }),
    ),
  );
});
api.get("/seller/stats", async (_req, res) => {
  const ps: any[] = (await Product.findAll({ where: { sellerId: ME } })).map(
    (p) => p.toJSON(),
  );
  const tracked = ps.filter((p) => p.stock !== null); // untracked listings have no stock to count
  res.json({
    productCount: ps.length,
    unitsInStock: tracked.reduce((n, p) => n + p.stock, 0),
    inventoryValueCents: tracked.reduce(
      (n, p) => n + p.stock * p.priceCents,
      0,
    ),
  });
});

// ---- cart + checkout ----
async function loadCart() {
  const items = (
    await CartItem.findAll({
      where: { userId: ME },
      include: [{ model: Product, as: "product" }],
      order: [["id", "ASC"]],
    })
  ).map((i) => i.toJSON() as any);
  const products = await attach(items.map((i) => i.product)); // so the cart can show brand + model
  items.forEach((item, n) => (item.product = products[n]));
  return items;
}
api.get("/cart", async (_req, res) => {
  const items = await loadCart();
  res.json({
    items,
    totalCents: items.reduce(
      (sum, i) => sum + i.product.priceCents * i.quantity,
      0,
    ),
  });
});
api.post("/cart", async (req, res) => {
  const { productId, quantity = 1 } = req.body;
  const [item, created] = await CartItem.findOrCreate({
    where: { userId: ME, productId },
    defaults: { quantity },
  });
  if (!created) await item.increment("quantity", { by: quantity });
  res.status(204).end();
});
api.delete("/cart/:productId", async (req, res) => {
  await CartItem.destroy({
    where: { userId: ME, productId: req.params.productId },
  });
  res.status(204).end();
});
api.post("/checkout", async (_req, res) => {
  const items = await loadCart();
  if (!items.length)
    return void res.status(400).json({ error: "cart is empty" });
  const totalCents = items.reduce(
    (sum, i) => sum + i.product.priceCents * i.quantity,
    0,
  );
  const order = await sequelize.transaction(async (transaction) => {
    const o = await Order.create(
      {
        userId: ME,
        totalCents,
        items: items.map((i) => ({
          productId: i.productId,
          title: `${i.product.hardware.brand} ${i.product.hardware.model}`,
          quantity: i.quantity,
          priceCents: i.product.priceCents,
        })),
      },
      { transaction },
    );
    for (const i of items) {
      // only touch stock if the seller actually tracks it
      if (i.product.stock !== null)
        await Product.decrement("stock", {
          by: i.quantity,
          where: { id: i.productId, stock: { [Op.gte]: i.quantity } },
          transaction,
        });
    }
    await CartItem.destroy({ where: { userId: ME }, transaction });
    return o;
  });
  res.status(201).json(order);
});

// ---- account ----
api.get("/users/me", async (_req, res) => res.json(await User.findByPk(ME)));
api.put("/users/me", async (req, res) => {
  const { name, email, country } = req.body;
  res.json(await (await User.findByPk(ME))!.update({ name, email, country }));
});
api.get("/orders", async (_req, res) =>
  res.json(
    await Order.findAll({ where: { userId: ME }, order: [["id", "DESC"]] }),
  ),
);
