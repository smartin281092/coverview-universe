import { createReadStream, existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { isAbsolute, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const library = fileURLToPath(
  new URL("../../../output/accueil-coverview/assets/", import.meta.url),
);
const published = fileURLToPath(new URL("../public/assets/", import.meta.url));
const preview = fileURLToPath(new URL("./editor-preview.js", import.meta.url));
const types = new Map(
  Object.entries({
    js: "text/javascript; charset=utf-8",
    css: "text/css; charset=utf-8",
    svg: "image/svg+xml",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
    avif: "image/avif",
    woff2: "font/woff2",
    woff: "font/woff",
    ttf: "font/ttf",
    otf: "font/otf",
    mp3: "audio/mpeg",
    mp4: "video/mp4",
  }),
);

// The editor also uses relative assets/ URLs in its srcdoc breakpoint previews.
// Keep the working library outside public/ and never serve the surrounding project.
export function localEditor() {
  return {
    name: "coverview-local-editor",
    apply: "serve",
    configureServer(server) {
      if (!existsSync(library)) return;
      const root = realpathSync(library);
      server.middlewares.use((req, res, next) => {
        if (req.method !== "GET" && req.method !== "HEAD") return next();
        const path = req.url?.split("?")[0].split("/assets/")[1];
        if (!path) return next();
        let name;
        try {
          name = decodeURIComponent(path);
        } catch {
          return next();
        }
        if (
          !/^[\p{L}\p{N}_()+. /-]+$/u.test(name) ||
          name.split("/").some((s) => !s || s.startsWith("."))
        )
          return next();
        const mime = types.get(name.split(".").at(-1));
        if (!mime || (req.url.startsWith("/assets/") && existsSync(join(published, name))))
          return next();
        if (name === "editor-preview.js") {
          res.setHeader("Content-Type", mime);
          res.setHeader("Cache-Control", "no-store");
          return createReadStream(preview).on("error", next).pipe(res);
        }
        const file = join(root, name);
        if (!existsSync(file)) return next();
        const resolved = realpathSync(file);
        const inside = relative(root, resolved);
        if (inside.startsWith("..") || isAbsolute(inside) || !statSync(resolved).isFile())
          return next();
        res.setHeader("Content-Type", mime);
        res.setHeader("Cache-Control", "no-store");
        if (req.method === "HEAD") return res.end();
        // Private typefaces are optional. Keep the site's fallback stack on a fresh clone.
        if (name === "composition.css" || name === "collection.css") {
          const css = readFileSync(resolved, "utf8");
          return res.end(
            css.replace(/@font-face\s*\{[^}]+\}/gi, (face) => {
              const src = face.match(/url\(["']?((?:nitro\/)?[\w-]+\.(?:woff2|ttf))["']?\)/i);
              return src && !existsSync(join(root, src[1])) ? "" : face;
            }),
          );
        }
        createReadStream(resolved).on("error", next).pipe(res);
      });
    },
  };
}
