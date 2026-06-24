// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, nitro (build-only using cloudflare as a default target),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import type { OutputBundle, OutputChunk, OutputAsset, Plugin } from "vite";

const netlifyRedirects = (): Plugin => ({
  name: "netlify-redirects",
  generateBundle() {
    this.emitFile({
      type: "asset",
      fileName: "_redirects",
      source: "/* /index.html 200\n",
    });
  },
});

const generateIndexHtml = (): Plugin => ({
  name: "generate-index-html",
  apply: "build",
  generateBundle(_opts, bundle: OutputBundle) {
    const cssFiles = Object.values(bundle)
      .filter((f): f is OutputAsset => f.type === "asset" && f.fileName.endsWith(".css"))
      .map((f) => `    <link rel="stylesheet" href="./${f.fileName}">`)
      .join("\n");

    const jsEntries = Object.values(bundle)
      .filter((f): f is OutputChunk => f.type === "chunk" && f.isEntry)
      .map((f) => `    <script type="module" src="./${f.fileName}"></script>`)
      .join("\n");

    const html = `<!DOCTYPE html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Passo Maps — Navegación segura CDMX</title>
    <meta name="description" content="App de navegación segura para mujeres y personas con discapacidad en Ciudad de México." />
${cssFiles}
  </head>
  <body>
    <script>window.$_TSR = { router: { matches: [], manifest: undefined, dehydratedData: undefined }, buffer: [], h: function() {} };</script>
    <div id="root"></div>
${jsEntries}
  </body>
</html>
`;
    this.emitFile({ type: "asset", fileName: "index.html", source: html });
  },
});

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  vite: {
    base: "./",
    plugins: [netlifyRedirects(), generateIndexHtml()],
    server: {
      proxy: {
        "/api": {
          target: "http://localhost:8000",
          changeOrigin: true,
        },
      },
    },
  },
});
