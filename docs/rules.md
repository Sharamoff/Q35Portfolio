# Q35 project rules

[Project guide](README.md) · [Page architecture](architecture.md)

## Scope and language

1. **Write and maintain all project documentation in English. Reply to the project owner in Russian.** Keep technical guides and rules in `docs/` as UTF-8 Markdown. Link new documents from the [index](README.md). Update the relevant guide whenever build steps, page structure or media requirements change.
2. Run `git status --short` from the repository root before editing. Preserve existing work and stage only files related to the task.
3. Edit the site in `_PROJECT/SRC/`. Use Gulp to update the corresponding output in `_PROJECT/BUILD/`. Review both directories because Git tracks them.
4. Keep working PSD files, Blender scenes, editing projects and PNG sequences outside directories that Gulp copies to the site. Use optimized web exports.

## Related changes

| Task | What to check together |
| --- | --- |
| Rename an element | Find its selector in `SRC/index.html`, `SRC/style/` and both files in `SRC/js/`. Check initial `gsap.set` states and animation targets. |
| Edit text or layout | Keep page copy in English unless translation is requested. Check that the fully revealed Hero fits. Shared variables live in `_variables.scss` and section styles in `_grid.scss`. |
| Replace the video | Update both files in `SRC/animation/`. Verify duration and frame rate against `fps` and `totalFrames` in `gsap-animation.js`. Preserve `muted` and `playsinline`. |
| Add a Blender screenshot | Put the WebP in `SRC/img/renders/` and insert a `.scenes-slide` with descriptive alt text at the intended HTML position. Review intro and transition pacing. Handle empty lists explicitly if removing all slides because the code reads `sceneSlides[0]`. |
| Add or reorder a render | Update both Splide lists in HTML. Keep `rNN.webp` and `_rNN.webp` at matching indices. Preserve `.splide__track > .splide__list > .splide__slide`. |
| Change responsive behavior | Compare width, height and orientation conditions in SCSS and both scripts. Thumbnail visibility and resize handling currently use different thresholds. |

## Web change checklist

There is no test script in `package.json`. Choose the checks relevant to the change.

- [ ] Run `npx gulp build` from `_PROJECT/`. Check Sass messages and updated files in `BUILD/`. Use `npx gulp` for preview.
- [ ] Try desktop and phone layouts, for example 1920 × 1200, 430 × 932 and 932 × 430. Compare rotation with a fresh load in the new orientation.
- [ ] Scroll to the bottom and back. Check the text sequence, first and last video frames, Blender transitions and gallery entrance.
- [ ] Check autoplay, thumbnail selection, horizontal swipes and vertical page scrolling over the carousel. For responsive changes, test both axes around 576–577 and 768–770 px.
- [ ] Check Console for errors and Network for scripts, fonts, images and the video selected by the browser.
- [ ] From the repository root, run `git diff --check` and `git status --short`. Compare source and output changes.

## Before publishing

**Icons and manifest.** For an empty output directory, copy `android-chrome-*.png`, `apple-touch-icon.png`, `favicon-*.png`, `favicon.ico`, `favicon.svg` and `site.webmanifest` from the root of `SRC/` separately. Check the deployed URLs. The browser resolves `/site.webmanifest` from the domain root and `favicon.svg` relative to the page in `/_q35/`.

**Filename case.** HTML references five lowercase logo names. Git tracks `l-AE.svg`, `l-Blender.svg`, `l-FreeCAD.svg`, `l-GPT.svg` and `l-Inventor.svg` in `BUILD/img/`. Case-sensitive servers may return 404. Compare the Git index with HTML from the repository root.

```powershell
git ls-files -- "_PROJECT/BUILD/img/l-*.svg"
Select-String -Path _PROJECT/BUILD/index.html -Pattern 'img/l-'
```
