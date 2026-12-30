# Automated checks

[Project guide](README.md) · [Manual checks](rules.md)

Run commands from `_PROJECT/` with Node.js 22.x. After a fresh checkout or a lockfile change, install the locked dependencies. The browser suite uses Playwright Chromium when installed and otherwise tries local Google Chrome.

```powershell
npm ci
npx playwright install chromium
npm test
```

Skip the browser installation if using local Chrome. Once set up, run `npm test` after rebuilding changes with Gulp. The command stops on the first failed suite and returns a nonzero exit code.

## Build checks

`npm run test:build` runs [build.test.js](../_PROJECT/tests/build.test.js). It copies the sources, Gulp configuration and vendor packages into a temporary directory under `_PROJECT/`. It runs clean without previous output, plants a stale file, then runs rebuild. It checks filenames and content against the working `BUILD/` directory, ignoring CRLF versus LF in text. The temporary directory is removed after the test. The working build is never cleaned or overwritten.

The second check resolves HTML, deferred image, CSS and manifest URLs under `/_q35/` with case-sensitive paths. It checks manifest icon dimensions and the ordered sets of 27 screenshots, 59 main renders and 59 thumbnails.

If output differs, inspect the reported files and run `npx gulp build` after checking for manual edits. A regular build can leave obsolete files behind. Review those before removing them. Include source files and regenerated output in the same change.

## Browser checks

`npm run test:browser` runs [browser.test.js](../_PROJECT/tests/browser.test.js) against the current `BUILD/`. It starts a temporary HTTP server on the loopback interface with an available port. No running BrowserSync instance is needed.

- Desktop checks cover local fonts, four pins, deferred media, forward and reverse video seeks, resize and reload recovery, thumbnail layout and autoplay pause outside Gallery.
- Touch checks cover a failed screenshot request, retry, the five-image window, swipes across the loop boundary, rotation and compact Gallery loading.
- A mouse-only test switches from a 577 px phone layout to a short desktop window and checks both Scenes navigation modes.
- The toolbar simulation keeps a 412 × 892 screen while varying visible height between 710 and 808 CSS pixels. It overrides pointer queries in the page script to exercise touch with a fine pointer. It checks the backgrounds, carousel centers and final scroll bound, then rotates to an 892 × 412 screen.
- Short-screen checks measure the bounds of key elements at laptop and phone sizes.

The [GitHub Actions workflow](../.github/workflows/check.yml) runs both suites on pushes and pull requests with a clean npm installation and Chromium on Linux. It does not publish the site.

These are functional and geometry checks. They do not measure perceived smoothness, pixel-level visual fidelity or actual mobile browser toolbars. Use the [device checklist](improvements.md#4-verify-on-devices) for those cases.
