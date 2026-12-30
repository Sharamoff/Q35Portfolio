# Q35 project guide

Q35 is an [interactive portfolio page](https://www.sharamoff.com/_q35/index.html) by Ihar Sharamau about the visualization of a corner shower enclosure.

- [Page architecture](architecture.md) covers the four sections, video seeking, gallery and responsive layout.
- [Project rules](rules.md) cover editing, testing and publishing.
- [Automated checks](testing.md) explain how to run `npm test`, inspect a failed build or browser scenario and reproduce the GitHub Actions checks.
- [Post-change audit](audit.md) covers the local build, measured issues, proposed fixes and earlier findings.
- [Mobile and animation recommendations](improvements.md) describe proposed changes and how to evaluate them.

## Repository map

| Path from the repository root | Purpose |
| --- | --- |
| [`_PROJECT/SRC/`](../_PROJECT/SRC/) | Edit HTML, styles, JavaScript and web assets here. |
| [`_PROJECT/gulpfile.js`](../_PROJECT/gulpfile.js) | Build tasks, file watchers and local server. |
| [`_PROJECT/package.json`](../_PROJECT/package.json) and [lockfile](../_PROJECT/package-lock.json) | Dependencies and resolved versions. |
| [`_PROJECT/BUILD/`](../_PROJECT/BUILD/) | Git tracks this directory. BrowserSync serves it. |
| [`_PROJECT/tests/`](../_PROJECT/tests/) | Build verification and Playwright scenarios. These files stay outside the published site. |
| [`_PROJECT/animation/`](../_PROJECT/animation/) | 450 PNG frames and two videos. Gulp reads video from [`SRC/animation/`](../_PROJECT/SRC/animation/). |
| [`blndrscr/`](../blndrscr/) | Blender screenshots in PSD, PNG and WebP. The page uses exports in `SRC/img/renders/`. |
| `_BLENDER/`, `_MOVIE/` | Local modeling and editing files excluded by [`.gitignore`](../.gitignore). The web build runs without them. |
| `docs/` | Project documentation and rules, outside the web build. |

The [root README](../README.md) and [SRC copy](../_PROJECT/SRC/README.md) describe an earlier version. The current working directory for Gulp is `_PROJECT/`, the gallery is active and ScrollTrigger pins four sections.

## Local development

Use Node.js and npm. Node.js 22.x satisfies the locked version of rimraf, which specifies `20 || >=22`.

From the repository root, enter the web project. Run `npm ci` on first setup or after a lockfile change. It replaces the existing `node_modules/` directory.

```powershell
Set-Location .\_PROJECT
npm ci
```

Run `npx gulp` to build, serve [localhost:3001](http://localhost:3001/) and watch `SRC/`. Stop with Ctrl+C. Run `npx gulp build` from the same directory for a single build without the server.

## Gulp tasks

Paths below are relative to `_PROJECT/`. The build runs eight tasks in parallel. To run one task, use its name, for example `npx gulp style:build`.

| Task | Input | Processing and destination |
| --- | --- | --- |
| `html:build` | `SRC/*.html` | Rigger → `BUILD/` |
| `icons:build` | Android and Apple icons, favicons and `site.webmanifest` in the root of `SRC/` | Copy to the root of `BUILD/` |
| `style:build` | `SRC/style/*.*css` | Sass → Autoprefixer → Clean CSS → `BUILD/css/main.css` |
| `js:build` | `SRC/js/*.js` | Rigger → Uglify → separate files in `BUILD/js/` |
| `vendor:build` | Pinned `gsap` and `@splidejs/splide` packages in `node_modules/` | Copy the minified JS, Splide CSS, Splide source map and Splide license to `BUILD/vendor/` |
| `fonts:build` | `SRC/fonts/**/*.{woff2,txt}` | Copy Nunito, League Gothic and both licenses to `BUILD/fonts/` |
| `image:build` | `SRC/img/**/*.*` | Copy to `BUILD/img/` |
| `animation:build` | `SRC/animation/**/*.*` | Copy to `BUILD/animation/` |

The default watcher includes icons and the manifest. The regular build overwrites matching files and leaves other files in place. Renaming or deleting a source file can leave stale output.

**Clean builds delete the entire output directory.** Check for manual changes in the tracked `BUILD/` directory first. Run `npx gulp clean` to remove it or `npx gulp rebuild` to remove it and run all eight tasks after cleanup completes. Follow the [publishing checks](rules.md#before-publishing).
