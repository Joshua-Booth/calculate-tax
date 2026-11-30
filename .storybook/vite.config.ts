import fs from "node:fs";
import path from "node:path";

import type { Plugin } from "vite";
import stylex from "@stylexjs/unplugin";
import { defineConfig } from "vite";

import { stylexOptions } from "../config/stylex-options.js";

const rootDir = path.resolve(import.meta.dirname, "..");

// global.css ends with the @stylex directive for Next's PostCSS plugin. Here
// the StyleX Vite plugin adds the CSS itself, so the directive goes.
const dropStylexDirective: Plugin = {
  name: "drop-stylex-directive",
  enforce: "pre",
  transform(code, id) {
    return id.endsWith("/src/app/global.css")
      ? code.replace("@stylex;", "")
      : null;
  },
};

// In dev, StyleX serves CSS from only the files compiled so far, so an early
// request misses styles and fails with "Invalid empty selector" on breakpoint
// rules (https://github.com/meta/stylex/issues/1497). Compile every file
// first, as a build does.
const compileStylexFirst: Plugin = {
  name: "compile-stylex-first",
  enforce: "pre",
  configureServer(server) {
    let compiled: Promise<unknown> | undefined;
    server.middlewares.use((req, _res, next) => {
      if (!req.url?.startsWith("/virtual:stylex.css")) {
        next();
        return;
      }
      // Start on the first request, not here: compiling before Vite has
      // bundled its dependencies leaves stale import hashes, and pages 504
      compiled ??= Promise.all(
        fs
          .globSync(["src/**/*.{ts,tsx}", ".storybook/*.tsx"], {
            cwd: server.config.root,
            exclude: ["src/app/**", "**/*.test.ts"],
          })
          .map((file) => server.warmupRequest(`/${file}`))
      );
      // eslint-disable-next-line promise/no-callback-in-promise -- Connect middleware moves on with a callback
      void compiled.then(() => next());
    });
  },
};

export default defineConfig({
  plugins: [
    dropStylexDirective,
    compileStylexFirst,
    stylex.vite({
      ...stylexOptions,
      // In dev this CSS can load before global.css, so name the reset layer
      // first here too, or the reset would beat every StyleX style
      useCSSLayers: { before: ["reset"] },
    }),
  ],
  resolve: {
    alias: [
      { find: /^@\/storybook\//, replacement: `${import.meta.dirname}/` },
      { find: /^@\//, replacement: `${path.join(rootDir, "src")}/` },
    ],
  },
  // The StyleX plugin writes the CSS here, so skip postcss.config.js, which
  // does the same job for Next.js
  css: { postcss: {} },
});
