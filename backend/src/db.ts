import { Sequelize, DataTypes, type Model, type ModelStatic } from "sequelize";
import { hardware } from "./hardware";

export const sequelize = new Sequelize(
  process.env.DATABASE_URL ??
    "postgres://eurogear:eurogear@localhost:5432/eurogear",
  { logging: false },
);

export const User = sequelize.define("User", {
  name: { type: DataTypes.STRING, allowNull: false },
  email: { type: DataTypes.STRING, allowNull: false },
  country: { type: DataTypes.STRING, defaultValue: "AT" },
});

// ---- hardware entities: one table per kind, generated from hardware.ts ----
const sqlType = {
  int: DataTypes.INTEGER,
  float: DataTypes.FLOAT,
  text: DataTypes.STRING,
  select: DataTypes.STRING,
};
export const Hardware: Record<string, ModelStatic<Model>> = {};

for (const [kind, fields] of Object.entries(hardware)) {
  Hardware[kind] = sequelize.define(`hw_${kind}`, {
    brand: { type: DataTypes.STRING, allowNull: false },
    model: { type: DataTypes.STRING, allowNull: false },
    ...Object.fromEntries(
      fields.map((f) => [
        f.key,
        { type: sqlType[f.type], allowNull: !!f.optional },
      ]),
    ),
  });
}

// a product is a listing of one hardware model. no real foreign key since
// modelId points into a different table depending on `type`
export const Product = sequelize.define("Product", {
  type: { type: DataTypes.STRING, allowNull: false },
  modelId: { type: DataTypes.INTEGER, allowNull: false },
  description: { type: DataTypes.TEXT, defaultValue: "" },
  priceCents: { type: DataTypes.INTEGER, allowNull: false },
  stock: { type: DataTypes.INTEGER, allowNull: true }, // null = seller doesn't track stock
  imageUrl: { type: DataTypes.STRING, allowNull: true },
});

export const CartItem = sequelize.define("CartItem", {
  quantity: { type: DataTypes.INTEGER, defaultValue: 1 },
});

export const Order = sequelize.define("Order", {
  totalCents: { type: DataTypes.INTEGER, allowNull: false },
  status: { type: DataTypes.STRING, defaultValue: "paid" },
  items: { type: DataTypes.JSONB, defaultValue: [] }, // copy of what was bought, so later edits don't rewrite history
});

Product.belongsTo(User, { as: "seller", foreignKey: "sellerId" });
CartItem.belongsTo(User, { foreignKey: "userId" });
CartItem.belongsTo(Product, {
  as: "product",
  foreignKey: { name: "productId", allowNull: false },
  onDelete: "CASCADE",
});
Order.belongsTo(User, { foreignKey: "userId" });

