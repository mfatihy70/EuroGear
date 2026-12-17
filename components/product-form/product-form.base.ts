import { EgElement, fill } from "../../shared/kit";
import {
  buildInputs,
  fileToDataUrl,
  readInputs,
  writeInputs,
} from "../../shared/form-tools";
import { api } from "../../shared/api";
import { TYPE_LABELS } from "../../shared/format";
import type { Field, Hardware, NewProduct } from "../../shared/types";
import css from "./product-form.css";
import html from "./product-form.html";

// The 3 step wizard: component type -> model -> specs/listing details.
// It's the same in both architectures, so it's written once. The two
// implementations only differ in save(), i.e. what happens with the finished listing.
export abstract class ProductFormBase extends EgElement {
  #schema: Record<string, Field[]> = {};
  #models: Hardware[] = [];

  protected abstract save(body: NewProduct): Promise<void>;

  constructor() {
    super();
    this.mount(css, html);
    this.$("[name=type]").addEventListener("change", () => this.#pickType());
    this.$("[name=modelId]").addEventListener("change", () =>
      this.#pickModel(),
    );
    this.$("form").addEventListener("submit", (e) => {
      e.preventDefault();
      this.#submit();
    });
  }

  async connectedCallback() {
    this.#schema = await api.hardware.schema();
    const options = Object.entries(TYPE_LABELS).map(
      ([key, label]) => new Option(label, key),
    );
    this.$("[name=type]").replaceChildren(
      new Option("Choose a component type…", ""),
      ...options,
    );
  }

  // step 1: type chosen -> load the known models of that type and build the spec inputs
  async #pickType() {
    const type = this.$<HTMLSelectElement>("[name=type]").value;
    fill(this.root, { hasType: type !== "", done: false });
    if (!type) return;
    this.#models = await api.hardware.list(type);
    this.$("[name=modelId]").replaceChildren(
      ...this.#models.map(
        (m) => new Option(`${m.brand} ${m.model}`, String(m.id)),
      ),
      new Option("Not listed – add a new model", "new"), // last, so it is the only choice when there are no models yet
    );
    this.$("[data-slot=fields]").replaceChildren(
      ...buildInputs(this.#schema[type]),
    );
    this.#pickModel();
  }

  // step 2: known model -> show its specs read-only, "new" -> empty editable inputs
  #pickModel() {
    const id = this.$<HTMLSelectElement>("[name=modelId]").value;
    const known = this.#models.find((m) => String(m.id) === id);
    const details = this.$<HTMLFieldSetElement>("[data-role=details]");
    writeInputs(details, known);
    details.disabled = !!known; // disabled inputs are skipped by FormData and by validation
  }

  // step 3: collect everything, upload the image if there is one, hand over to save()
  async #submit() {
    const form = this.$<HTMLFormElement>("form");
    const data = new FormData(form);
    const type = String(data.get("type"));
    const modelId = String(data.get("modelId"));
    const image = data.get("image") as File;

    const body: NewProduct = {
      type,
      description: String(data.get("description")),
      priceCents: Math.round(Number(data.get("price")) * 100),
      stock: data.get("stock") === "" ? null : Number(data.get("stock")), // optional
      imageUrl: image.size
        ? (await api.uploads.create(await fileToDataUrl(image))).url
        : null,
    };
    if (modelId === "new")
      body.newModel = {
        brand: data.get("brand"),
        model: data.get("model"),
        ...readInputs(this.root, this.#schema[type]),
      };
    else body.modelId = Number(modelId);

    await this.save(body);
    form.reset();
    fill(this.root, { hasType: false, done: true });
  }
}
