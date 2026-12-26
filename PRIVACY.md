# Privacy Policy

**Extension:** Offline QR Code Generator/Editor\
**Developer:** Zhihua Lai ([justyy](https://steemyy.com))\
**Contact:** dr.zhihua.lai@gmail.com\
**Last updated:** 26 December 2026

## Summary

Offline QR Code Generator/Editor is a **fully offline** browser extension. It
generates QR codes entirely on your own device. It does **not** collect, store,
transmit, sell, or share any personal or sensitive user data. It makes **no
network requests**, contains **no analytics or tracking**, and shows **no ads**.

The separate [tutorial site](#tutorial-site) does use Google Analytics and
Google AdSense.

## What data the extension accesses

To make and read QR codes, the extension processes the following **only on your
device** and **only when you ask it to**:

- **The active tab's URL** — read when you open the popup or click the
  right-click context-menu item, so it can generate a QR code for the current
  page.
- **Text you select** — read when you highlight text on a page and choose
  _"Create QR Code from Selection or Tab URL"_, so it can generate a QR code for
  that text.
- **The visible part of the page** — captured as a picture when you click _"Read
  QR code on this page"_ in the popup, so it can find the QR codes in it. The
  picture is discarded once the codes are read.

This information is used immediately to make or read a QR code and is **never
sent anywhere**. It is not logged, not retained, and not transmitted off your
device. When you use the context menu, the selected text or tab URL is held
briefly in Chrome extension session storage so the popup can open pre-filled,
then it is cleared immediately. This session value is not synced and does not
survive a browser restart.

## What data the extension stores

The extension stores only your own non-personal preferences:

- **`theme`** — your interface theme choice (`auto`, `light`, or `dark`).
- **`qrColorDark`** / **`qrColorLight`** — the foreground and background colors
  you pick for your QR codes.
- **`hidemenu`** — whether you chose to hide the right-click context-menu item.

These preferences are saved using Chrome's `chrome.storage.sync` API. They
contain **no personal data** — only your settings. If you are signed in to
Chrome, Chrome may sync these settings across your devices; that
synchronization is handled by Google and governed by
[Google's Privacy Policy](https://policies.google.com/privacy).

## Clipboard and downloads

- **Copy** writes the current QR text to your clipboard, only when you click it.
- **Download** saves the generated QR image to your device, only when you click
  it.

Neither action sends any data over the network.

## Data sharing and transmission

The extension does **not**:

- make any network or server requests;
- use any third-party analytics, advertising, or tracking services;
- collect personally identifiable information;
- sell or share any user data with anyone.

QR codes are made and read locally, using the bundled
[`qrcode.js`](https://github.com/davidshimjs/qrcodejs) and
[`qr`](https://github.com/paulmillr/qr) libraries.

## Permissions

| Permission     | Why it is needed                                                                                               |
| -------------- | -------------------------------------------------------------------------------------------------------------- |
| `activeTab`    | Read the current tab's URL when you open the popup or context menu, and the QR codes on the page when you ask. |
| `storage`      | Save the preferences described above (theme, QR colors, menu).                                                 |
| `contextMenus` | Add the right-click _"Create QR Code"_ menu item.                                                              |

The extension requests the minimum permissions required for these features and
uses them for no other purpose.

## Tutorial site

The [tutorial](https://doctorlai.github.io/simple-qr-code/) is a static page on
GitHub Pages, separate from the extension. GitHub handles requests under its
[privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).
The page also loads two Google services, which receive your IP address, browser
details, and the page address:

- **Google Analytics** uses cookies to count visits. Opt out with the
  [Google Analytics opt-out add-on](https://tools.google.com/dlpage/gaoptout).
- **Google AdSense** shows ads. Third-party vendors, including Google, use
  cookies to serve ads based on your prior visits to this and other websites.
  Google's advertising cookies enable it and its partners to serve ads based on
  those visits. Opt out of personalized advertising in
  [Google Ads Settings](https://adssettings.google.com/), or opt out of some
  third-party vendors' use of these cookies at
  [www.aboutads.info](https://www.aboutads.info/choices/).

See
[how Google uses information from sites that use its services](https://policies.google.com/technologies/partner-sites).

## Children's privacy

The extension does not collect any data and is not directed at children. It
gathers no personal information from users of any age.

## Changes to this policy

If this policy changes, the updated version will be published at this same
location with a revised "Last updated" date. Material changes will be reflected
in the extension's release notes.

## Contact

Questions about this privacy policy can be sent to **dr.zhihua.lai@gmail.com**
or raised as an issue on the
[project repository](https://github.com/doctorlai/simple-qr-code).
