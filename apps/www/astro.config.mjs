import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import { localEditor } from "./dev/local-editor.mjs";

export default defineConfig({
  site: "https://coverview.ch",
  output: "static",
  trailingSlash: "never",
  integrations: [mdx(), react()],
  server: { host: "127.0.0.1", port: 4103 },
  vite: { envDir: "../..", plugins: [tailwindcss(), localEditor()], server: { strictPort: true } },
  devToolbar: { enabled: false },
});
