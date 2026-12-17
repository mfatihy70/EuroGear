import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import { mkdir } from "node:fs/promises";
import { sequelize, seed } from "./db";
import { api, UPLOAD_DIR } from "./routes";

const app = express();
app.use(express.json({ limit: "10mb" })); // images arrive as base64 json
app.use("/api/uploads", express.static(UPLOAD_DIR));
app.use("/api", api);
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).json({ error: err.message });
});

async function start() {
  // postgres can take a moment to come up, so try a few times
  for (let i = 1; ; i++) {
    try {
      await sequelize.authenticate();
      break;
    } catch (e) {
      if (i >= 10) throw e;
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  await mkdir(UPLOAD_DIR, { recursive: true });
  await sequelize.sync();
  await seed();
  app.listen(4000, () => console.log("backend on :4000"));
}
start();
