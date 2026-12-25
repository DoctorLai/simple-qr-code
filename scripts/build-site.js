#!/usr/bin/env node
"use strict";

/**
 * Build script: prepare the tutorial site that CI deploys to GitHub Pages.
 *
 * Copies the site from `docs/` to `dist/site/`, and replaces the ADSENSE comment
 * in the page with the tag configured in `docs/site.json`.
 */

const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const docsDir = path.join(root, "docs");

function adsenseTag({ enabled, client }) {
  if (typeof enabled !== "boolean") {
    throw new TypeError(
      "docs/site.json: adsense.enabled must be true or false."
    );
  }
  if (!enabled) {
    return "";
  }
  if (!/^ca-pub-\d{16}$/.test(client)) {
    throw new TypeError(
      "docs/site.json: adsense.client must be ca-pub- followed by 16 digits."
    );
  }
  return `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}" crossorigin="anonymous"></script>`;
}

function buildSite(outDir) {
  const { adsense } = JSON.parse(
    fs.readFileSync(path.join(docsDir, "site.json"), "utf8")
  );
  const page = fs.readFileSync(path.join(docsDir, "index.html"), "utf8");

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(
    path.join(outDir, "index.html"),
    page.replace("<!-- ADSENSE -->", adsenseTag(adsense))
  );
  for (const file of ["popup.png", "options.png", "sitemap.xml"]) {
    fs.copyFileSync(path.join(docsDir, file), path.join(outDir, file));
  }
  fs.copyFileSync(path.join(root, "icon.png"), path.join(outDir, "icon.png"));
}

if (require.main === module) {
  const outDir = path.join(root, "dist", "site");
  buildSite(outDir);
  console.log(`Created ${path.relative(root, outDir)}`);
}

module.exports = { adsenseTag, buildSite };
