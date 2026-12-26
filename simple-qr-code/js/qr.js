document.addEventListener(
  "DOMContentLoaded",
  function () {
    chrome.tabs.query({ currentWindow: true, active: true }, (tabs) => {
      const utils = (typeof self !== "undefined" && self.QRUtils) || {};
      const DEFAULTS = utils.DEFAULTS || {
        theme: "auto",
        qrColorDark: "#000000",
        qrColorLight: "#ffffff",
      };
      const normalizeHexColor =
        utils.normalizeHexColor ||
        function (value, fallback) {
          return /^#[0-9a-f]{6}$/i.test(value)
            ? value.toLowerCase()
            : fallback || "#000000";
        };
      const normalizeTheme =
        utils.normalizeTheme ||
        function (value) {
          return value === "light" || value === "dark" ? value : "auto";
        };

      const manifest = chrome.runtime.getManifest();
      const appName = manifest.name + " v" + manifest.version;
      const output = document.getElementById("output");
      const status = document.getElementById("output2");
      const textInput = document.getElementById("qr-text");
      const qrcodeContainer = document.getElementById("qrcode");
      const url = tabs[0] && tabs[0].url ? tabs[0].url : "";

      chrome.storage.session.get("pendingQrText", function (pending) {
        const pendingText =
          pending && typeof pending.pendingQrText === "string"
            ? pending.pendingQrText
            : "";
        const initialText = pendingText.length > 0 ? pendingText : url;
        if (pendingText.length > 0) {
          chrome.storage.session.remove("pendingQrText");
        }

        chrome.storage.sync.get(
          ["theme", "qrColorDark", "qrColorLight"],
          function (stored) {
            const data = stored || {};
            const theme = normalizeTheme(data.theme);
            const colorDark = normalizeHexColor(
              data.qrColorDark,
              DEFAULTS.qrColorDark
            );
            const colorLight = normalizeHexColor(
              data.qrColorLight,
              DEFAULTS.qrColorLight
            );

            if (theme === "auto") {
              document.documentElement.removeAttribute("data-theme");
            } else {
              document.documentElement.setAttribute("data-theme", theme);
            }

            let currentText = initialText;
            status.textContent = appName;
            output.textContent = initialText;
            textInput.value = initialText;

            function renderQRCode(text) {
              qrcodeContainer.innerHTML = "";
              new QRCode(qrcodeContainer, {
                text: text,
                width: 250,
                height: 250,
                colorDark: colorDark,
                colorLight: colorLight,
                correctLevel: QRCode.CorrectLevel.H,
              });
            }

            if (initialText.length > 0) {
              updateQR(initialText);
            }

            function setStatus(message) {
              status.textContent = message || appName;
            }

            // Regenerate the QR from `text`. Does not write back into the
            // textarea, so it is safe to call on every keystroke.
            function updateQR(text, successMessage) {
              const nextText = String(text || "").trim();
              if (nextText.length === 0) {
                setStatus("Enter text to generate a QR code.");
                return;
              }
              currentText = nextText;
              try {
                renderQRCode(nextText);
              } catch {
                qrcodeContainer.innerHTML = ""; // so Download can't save a blank image
                setStatus("Text is too long to encode as a QR code.");
                return;
              }
              output.textContent = nextText;
              setStatus(successMessage || appName);
            }

            // The code fills its canvas, but scanners need a border 4 dots wide.
            // The largest dots, in a code 21 dots wide, make that 48 pixels.
            function addBorder(canvas) {
              const border = 48;
              const bordered = document.createElement("canvas");
              bordered.width = canvas.width + 2 * border;
              bordered.height = canvas.height + 2 * border;
              const context = bordered.getContext("2d");
              context.fillStyle = colorLight;
              context.fillRect(0, 0, bordered.width, bordered.height);
              context.drawImage(canvas, border, border);
              return bordered;
            }

            function downloadQR() {
              const canvas = qrcodeContainer.querySelector("canvas");
              const img = qrcodeContainer.querySelector("img");
              let dataUrl = null;
              if (canvas && typeof canvas.toDataURL === "function") {
                dataUrl = addBorder(canvas).toDataURL("image/png");
              } else if (img && img.src) {
                dataUrl = img.src;
              }
              if (!dataUrl) {
                return;
              }
              const filename =
                typeof QRUtils !== "undefined"
                  ? QRUtils.sanitizeFilename(currentText, "qrcode")
                  : "qrcode.png";
              const a = document.createElement("a");
              a.href = dataUrl;
              a.download = filename;
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
              setStatus("Downloaded QR PNG.");
            }

            function copyText() {
              if (!navigator.clipboard || !navigator.clipboard.writeText) {
                setStatus("Clipboard is not available.");
                return;
              }
              navigator.clipboard
                .writeText(currentText)
                .then(function () {
                  setStatus("Copied QR text.");
                })
                .catch(function () {
                  setStatus("Could not copy text.");
                });
            }

            // Take a picture of the visible part of the page.
            async function capturePage() {
              const picture = new Image();
              picture.src = await chrome.tabs.captureVisibleTab({
                format: "png",
              });
              await picture.decode();
              // The decoder accepts at most 4096 pixels on each side.
              const scale = Math.min(
                1,
                4096 / Math.max(picture.width, picture.height)
              );
              const canvas = document.createElement("canvas");
              canvas.width = Math.round(picture.width * scale);
              canvas.height = Math.round(picture.height * scale);
              const context = canvas.getContext("2d");
              context.drawImage(picture, 0, 0, canvas.width, canvas.height);
              return context.getImageData(0, 0, canvas.width, canvas.height);
            }

            // Show the text of a QR code on the page. If there are several, each
            // click shows the next one. Look again after the last one.
            let codes = [];
            let shown = 0;
            async function readPage() {
              shown++;
              if (shown >= codes.length) {
                shown = 0;
                try {
                  codes = utils.readCodes(
                    await capturePage(),
                    QRReader.decodeQR
                  );
                } catch {
                  codes = [];
                  setStatus("Could not read this page.");
                  return;
                }
              }
              if (codes.length === 0) {
                setStatus("No QR code is visible on this page.");
                return;
              }
              textInput.value = codes[shown];
              updateQR(codes[shown]);
              setStatus(
                codes.length === 1
                  ? "Read the QR code on this page."
                  : `QR code ${shown + 1} of ${codes.length}. Click again for the next.`
              );
            }

            $("#read-page").click(readPage);
            $("#download").click(downloadQR);
            $("#copy-text").click(copyText);
            $("#reset").click(function () {
              textInput.value = url;
              updateQR(url, "Reset to tab URL.");
            });
            $("#open-options").click(function () {
              if (chrome.runtime.openOptionsPage) {
                chrome.runtime.openOptionsPage();
              }
            });
            textInput.addEventListener("input", function () {
              updateQR(textInput.value);
            });
            textInput.addEventListener("keydown", function (event) {
              if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
                updateQR(textInput.value);
              }
            });

            textInput.focus();
          }
        );
      });
    });
  },
  false
);
