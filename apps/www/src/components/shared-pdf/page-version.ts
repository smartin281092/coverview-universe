/** The island scripts a page names in its HTML. Each name carries a hash of its content. */
export const pageScripts = (html: string) =>
  Array.from(html.matchAll(/\scomponent-url="([^"]+)"/g), (match) => match[1] ?? "");

/**
 * True when the site now serves other scripts than the ones this page was loaded with: the page
 * comes from an earlier release. An unknown on either side is never « outdated ».
 */
export const pageOutdated = (loaded: readonly string[], online: readonly string[]) =>
  online.length > 0 && loaded.some((url) => !online.includes(url));
