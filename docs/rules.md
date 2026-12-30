# Q35 project rules

[Project guide](README.md) · [Page architecture](architecture.md)

## Scope and language

1. **Write and maintain all project documentation in English. Reply to the project owner in Russian.** Keep technical guides and rules in `docs/` as UTF-8 Markdown. Link new documents from the [index](README.md). Update the relevant guide whenever build steps, page structure or media requirements change.
2. Run `git status --short` from the repository root before editing. Preserve existing work and stage only files related to the task.
3. Edit the site in `_PROJECT/SRC/`. Use Gulp to update the corresponding output in `_PROJECT/BUILD/`. Review both directories because Git tracks them.
   Deliver changes in `BUILD/`. Only create a ZIP archive when explicitly requested.
4. Keep working PSD files, Blender scenes, editing projects and PNG sequences outside directories that Gulp copies to the site. Use optimized web exports.

## Related changes

| Task | What to check together |
| --- | --- |
| Rename an element | Find its selector in `SRC/index.html`, `SRC/style/` and both files in `SRC/js/`. Check initial `gsap.set` states and animation targets. |
| Update Nunito or League Gothic | Keep the WOFF2 files and licenses in `SRC/fonts/`. Match the URLs in `SRC/style/_font-faces.scss` and the two Latin preloads in `SRC/index.html`. Run `npx gulp build`. With an empty cache and Google Fonts blocked, check for two font requests and compare text wrapping on desktop and mobile. |
| Update GSAP or Splide | From `_PROJECT/`, install the target package with `npm install --save-exact gsap@<version>` or `npm install --save-exact @splidejs/splide@<version>`. Run `npx gulp vendor:build`. Check the package files, lockfile and output together. Verify `gsap.version`, `ScrollTrigger.version`, carousel gestures and styles with cdnjs and jsDelivr blocked. |
| Edit text or layout | Keep page copy in English unless translation is requested. Check that the fully revealed Hero fits. Shared variables live in `_variables.scss` and section styles in `_grid.scss`. |
| Replace the video | Update both files in `SRC/animation/`. Verify duration and frame rate against `fps` and `totalFrames` in `gsap-animation.js`. Preserve `muted` and `playsinline`. |
| Add a Blender screenshot | Put the WebP in `SRC/img/renders/` and insert a `.scenes-slide` with descriptive alt text at the intended HTML position. Review intro and transition pacing. Handle empty lists explicitly if removing all slides because the code reads `sceneSlides[0]`. |
| Add or reorder a render | Update both Splide lists in HTML. Keep `rNN.webp` and `_rNN.webp` at matching indices. Preserve `.splide__track > .splide__list > .splide__slide`. |
| Change responsive behavior | Compare width, height and orientation conditions in SCSS and both scripts. Keep thumbnail loading and visibility thresholds aligned. |
| Add a deferred image | Use `decoding="async" data-src="img/renders/…"` for Scenes, Gallery and thumbnail images. A regular `src` starts the request before the section observer runs. |

## Web change checklist

There is no test script in `package.json`. Choose the checks relevant to the change.

- [ ] Run `npx gulp build` from `_PROJECT/`. Check Sass messages and updated files in `BUILD/`. Use `npx gulp` for preview.
- [ ] Try desktop and phone layouts, for example 1920 × 1200, 430 × 932 and 932 × 430. Compare rotation with a fresh load in the new orientation.
- [ ] Check 1440 × 900, 1280 × 800, 1024 × 600, 844 × 390, 568 × 320 and 320 × 568. Verify the complete overview early in Hero and the last tools line at the end. Reverse scroll to check the overview returns. Check the video frame, Scenes controls and the full thumbnail strip wherever visible.
- [ ] Scroll to the bottom and back. Check the text sequence, first and last video frames, Blender transitions and gallery entrance.
- [ ] With a cold cache, measure media bytes at the top after 4.2 seconds. Check that the preload hint changes from `metadata` to `auto` on the first downward scroll and stays there on return. Test a direct jump to Stage, fast reversals and a reload mid-seek with WebM and MP4. Confirm the restored frame and paused state under network delay.
- [ ] Reload in each pin and between pins. Compare the local progress, Stage frame, touch screenshot and Gallery selection before and after reload. Check that the top still plays the intro and that manual scrolling during loading takes precedence.
- [ ] At 80% of Scenes, resize from 1440 × 900 to 1440 × 800 and back. Expect scrollY to move from 18,180 to 16,160 and back. Repeat in other pins, gaps and near the page end. Check a rapid resize across breakpoints, rotation and a small touch toolbar resize. Wheel input during resize must cancel the pending correction.
- [ ] In Scenes, verify desktop scroll crossfades and touch swipes separately. Check the two side hints on compact touch screens, both loop boundaries, vertical scrolling over the image and selection after rotation. Verify that no page counter or arrows appear.
- [ ] Check autoplay, thumbnail selection, horizontal swipes and vertical page scrolling over the carousel. For responsive changes, test both axes around 576–577 and 768–770 px.
- [ ] Wait more than three seconds on Hero and confirm Gallery still starts with slide 1. Let it advance, return to Scenes and verify the index stays fixed. Re-enter Gallery and check for a fresh three-second interval. Showing a hidden tab or ending a drag must never restart autoplay offscreen. Verify hover, focus and reduced motion pauses.
- [ ] Resize during a swipe and a thumbnail transition. Check that the selected slide and its thumbnail are centered after settling. Repeat the [height-only mutation check](audit.md#gallery-resize-implemented) when changing Splide or its resize behavior.
- [ ] With an empty cache, filter Network by `img/renders/`. Check for zero initial requests on Hero, 27 desktop screenshots on approach and seven initial gallery renders. Confirm hidden thumbnails stay unloaded during normal navigation. Try wrapping from the last slide to the first, then leave and revisit the gallery.
- [ ] On touch, count distinct `bNN.webp` files separately. Expect 1, 27, 2, 26 and 3 when starting at screenshot 1. Swipe to 27 and back. Only 25 should be added. Rotate and reload on screenshot 4 and check that the new page requests 2–6. Switch to mouse and check the full desktop stack.
- [ ] Abort the first `b01.webp` request, return invalid image bytes for `r01.webp` and delay another slide during rotation. Check originals and clones after one retry. Block both attempts for `r02.webp` and verify the matching thumbnail fallback. Block all thumbnails and confirm numbered slots remain clickable without loading all full renders. On compact screens a failed full render may request its own thumbnail.
- [ ] Check Console for errors and Network for scripts, fonts, images and the video selected by the browser.
- [ ] From the repository root, run `git diff --check` and `git status --short`. Compare source and output changes.

## Before publishing

Run `npm test` from `_PROJECT/` after regenerating affected files. Review any unexpected changes to tracked output. Keep the [automated checks](testing.md) aligned with intentional changes to render counts, pin durations, frame mappings and responsive layouts.

**Icons and manifest.** Keep icon and manifest URLs relative so the same build works at `/` and `/_q35/`. The `icons:build` task copies the files from the root of `SRC/`. Update `path.src.icons` if you introduce a new filename pattern. Verify the manifest icon dimensions and check that its start URL and scope resolve inside the deployment directory.

**Filename case.** Keep the logo filenames lowercase in both `SRC/img/` and `BUILD/img/`. On Windows, use an intermediate name with `git mv` to record a case-only rename. Compare the Git index with HTML from the repository root.

```powershell
git ls-files -- "_PROJECT/BUILD/img/l-*.svg"
Select-String -Path _PROJECT/BUILD/index.html -Pattern 'img/l-'
```
