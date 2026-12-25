"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");

const { adsense } = require("../docs/site.json");
const { adsenseTag, buildSite } = require("../scripts/build-site");

describe("tutorial site", () => {
  test("adds the AdSense tag only when enabled with a valid client ID", () => {
    const client = "ca-pub-1234567890123456";
    expect(adsenseTag({ enabled: true, client })).toContain(
      `adsbygoogle.js?client=${client}"`
    );
    expect(adsenseTag({ enabled: false, client })).toBe("");
    expect(() => adsenseTag({ enabled: "false", client })).toThrow(
      "adsense.enabled"
    );
    expect(() => adsenseTag({ enabled: true, client: "pub-123" })).toThrow(
      "adsense.client"
    );
  });

  test("publishes the page, its images and a sitemap of its canonical URL", () => {
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "qr-site-"));
    try {
      buildSite(outDir);
      const page = fs.readFileSync(path.join(outDir, "index.html"), "utf8");
      const sitemap = fs.readFileSync(path.join(outDir, "sitemap.xml"), "utf8");
      const [, canonical] = page.match(/<link rel="canonical" href="([^"]+)"/);

      expect(page.includes("adsbygoogle.js")).toBe(adsense.enabled);
      expect(sitemap).toContain(`<loc>${canonical}</loc>`);
      for (const [, image] of page.matchAll(
        /(?:<img\s+src|"icon" href)="([^"]+)"/g
      )) {
        expect(fs.existsSync(path.join(outDir, image))).toBe(true);
      }
    } finally {
      fs.rmSync(outDir, { recursive: true, force: true });
    }
  });
});
