// Every kind of hardware gets its own table (cpu, gpu, ram, ...).
// brand + model exist on all of them, the lists below are the specs that are
// specific to that kind. db.ts builds the tables from this, and the frontend
// builds its forms and spec tables from it too (GET /api/hardware/schema).
// So a new spec = one line here, nothing else.

export interface Field {
  key: string;
  label: string;
  type: "int" | "float" | "text" | "select";
  unit?: string;
  options?: string[]; // only for selects
  optional?: boolean; // can be left empty
}

// little helpers so the lists below stay readable
const int = (
  key: string,
  label: string,
  unit?: string,
  optional = false,
): Field => ({ key, label, type: "int", unit, optional });
const dec = (key: string, label: string, unit?: string): Field => ({
  key,
  label,
  type: "float",
  unit,
});
const text = (key: string, label: string): Field => ({
  key,
  label,
  type: "text",
});
const pick = (key: string, label: string, options: string[]): Field => ({
  key,
  label,
  type: "select",
  options,
});

export const hardware: Record<string, Field[]> = {
  cpu: [
    text("socket", "Socket"),
    int("cores", "Cores"),
    int("threads", "Threads"),
    dec("baseClock", "Base clock", "GHz"),
    dec("boostClock", "Boost clock", "GHz"),
    int("cacheMb", "L3 cache", "MB"),
    int("tdp", "TDP", "W"),
  ],
  gpu: [
    text("chip", "GPU chip"),
    int("vramGb", "VRAM", "GB"),
    pick("memoryType", "Memory type", ["GDDR6", "GDDR6X", "GDDR7"]),
    int("boostClock", "Boost clock", "MHz"),
    int("tdp", "Power draw", "W"),
    int("lengthMm", "Card length", "mm", true),
  ],
  ram: [
    pick("ramType", "Type", ["DDR4", "DDR5"]),
    int("capacityGb", "Total capacity", "GB"),
    int("modules", "Modules"),
    int("speed", "Speed", "MT/s"),
    int("casLatency", "CAS latency", "CL"),
    pick("formFactor", "Form factor", ["DIMM", "SO-DIMM"]),
  ],
  storage: [
    pick("kind", "Kind", ["SSD", "HDD"]),
    pick("connection", "Interface", [
      "SATA III",
      "NVMe PCIe 3.0",
      "NVMe PCIe 4.0",
      "NVMe PCIe 5.0",
    ]),
    pick("formFactor", "Form factor", ['2.5"', '3.5"', "M.2 2280"]), // M.2 + SATA III = "M.2 SATA", M.2 + NVMe = "M.2 NVMe"
    int("capacityGb", "Capacity", "GB"),
    int("readMbs", "Read speed", "MB/s"),
    int("writeMbs", "Write speed", "MB/s"),
  ],
  motherboard: [
    text("socket", "Socket"),
    text("chipset", "Chipset"),
    pick("formFactor", "Form factor", ["ATX", "Micro-ATX", "Mini-ITX"]),
    pick("ramType", "RAM type", ["DDR4", "DDR5"]),
    int("ramSlots", "RAM slots"),
    int("maxRamGb", "Max RAM", "GB"),
    int("m2Slots", "M.2 slots"),
  ],
  psu: [
    int("wattage", "Wattage", "W"),
    pick("efficiency", "Efficiency", [
      "80+ White",
      "80+ Bronze",
      "80+ Silver",
      "80+ Gold",
      "80+ Platinum",
      "80+ Titanium",
    ]),
    pick("modular", "Cabling", [
      "Non-modular",
      "Semi-modular",
      "Fully modular",
    ]),
    pick("formFactor", "Form factor", ["ATX", "SFX"]),
  ],
  case: [
    pick("size", "Size", ["Mini tower", "Mid tower", "Full tower"]),
    pick("maxBoard", "Largest board", [
      "Mini-ITX",
      "Micro-ATX",
      "ATX",
      "E-ATX",
    ]),
    int("maxGpuLength", "Max GPU length", "mm"),
    int("maxCoolerHeight", "Max cooler height", "mm", true),
  ],
  cooler: [
    pick("kind", "Kind", ["Air", "AIO liquid"]),
    text("sockets", "Supported sockets"),
    int("radiatorMm", "Radiator size", "mm", true),
    int("heightMm", "Height", "mm", true),
  ],
};
