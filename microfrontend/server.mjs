import { fileURLToPath } from "node:url";
import { serve } from "../scripts/serve.mjs";

const dir = (p) => fileURLToPath(new URL(p, import.meta.url));
// shell at /, remotes at /remotes. in real life the remotes could be on completely different servers
serve(Number(process.env.PORT || 3002), {
  "/": dir("./dist/shell"),
  "/remotes": dir("./dist/remotes"),
});
