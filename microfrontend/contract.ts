// The ONLY thing the shell and the remotes agree on: these event names (plus shared/).
// Nobody imports anybody else's code, they just shout on window and whoever cares listens.
export const EVENTS = {
  cartChanged: 'eg:cart-changed',
  productsChanged: 'eg:products-changed',
  navigate: 'eg:navigate',     // detail = path, the shell does the actual navigation
  navigated: 'eg:navigated',   // detail = new path, sent by the shell after every page change
} as const;

export const announce = (name: string, detail?: unknown) => window.dispatchEvent(new CustomEvent(name, { detail }));
