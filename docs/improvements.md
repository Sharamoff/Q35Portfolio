# Mobile and animation recommendations

[Project guide](README.md) · [Current behavior](architecture.md)

These are proposals based on source review. Reproduce the issue on a real phone before changing the site.

## 1. Stabilize the background first

In [the layout](../_PROJECT/SRC/style/_grid.scss), section height follows `100dvh`. The `100svh` minimum only sets a floor. When browser controls move, the section changes size and `cover` can rescale or crop the background. The gallery also uses `100dvh`, and the short-screen Hero title uses `25dvh`. See [viewport units](https://web.dev/blog/viewport-units).

For a first experiment, keep each full-bleed pinned section at a stable large viewport height and place essential content in a smaller safe area. Move the current centering and padding to an inner wrapper. Keep the existing per-section background on the outer section. Apply this only to the phone layout, including landscape.

```scss
// Prototype inside the phone layout. Add the wrapper in HTML first.
section {
  height: 100vh;
  height: 100lvh;
}

.screen-content {
  position: relative;
  width: 100%;
  height: 100svh;
  padding-block: env(safe-area-inset-top) env(safe-area-inset-bottom);
}
```

The bottom of the outer layer may sit behind browser controls. Keep controls and important text inside the wrapper. Replace the nested gallery height with 100% of a definite-height parent and anchor the Hero title within the wrapper. Check the crop of each background independently. The content can look slightly high with the toolbar hidden. For short screens where Hero text overflows, let it flow naturally and remove its pin. Avoid clipping text to preserve a fixed height.

## 2. Keep scrolling predictable

- In [the animation script](../_PROJECT/SRC/js/gsap-animation.js), test `ScrollTrigger.config({ ignoreMobileResize: true })` after stabilizing CSS. This skips some vertical refreshes on touch-only devices and can leave stale trigger positions. Recheck after rotation and call `ScrollTrigger.refresh()` once after a genuine layout change settles if needed. See [ScrollTrigger configuration](https://gsap.com/docs/v3/Plugins/ScrollTrigger/static.config%28%29/).
- In [the carousel script](../_PROJECT/SRC/js/function.js), avoid calling `main.refresh()` for every toolbar resize. Compare the actual carousel dimensions and thumbnail visibility first. Keep native vertical scrolling, horizontal dragging and pinch zoom available. Test `touch-action: pan-y pinch-zoom` on the existing carousel selectors.
- Keep native scrolling for the first iteration. [ScrollTrigger.normalizeScroll](https://gsap.com/docs/v3/Plugins/ScrollTrigger/static.normalizeScroll%28%29/) changes input handling and cannot reliably freeze browser controls in portrait iOS Safari.

## 3. Simplify the animation lifecycle

Use one [gsap.matchMedia](https://gsap.com/docs/v3/GSAP/gsap.matchMedia%28%29/) setup for all four sections. Separate layout size, coarse pointer input and reduced motion. Create timelines inside the matching context so GSAP can revert them on changes. Clean up custom listeners and pending animation frames explicitly. Register triggers in document order without waiting for the intro to finish. Test direct reloads in the middle of the page.

Use a linear frame tween with `ease: "none"`, a single scrub smoothing setting and a rounded frame check before seeking. Remove the perpetual video loop once equivalent seeking works. Compare rapid forward and reverse seeks on both video formats.

On phones, try keeping Stage pinned, letting Hero and Gallery flow normally, and presenting the 27 screenshots as a manually controlled sequence. The current four pins add approximately 23 viewport heights of scrolling. For reduced motion, show text immediately, provide native video controls, allow manual slide navigation and disable autoplay.

[WOW.js](https://wowjs.uk/docs.html) triggers CSS entrance effects. Existing ScrollTrigger callbacks already cover this use case. Keep one animation system to avoid competing visibility and transform changes.

## 4. Verify on devices

1. On iOS Safari and Android Chrome, compare the current site, the CSS change alone and then the resize changes. Use both portrait and landscape.
2. While pinned, slowly hide and reveal the toolbar. Compare a fixed detail in the background with the top edge of the section. A change in that distance indicates recropping. If the entire section moves, inspect the pin position and refresh timing.
3. Rotate midway through Stage, reverse direction, then enter Gallery. Check for skipped frames, blank strips, clipped controls, unwanted slide resets and blocked vertical gestures.
4. Record a performance trace while idle after leaving Stage. Confirm the video loop stops. Check that the gallery only refreshes when its layout changes.

## 5. Build maintenance

Add a Gulp task for root icons and the manifest, align logo filename case, and update the clean task to the promise-based rimraf API. Verify in an empty temporary output directory. Choose a single source for the GSAP version and keep ScrollTrigger aligned with it.
