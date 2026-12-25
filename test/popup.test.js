"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const jsDir = path.join(__dirname, "..", "simple-qr-code", "js");

// Runs the popup scripts for a tab, with minimal stand-ins for the browser.
function openPopup(url) {
  const elements = {};
  const clickHandlers = {};
  const context = vm.createContext({
    navigator: { userAgent: "" },
    document: {
      documentElement: { tagName: "html", removeAttribute() {} },
      addEventListener: (event, listener) => listener(),
      getElementById: (id) =>
        (elements[id] ??= {
          childNodes: [{ style: {} }],
          addEventListener() {},
          focus() {},
        }),
    },
    $: (selector) => ({
      click: (handler) => (clickHandlers[selector] = handler),
    }),
    chrome: {
      runtime: { getManifest: () => ({ name: "QR", version: "1.0.0" }) },
      tabs: { query: (options, callback) => callback([{ url }]) },
      storage: {
        session: { get: (keys, callback) => callback({}) },
        sync: { get: (keys, callback) => callback({}) },
      },
    },
  });
  for (const file of ["qrcode.min.js", "qr.js"]) {
    vm.runInContext(fs.readFileSync(path.join(jsDir, file), "utf8"), context);
  }
  return { elements, clickHandlers, QRCode: context.QRCode };
}

describe("popup", () => {
  test("stays usable when the page URL is too long for a QR code", () => {
    const { elements, clickHandlers } = openPopup("x".repeat(1271));

    expect(elements.output2.textContent).toBe(
      "Text is too long to encode as a QR code."
    );
    expect(Object.keys(clickHandlers)).toContain("#open-options");
  });
});

describe("bundled qrcode.js", () => {
  const { QRCode } = openPopup("");

  function encode(text) {
    const element = { childNodes: [{ style: {} }] };
    const { _oQRCode } = new QRCode(element, { text });
    return new TextDecoder().decode(
      Uint8Array.from(_oQRCode.dataList[0].parsedData)
    );
  }

  test.each(["Café déjà vu", "你好 world 2026", "Party 🎉 at 6"])(
    "encodes %s as valid UTF-8",
    (text) => {
      expect(encode(text)).toBe(text);
    }
  );

  // These lengths need QR version 15 at the highest error correction level.
  test.each([192, 217])("encodes %i characters", (length) => {
    expect(encode("a".repeat(length))).toHaveLength(length);
  });
});