// ---- demo data (specs are roughly right, double check before quoting them anywhere) ----
export async function seed() {
  if ((await User.count()) > 0) return;
  await User.bulkCreate([
    { name: "Alex Demo", email: "alex@example.eu", country: "AT" }, // id 1 = the logged in user
    { name: "GPU Palace", email: "sales@gpupalace.eu", country: "DE" },
  ]);

  const models: Record<string, object[]> = {
    cpu: [
      {
        brand: "AMD",
        model: "Ryzen 7 7800X3D",
        socket: "AM5",
        cores: 8,
        threads: 16,
        baseClock: 4.2,
        boostClock: 5.0,
        cacheMb: 96,
        tdp: 120,
      },
      {
        brand: "Intel",
        model: "Core i5-14600K",
        socket: "LGA1700",
        cores: 14,
        threads: 20,
        baseClock: 3.5,
        boostClock: 5.3,
        cacheMb: 24,
        tdp: 125,
      },
    ],
    gpu: [
      {
        brand: "ASUS",
        model: "TUF Gaming RTX 4070 Super",
        chip: "GeForce RTX 4070 Super",
        vramGb: 12,
        memoryType: "GDDR6X",
        boostClock: 2535,
        tdp: 220,
        lengthMm: 301,
      },
      {
        brand: "Sapphire",
        model: "Pulse RX 7800 XT",
        chip: "Radeon RX 7800 XT",
        vramGb: 16,
        memoryType: "GDDR6",
        boostClock: 2430,
        tdp: 263,
        lengthMm: 280,
      },
    ],
    ram: [
      {
        brand: "Corsair",
        model: "Vengeance DDR5-6000 CL30",
        ramType: "DDR5",
        capacityGb: 32,
        modules: 2,
        speed: 6000,
        casLatency: 30,
        formFactor: "DIMM",
      },
      {
        brand: "G.Skill",
        model: "Ripjaws V DDR4-3200 CL16",
        ramType: "DDR4",
        capacityGb: 16,
        modules: 2,
        speed: 3200,
        casLatency: 16,
        formFactor: "DIMM",
      },
    ],
    storage: [
      {
        brand: "Samsung",
        model: "990 Pro 2TB",
        kind: "SSD",
        connection: "NVMe PCIe 4.0",
        formFactor: "M.2 2280",
        capacityGb: 2000,
        readMbs: 7450,
        writeMbs: 6900,
      },
      {
        brand: "Samsung",
        model: "870 EVO 1TB",
        kind: "SSD",
        connection: "SATA III",
        formFactor: '2.5"',
        capacityGb: 1000,
        readMbs: 560,
        writeMbs: 530,
      },
      {
        brand: "Seagate",
        model: "Barracuda 4TB",
        kind: "HDD",
        connection: "SATA III",
        formFactor: '3.5"',
        capacityGb: 4000,
        readMbs: 190,
        writeMbs: 190,
      },
    ],
    motherboard: [
      {
        brand: "ASUS",
        model: "ROG Strix B650-A Gaming WiFi",
        socket: "AM5",
        chipset: "B650",
        formFactor: "ATX",
        ramType: "DDR5",
        ramSlots: 4,
        maxRamGb: 192,
        m2Slots: 3,
      },
      {
        brand: "MSI",
        model: "MAG B760M Mortar WiFi",
        socket: "LGA1700",
        chipset: "B760",
        formFactor: "Micro-ATX",
        ramType: "DDR5",
        ramSlots: 4,
        maxRamGb: 192,
        m2Slots: 2,
      },
    ],
    psu: [
      {
        brand: "Corsair",
        model: "RM850e",
        wattage: 850,
        efficiency: "80+ Gold",
        modular: "Fully modular",
        formFactor: "ATX",
      },
      {
        brand: "be quiet!",
        model: "Pure Power 12 M 750W",
        wattage: 750,
        efficiency: "80+ Gold",
        modular: "Fully modular",
        formFactor: "ATX",
      },
    ],
    case: [
      {
        brand: "Fractal Design",
        model: "North",
        size: "Mid tower",
        maxBoard: "ATX",
        maxGpuLength: 355,
        maxCoolerHeight: 170,
      },
      {
        brand: "NZXT",
        model: "H5 Flow",
        size: "Mid tower",
        maxBoard: "ATX",
        maxGpuLength: 365,
        maxCoolerHeight: 165,
      },
    ],
    cooler: [
      {
        brand: "Noctua",
        model: "NH-D15",
        kind: "Air",
        sockets: "AM4, AM5, LGA1200, LGA1700",
        radiatorMm: null,
        heightMm: 165,
      },
      {
        brand: "Arctic",
        model: "Liquid Freezer III 360",
        kind: "AIO liquid",
        sockets: "AM4, AM5, LGA1200, LGA1700",
        radiatorMm: 360,
        heightMm: null,
      },
    ],
  };
  for (const [kind, rows] of Object.entries(models))
    await Hardware[kind].bulkCreate(rows as any[]);

  // [type, model id (1 = first row above), price in EUR, stock (null = untracked), seller, description]
  const listings: [string, number, number, number | null, number, string][] = [
    [
      "cpu",
      1,
      389,
      20,
      2,
      "The gaming CPU to beat, thanks to the stacked cache.",
    ],
    ["cpu", 2, 319, 15, 2, "Plenty of cores for gaming plus streaming."],
    ["gpu", 1, 629, 12, 2, "Quiet and fast 1440p card."],
    ["gpu", 2, 499, 8, 2, "16 GB of VRAM for the price of a midrange card."],
    ["ram", 1, 119, 40, 1, "EXPO/XMP ready, sweet spot for Ryzen 7000."],
    ["ram", 2, 49, null, 1, "Cheap upgrade for older DDR4 systems."],
    ["storage", 1, 159, 25, 1, "Fast PCIe 4.0 drive for games and projects."],
    ["storage", 2, 89, 30, 1, "Reliable SATA SSD."],
    ["storage", 3, 89, null, 2, "Bulk storage for your game library."],
    ["motherboard", 1, 259, 6, 2, "AM5 board with three M.2 slots."],
    ["motherboard", 2, 179, 9, 2, "Compact LGA1700 board with DDR5."],
    ["psu", 1, 129, 14, 1, "Fully modular, ATX 3.0 ready."],
    ["psu", 2, 109, 10, 1, "Silent and efficient."],
    ["case", 1, 139, 7, 1, "Wood front panel, good airflow."],
    ["case", 2, 99, 11, 1, "Budget airflow case."],
    ["cooler", 1, 109, 16, 1, "Still one of the best air coolers."],
    ["cooler", 2, 99, 12, 1, "360 mm AIO with a built-in VRM fan."],
  ];
  await Product.bulkCreate(
    listings.map(([type, modelId, eur, stock, sellerId, description]) => ({
      type,
      modelId,
      priceCents: eur * 100,
      stock,
      sellerId,
      description,
    })),
  );
}
