import type { Field } from "./types";

// one <label><input> per spec field, so the form always matches the hardware type
export function buildInputs(fields: Field[]): HTMLLabelElement[] {
  return fields.map((f) => {
    const label = document.createElement("label");
    label.append(
      `${f.label}${f.unit ? ` (${f.unit})` : ""}${f.optional ? " – optional" : ""}`,
    );
    let input: HTMLInputElement | HTMLSelectElement;
    if (f.type === "select") {
      input = document.createElement("select");
      (f.options ?? []).forEach((o) => input.append(new Option(o)));
    } else {
      input = document.createElement("input");
      input.type = f.type === "text" ? "text" : "number";
      input.step = f.type === "float" ? "any" : "1";
    }
    input.name = f.key;
    input.required = !f.optional;
    label.append(input);
    return label;
  });
}

// reads the spec inputs back into an object, numbers as numbers, empty as null
export function readInputs(root: ParentNode, fields: Field[]) {
  return Object.fromEntries(
    fields.map((f) => {
      const raw = root.querySelector<HTMLInputElement>(
        `[name=${f.key}]`,
      )!.value;
      return [
        f.key,
        raw === ""
          ? null
          : f.type === "int" || f.type === "float"
            ? Number(raw)
            : raw,
      ];
    }),
  );
}

// puts the values of an existing model into the inputs, or empties them when there are none
export function writeInputs(root: ParentNode, values?: object) {
  root
    .querySelectorAll<HTMLInputElement | HTMLSelectElement>("input, select")
    .forEach((el) => {
      if (values)
        el.value = String((values as Record<string, unknown>)[el.name] ?? "");
      else
        el.value =
          el instanceof HTMLSelectElement ? (el.options[0]?.value ?? "") : "";
    });
}

export const fileToDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
