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
| Update GSAP | Run `npm install --save-exact gsap@<version>` from `_PROJECT/`. Use the same version in both cdnjs URLs in `SRC/index.html`, rebuild HTML and verify `gsap.version` and `ScrollTrigger.version` in the browser. ScrollTrigger ships with GSAP. |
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
- [ ] Scroll to the bottom and back. Check the text sequence, first and last video frames, Blender transitions and gallery entrance.
- [ ] In Scenes, verify desktop scroll crossfades and touch swipes separately. Test the counter, both buttons, wraparound, vertical scrolling over the image and selection after rotation. Keep the controls outside the `.scenes-slide` image list.
- [ ] Check autoplay, thumbnail selection, horizontal swipes and vertical page scrolling over the carousel. For responsive changes, test both axes around 576–577 and 768–770 px.
- [ ] With an empty cache, filter Network by `img/renders/`. Check for zero initial requests, 27 scene images on approach and seven initial gallery renders. Confirm hidden thumbnails stay unloaded. Try wrapping from the last slide to the first, then leave and revisit the gallery.
- [ ] Check Console for errors and Network for scripts, fonts, images and the video selected by the browser.
- [ ] From the repository root, run `git diff --check` and `git status --short`. Compare source and output changes.

## Before publishing

**Icons and manifest.** Keep icon and manifest URLs relative so the same build works at `/` and `/_q35/`. The `icons:build` task copies the files from the root of `SRC/`. Update `path.src.icons` if you introduce a new filename pattern. Verify the manifest icon dimensions and check that its start URL and scope resolve inside the deployment directory.

**Filename case.** Keep the logo filenames lowercase in both `SRC/img/` and `BUILD/img/`. On Windows, use an intermediate name with `git mv` to record a case-only rename. Compare the Git index with HTML from the repository root.

```powershell
git ls-files -- "_PROJECT/BUILD/img/l-*.svg"
Select-String -Path _PROJECT/BUILD/index.html -Pattern 'img/l-'
```
