"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const jsDir = path.join(__dirname, "..", "simple-qr-code", "js");

// Runs the popup scripts for a tab, with minimal stand-ins for the browser.
// `takePicture` returns the pixels that the tab shows.
function openPopup(url, takePicture) {
  const elements = {};
  const clickHandlers = {};
  const context = vm.createContext({
    self: {},
    TextDecoder,
    Uint8ClampedArray,
    Image: class {
      async decode() {}
    },
    navigator: { userAgent: "" },
    document: {
      createElement: () => ({
        getContext: () => ({ drawImage() {}, getImageData: takePicture }),
      }),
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
      tabs: {
        query: (options, callback) => callback([{ url }]),
        captureVisibleTab: async () => "data:,",
      },
      storage: {
        session: { get: (keys, callback) => callback({}) },
        sync: { get: (keys, callback) => callback({}) },
      },
    },
  });
  for (const file of [
    "qrcode.min.js",
    "qrreader.min.js",
    "lib/qrutils.js",
    "qr.js",
  ]) {
    vm.runInContext(fs.readFileSync(path.join(jsDir, file), "utf8"), context);
  }
  return { ...context, elements, clickHandlers };
}

describe("popup", () => {
  test("stays usable when the page URL is too long for a QR code", () => {
    const { elements, clickHandlers } = openPopup("x".repeat(1271));

    expect(elements.output2.textContent).toBe(
      "Text is too long to encode as a QR code."
    );
    expect(Object.keys(clickHandlers)).toContain("#open-options");
  });

  test("downloads the code with the border that scanners need", () => {
    const { elements, clickHandlers, document } = openPopup("https://a.dev");
    const code = { width: 250, height: 250, toDataURL: () => "data:code" };
    const bordered = {
      getContext: () => ({ fillRect() {}, drawImage() {} }),
      toDataURL: () => "data:bordered",
    };
    const link = { click() {} };
    elements.qrcode.querySelector = (tag) => (tag === "canvas" ? code : null);
    document.createElement = (tag) => (tag === "canvas" ? bordered : link);
    document.body = { appendChild() {}, removeChild() {} };

    clickHandlers["#download"]();

    expect(link.href).toBe("data:bordered");
    // 4 dots on each side, even for the smallest code, which is 21 dots wide.
    const dot = code.width / 21;
    expect(bordered.width - code.width).toBeGreaterThanOrEqual(8 * dot);
    expect(bordered.height - code.height).toBeGreaterThanOrEqual(8 * dot);
  });
});

describe("Read QR code on this page", () => {
  const { QRCode } = openPopup("");

  // Draws codes of the same size side by side, with 3 pixels for each dot.
  function draw(...texts) {
    const codes = texts.map((text) => {
      const element = { childNodes: [{ style: {} }] };
      const correctLevel = QRCode.CorrectLevel.L;
      return new QRCode(element, { text, correctLevel })._oQRCode;
    });
    const dots = codes[0].getModuleCount();
    const size = (dots + 8) * 3;
    const width = size * codes.length;
    const data = new Uint8ClampedArray(width * size * 4).fill(255);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < width; x++) {
        const row = Math.floor(y / 3) - 4;
        const column = Math.floor((x % size) / 3) - 4;
        const inside =
          Math.min(row, column) >= 0 && Math.max(row, column) < dots;
        if (inside && codes[Math.floor(x / size)].isDark(row, column)) {
          data.fill(0, (y * width + x) * 4, (y * width + x) * 4 + 3);
        }
      }
    }
    return { width, height: size, data };
  }

  test("shows the next code on each click", async () => {
    const texts = ["https://example.com/a.apk", "https://example.com/b.ipa"];
    const { elements, clickHandlers } = openPopup("", () => draw(...texts));
    const shown = [];
    for (let click = 0; click < 3; click++) {
      await clickHandlers["#read-page"]();
      shown.push(elements["qr-text"].value);
    }

    expect(shown.slice(0, 2).sort()).toEqual(texts);
    expect(shown[2]).toBe(shown[0]);
    expect(elements.output2.textContent).toMatch("QR code 1 of 2.");
  });

  test("copies the text of a code that is too long to draw again", async () => {
    const text = "x".repeat(1500);
    const popup = openPopup("https://a.dev", () => draw(text));
    const writeText = jest.fn(async () => {});
    popup.navigator.clipboard = { writeText };

    await popup.clickHandlers["#read-page"]();
    popup.clickHandlers["#copy-text"]();

    expect(writeText).toHaveBeenCalledWith(text);
  });

  test("leaves the text alone when it finds no code", async () => {
    const blank = { width: 9, height: 9, data: new Uint8ClampedArray(324) };
    const { elements, clickHandlers, chrome } = openPopup("tab", () => blank);
    await clickHandlers["#read-page"]();
    expect(elements.output2.textContent).toMatch("No QR code");

    chrome.tabs.captureVisibleTab = async () => {
      throw new Error("Chrome does not allow this page to be captured");
    };
    await clickHandlers["#read-page"]();
    expect(elements.output2.textContent).toMatch("Could not read");
    expect(elements["qr-text"].value).toBe("tab");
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

  test("encodes the first and last characters of each UTF-8 length", () => {
    const text = "\u007f\u0080\u07ff\u0800\uffff\u{10000}";
    expect(encode(text)).toBe(text);
  });

  // These lengths need QR version 15 at the highest error correction level.
  test.each([192, 217])("encodes %i characters", (length) => {
    expect(encode("a".repeat(length))).toHaveLength(length);
  });
});
