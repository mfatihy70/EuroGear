import { fileURLToPath } from "node:url";
import { serve } from "../scripts/serve.mjs";

serve(Number(process.env.PORT || 3001), {
  "/": fileURLToPath(new URL("./dist", import.meta.url)),
});
