# Mobile and animation recommendations

[Project guide](README.md) · [Current behavior](architecture.md)

Stable backgrounds, the shared animation lifecycle, on-demand video seeking and [touch navigation in Scenes](architecture.md#blender-screenshots-and-gallery) are implemented. Other changes below are proposals.

## 1. Stable mobile backgrounds (implemented)

The [layout](../_PROJECT/SRC/style/_grid.scss) uses a large viewport height for the background and a small viewport height for essential content on coarse pointers without hover. See [viewport units](https://web.dev/blog/viewport-units). The initial desktop rules remain the fallback.

The [animation script](../_PROJECT/SRC/js/gsap-animation.js) enables `ignoreMobileResize` under the same conditions. This skips small vertical refreshes on touch-only devices. Check trigger positions after rotating a device. See [ScrollTrigger configuration](https://gsap.com/docs/v3/Plugins/ScrollTrigger/static.config%28%29/).

## 2. Further scroll improvements

- In [the carousel script](../_PROJECT/SRC/js/function.js), avoid calling `main.refresh()` for every toolbar resize. Compare the actual carousel dimensions and thumbnail visibility first. Keep native vertical scrolling, horizontal dragging and pinch zoom available. Test `touch-action: pan-y pinch-zoom` on the existing carousel selectors.
- Keep native scrolling for the first iteration. [ScrollTrigger.normalizeScroll](https://gsap.com/docs/v3/Plugins/ScrollTrigger/static.normalizeScroll%28%29/) changes input handling and cannot reliably freeze browser controls in portrait iOS Safari.

## 3. Simplify the animation lifecycle

All four sections now share one [gsap.matchMedia](https://gsap.com/docs/v3/GSAP/gsap.matchMedia%28%29/) setup. It tracks layout size, portrait title placement and coarse pointer input independently. The intro still finishes before the pinned timelines start. Test direct reloads in the middle of the page before changing intro timing.

Stage now uses [on-demand video seeking](architecture.md#video-seeking) with the existing damping values. When replacing the video, compare rapid forward and reverse seeks on both formats and check that the loop stops at rest.

The four pins add approximately 23 viewport heights of scrolling on desktop and 17 on touch devices. On phones, consider letting Hero and Gallery flow normally. For reduced motion, show text immediately, provide native video controls and disable autoplay.

[WOW.js](https://wowjs.uk/docs.html) triggers CSS entrance effects. Existing ScrollTrigger callbacks already cover this use case. Keep one animation system to avoid competing visibility and transform changes.

## 4. Verify on devices

1. On iOS Safari and Android Chrome, compare the previous build with the current one. Use both portrait and landscape.
2. While pinned, slowly hide and reveal the toolbar. Compare a fixed detail in the background with the top edge of the section. A change in that distance indicates recropping. If the entire section moves, inspect the pin position and refresh timing.
3. Rotate midway through Stage, reverse direction, then enter Gallery. Check for skipped frames, blank strips, clipped controls, unwanted slide resets and blocked vertical gestures.
4. Record a performance trace while idle after leaving Stage. Confirm the video loop stops. Check that the gallery only refreshes when its layout changes.

## 5. Build maintenance

The [build tasks](README.md#gulp-tasks) now copy root icons and the manifest, and cleanup uses the promise-based rimraf API. Logo filenames match the lowercase HTML paths in Git. The npm and CDN versions of GSAP and ScrollTrigger match. Follow the [update rules](rules.md#related-changes) for future upgrades.
