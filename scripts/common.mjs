import * as esbuild from "esbuild";

export const watch = process.argv.includes("--watch");

// one bundle, used by both build scripts. css and html files are imported as plain strings
export async function bundle(entryPoints, outdir) {
  const ctx = await esbuild.context({
    entryPoints,
    outdir,
    bundle: true,
    format: "esm",
    target: "es2022",
    sourcemap: true,
    minify: !watch,
    loader: { ".css": "text", ".html": "text" },
    logLevel: "info",
  });
  if (watch) await ctx.watch();
  else {
    await ctx.rebuild();
    await ctx.dispose();
  }
}
