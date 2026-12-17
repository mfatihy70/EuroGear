import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".map": "application/json",
};

// mounts = url prefix -> folder, like { '/': 'dist/shell', '/remotes': 'dist/remotes' }
export function serve(port, mounts) {
  const backend = process.env.BACKEND_URL || "http://localhost:4000";
  const prefixes = Object.keys(mounts).sort((a, b) => b.length - a.length); // longest first, so /remotes wins over /

  http
    .createServer((req, res) => {
      const url = new URL(req.url, "http://localhost");

      // /api (and the uploaded images under it) just gets forwarded to the backend
      if (url.pathname.startsWith("/api")) {
        const target = new URL(req.url, backend);
        const upstream = http.request(
          target,
          {
            method: req.method,
            headers: { ...req.headers, host: target.host },
          },
          (r) => {
            res.writeHead(r.statusCode, r.headers);
            r.pipe(res);
          },
        );
        upstream.on("error", () => {
          res.writeHead(502);
          res.end("backend not reachable");
        });
        return req.pipe(upstream);
      }

      const prefix = prefixes.find(
        (p) => p === "/" || url.pathname.startsWith(p + "/"),
      );
      const rel = path.posix.normalize("/" + url.pathname.slice(prefix.length)); // normalize so ../ can't escape the folder
      let file = path.join(mounts[prefix], rel);

      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        if (path.extname(rel)) {
          res.writeHead(404);
          return res.end("not found");
        }
        file = path.join(mounts["/"], "index.html"); // /cart, /seller... are client side routes
      }
      res.writeHead(200, {
        "content-type": types[path.extname(file)] || "application/octet-stream",
        "cache-control": "no-store",
        "access-control-allow-origin": "*",
      });
      fs.createReadStream(file).pipe(res);
    })
    .listen(port, () => console.log(`listening on http://localhost:${port}`));
}
