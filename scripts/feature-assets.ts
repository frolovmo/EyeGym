import { readdirSync, readFileSync } from "node:fs";
import { join, relative, posix } from "node:path";
import type { Plugin } from "vite";
import {
  audioAvailable,
  featureConfig,
  filterTranslations,
} from "../src/config/features.ts";

function disabledAudio(path: string) {
  const match = /(?:^|\/)audio\/(?:en|ru)\/([^/]+)\.wav$/.exec(path);
  return !!match && !audioAvailable(match[1]);
}
export function featureAssets(): Plugin {
  return {
    name: "eyegym-feature-assets",
    enforce: "pre",
    transform(code, id) {
      if (/\/src\/i18n\/(en|ru)\.json$/.test(id.replace(/\\/g, "/")))
        return {
          code: JSON.stringify(filterTranslations(JSON.parse(code))),
          map: null,
        };
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        let path: string;
        try {
          path = posix.normalize(
            decodeURIComponent(
              new URL(request.url ?? "/", "http://localhost").pathname,
            ),
          );
        } catch {
          response.statusCode = 400;
          response.end();
          return;
        }
        if (disabledAudio(path)) {
          response.statusCode = 404;
          response.end("Not available in this edition");
          return;
        }
        next();
      });
    },
    generateBundle() {
      const root = join(process.cwd(), "public");
      const visit = (directory: string) => {
        for (const entry of readdirSync(directory, { withFileTypes: true })) {
          const path = join(directory, entry.name);
          if (entry.isDirectory()) visit(path);
          else {
            const fileName = relative(root, path).replace(/\\/g, "/");
            if (!disabledAudio(fileName))
              this.emitFile({
                type: "asset",
                fileName,
                source: readFileSync(path),
              });
          }
        }
      };
      visit(root);
      this.emitFile({
        type: "asset",
        fileName: "feature-manifest.json",
        source: JSON.stringify(featureConfig, null, 2),
      });
    },
  };
}
