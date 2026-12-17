// esbuild loads .css and .html as plain strings (see scripts/common.mjs), this tells typescript
declare module "*.css" {
  const text: string;
  export default text;
}
declare module "*.html" {
  const text: string;
  export default text;
}
