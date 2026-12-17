// node microfrontend/build.mjs          -> shell + all remotes
// node microfrontend/build.mjs cart     -> only the cart remote (this is the "independent deploy")
import { cpSync, mkdirSync, readdirSync } from "node:fs";
import { bundle } from "../scripts/common.mjs";

const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const remotes = readdirSync("microfrontend/remotes").map((f) =>
  f.replace(".ts", ""),
);
const targets = only.length ? only : ["shell", ...remotes];

mkdirSync("microfrontend/dist/shell", { recursive: true });
cpSync("shared/index.html", "microfrontend/dist/shell/index.html");
cpSync("shared/global.css", "microfrontend/dist/shell/global.css");

for (const name of targets) {
  if (name === "shell")
    await bundle(
      { app: "microfrontend/shell/main.ts" },
      "microfrontend/dist/shell",
    );
  else
    await bundle(
      { [name]: `microfrontend/remotes/${name}.ts` },
      "microfrontend/dist/remotes",
    );
}
