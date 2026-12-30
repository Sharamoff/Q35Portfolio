# Q35 page architecture

[Project guide](README.md) · [Editing rules](rules.md)

[`SRC/index.html`](../_PROJECT/SRC/index.html) defines the page and section order. [`gsap-animation.js`](../_PROJECT/SRC/js/gsap-animation.js) controls scroll animation. [`function.js`](../_PROJECT/SRC/js/function.js) controls the render gallery.

## Four pinned sections

On a fresh visit or reload at the top, the 1.5-second title animation runs once. On completion, `initResponsiveScenes()` registers a single `gsap.matchMedia()` context and builds the four timelines in document order. All four sections use `start: "top top"` and `pin: true`. The relative `end` value sets the scroll distance from the start of each pin.

The resize handler keeps the last measured pin boundaries and scroll offset. Before a layout resize or media query teardown, it records the current pin or gap and the fraction traveled through it. The first snapshot survives repeated resize events and temporary scroll clamping. After ScrollTrigger refreshes all pins, the page maps that fraction onto the new bounds using the same logic as reload recovery. No extra refresh is requested. Wheel, pointer, touch or keyboard input cancels a pending correction.

On touch layouts with stable viewport units, small height-only changes follow ScrollTrigger's mobile toolbar exemption. A media query change still captures the view during cleanup, cancels the previous video frame loop and rebuilds the pinned timelines.

| Section and initializer | `end` | Background in `SRC/img/` | Behavior |
| --- | --- | --- | --- |
| `.hero-screen` · `initHeroScene` | `+=500%` | `bkq35-1.webp` | The title moves up. The overview, challenge, solution, tools and video container appear in order. |
| `.stage-screen` · `initStageScene` | `+=600%` | `bkq35-2.webp` | Scrolling seeks forward and backward through the video. The container fades out at the end. |
| `.scenes-screen` · `initScenesScene` | `+=900%` desktop, `+=300%` touch | `bkq35-4.webp` | The title appears, followed by 27 Blender screenshots. |
| `.gallery-screen` · `initGalleryScene` | `+=300%` | `bkq35-3.webp` | The title and Splide carousel appear with 59 renders. |

## Reload recovery

On `pagehide`, the page saves the current scroll segment, its fractional progress and both carousel indices in tab-scoped session storage. The segment boundaries are the starts and ends of the pins, including the gaps between them. The key includes the path and query string. A top-of-page exit clears the record.

Only a reload consumes the saved position for restoration. The page initializes Splide and the four pins without waiting for the intro, refreshes the trigger bounds and maps the saved fraction onto the new layout. Stage seeks directly to the target frame during restoration. A check after `pageshow` corrects native pixel restoration if the viewport changed. Pointer, touch, wheel or keyboard input cancels this late correction. Normal visits and history navigation use the regular entry path. When storage is unavailable, the page still runs but cannot save a reload position.

## Video seeking

The `#q35video` element lists two [sources](../_PROJECT/SRC/animation/) in order of preference, `q35.webm` (VP9) and `q35.mp4` (H.264). Both are 800 × 800 pixels and run for 15 seconds at 30 fps.

HTML starts with `preload="metadata"` to let the browser prepare the media before a fast jump to Stage. The first positive scroll offset switches the hint to `auto` and removes the listener, even during the title intro. Chrome can suspend buffering after metadata, so this handler seeks to zero once if metadata is available, the video is still at zero and no seek is pending. A saved reload view or an existing positive offset enables `auto` immediately without that seek. Browsers decide how much data to buffer.

The script pauses playback and maps animation progress to frames 0–449. On small screens it multiplies progress by 1.2 and caps it at 1, reaching the final frame earlier.

Stage schedules at most one video `requestAnimationFrame` callback at a time. Each step closes 12% of the remaining distance on desktop or 16% on small screens. The script sets `currentTime` to `frame / fps` only when the rounded frame changes. It stops scheduling once the rounded target is reached and resumes on demand. A tolerance of 0.001 frames prevents endless updates at half-frame boundaries. Changing breakpoints cancels the pending callback and starts the new calculation from the current video time.

## Blender screenshots and gallery

All three sequences live in [`SRC/img/renders/`](../_PROJECT/SRC/img/renders/). HTML determines the display order.

| Files | Element | Transition |
| --- | --- | --- |
| `b01.webp` … `b27.webp` | `.scenes-slide` | Desktop scrolling or touch navigation selects the screenshot. |
| `r01.webp` … `r59.webp` | `.gallery-splide__main` | Splide advances every three seconds or responds to dragging. |
| `_r01.webp` … `_r59.webp` | `.gallery-splide__thumbs` | `main.sync(thumbs)` pairs the two lists by index. |

On desktop, `slideHoldDuration` sets the pause between transitions. The desktop `sceneIntroTimingScale` of 27 controls the share of scroll time spent introducing the title and container. The script reads the slide count separately from the DOM.

Scenes uses the carousel at widths up to 577 CSS pixels regardless of input reporting. It also uses the carousel for a coarse primary pointer or a touch-capable device in the small GSAP layout (width or height up to 576 px). A phone with a pen can report hover capability. Hover does not disable swipe navigation. A short, wide mouse-only desktop keeps scroll-controlled crossfades.

GSAP reveals the title and frame, then holds the frame for manual navigation. Scenes uses the same Splide loop, drag settings and 650 ms horizontal transition as Gallery. Swipe left for the next screenshot or right for the previous one. The list wraps in both directions. The side hints follow Gallery’s compact layout threshold. Scenes has no autoplay, page counter or navigation buttons. Vertical scrolling remains native.

Load `function.js` before `gsap-animation.js` so both sections can use `createLoopCarousel`. Only the touch layout wraps the original images in a Splide track. Cleanup saves the index on `.scenes-slides`, destroys the carousel and restores the original image order before GSAP builds the next layout. The desktop crossfade also serves as a fallback if Splide is unavailable.

Gallery mounts with Splide autoplay paused. A separate IntersectionObserver watches the main carousel with no preload margin. GSAP signals `galleryvisibility` when the carousel starts appearing or becomes transparent again. This keeps autoplay off during the title intro. Without IntersectionObserver, the GSAP reveal still gates autoplay.

The shared handler in `function.js` also pauses autoplay when the tab is hidden, reduced motion is requested, the main carousel is dragged or focused, or a hover-capable pointer rests over it. Once all pause conditions clear, the selected slide gets a fresh three-second interval. A fresh visit starts on slide 1. Reload recovery keeps the saved selection.

Splide handles window resizing, checks the dimensions of each carousel and repositions the tracks. Its clone manager can rebuild the thumbnail list when a wider track needs more slides. The existing `main.sync(thumbs)` keeps the selected index aligned. The thumbnail media query only controls deferred image loading.

### Deferred image loading

The 145 WebP elements use `data-src` and asynchronous decoding. [The image loader](../_PROJECT/SRC/js/function.js) observes each section with a margin of 90% of the initial viewport height. Without IntersectionObserver, it treats both sections as nearby.

- Near Scenes, the touch carousel requests the selected screenshot first and two neighbors on each side, wrapping at both ends. Splide's `mounted` and `move` events publish the zero-based destination index through `scenechange` on `.scenes-slides`. The loader uses the original image order without clones. It keeps previous downloads available for reverse swipes. Rotation and reload use the selected index.
- The desktop crossfade sends `scenechange` with a null detail. This requests all 27 screenshots when nearby, including after switching from touch to mouse. The loader waits for the layout decision before requesting anything.
- Gallery requests the destination first and keeps three neighbors ready on each side, wrapping around the ends. Splide clones use the same source as their originals. Loaded images remain available for reverse navigation. Autoplay stops initiating new requests while the section is far away.
- The 59 thumbnails load together only when the gallery is nearby and the thumbnail strip is visible. Resizing into a larger layout triggers the same check. The compact gallery reserves its square before the first image arrives.

#### Image recovery

The loader decodes each requested WebP offscreen before assigning it to the current originals and Splide clones. Each source shares one promise per page visit. A failed request or decode gets one retry after 400 ms with `?retry=1`. If the browser reports that it is offline, the retry waits for the online event. A resize can replace clones, so the loader finds the current copies by `data-src` when the result arrives.

After 150 ms, a pending screenshot or main slide can display an available image from the same section as a labeled preview. Its original URL stays in `data-src` until the replacement is ready. A permanently missing Gallery render falls back to its own thumbnail, even on compact layouts. A missing thumbnail shows its number until the corresponding full render loads through normal navigation. This avoids starting all 59 large downloads. If neither version loads, the preview remains when available. With no decoded images in the section, there is no image to substitute.

## Styles and viewport conditions

[`main.scss`](../_PROJECT/SRC/style/main.scss) imports the [reset](../_PROJECT/SRC/style/_normalize.scss), [variables](../_PROJECT/SRC/style/_variables.scss), [fonts](../_PROJECT/SRC/style/_fonts.scss) and [layout](../_PROJECT/SRC/style/_grid.scss) in that order. Sections use `height: 100dvh`, `min-height: 100svh` and `overflow: hidden`.

Hero measures the tools block against the available text area after fonts and images load and when the area resizes. Layout offsets exclude GSAP transforms. If the original layout fits, it stays unchanged. Otherwise `fitHero()` tries smaller gaps, compact typography and finally two columns in landscape. On exceptionally short screens, the overview moves out while Solution and Tools appear. This motion shares the existing timeline and reverses with scroll.

Stage and Scenes cap frame width using the small viewport height, section border and frame aspect ratio. Gallery reserves 155 px for thumbnails, gap, padding and border when thumbnails are visible. Compact layouts omit that allowance. Keep these limits in sync with the underlying spacing.

Before first paint, a small script in the HTML head sets `--screen-height` from `screen.height` in CSS pixels on full-width touch displays. Toolbar-only changes leave this value untouched. Rotation updates it. Narrower windows fall back to `100lvh`.

On coarse pointers, phone widths and short touch layouts with viewport unit support, the larger of that screen height and `100lvh` sets both section height and minimum height. The minimum keeps ScrollTrigger's inline pin dimensions from shrinking the background. Hero and Stage use the small viewport for essential content. ScrollTrigger still skips minor height-only refreshes on touch-only devices.

The resting center of Scenes and Gallery follows half the visible viewport height (`50dvh`). A relative CSS offset leaves GSAP's entrance transform intact. The Gallery trigger ID supplies the `.pin-spacer-gallery` selector. Its content box uses the visible height and preserves the pin spacing as padding, so the background cannot add a final scroll past the centered slide.

| File | Condition | Effect |
| --- | --- | --- |
| `gsap-animation.js` | Width or height ≤ 576 px | All four sections use direct scrubbing. Stage uses mobile damping and accelerated seeking. Larger layouts use scrub values of 0.6 for Hero and 1 for Scenes and Gallery. |
| `gsap-animation.js` | Portrait and width ≤ 768 px | Scenes and Gallery titles move to the top edge. |
| `_grid.scss` | Width or height ≤ 769 px | Thumbnails and the bottom scroll indicator disappear. Side hints appear in the gallery. |
| `function.js` | Width and height both > 769 px | The script loads thumbnails when Gallery is nearby and the strip is visible. |

## Network dependencies

HTML loads GSAP 3.15.1, ScrollTrigger 3.15.1 and Splide 4.1.4 from the local `vendor/` directory, followed by `js/function.js` and `js/gsap-animation.js`. Splide CSS follows `css/main.css` to preserve the cascade.

Gulp copies the Google Fonts WOFF2 files and OFL notices from `SRC/fonts/` to `BUILD/fonts/`. The [font declarations](../_PROJECT/SRC/style/_font-faces.scss) preserve Nunito v32 (normal and italic, weights 200–1000), League Gothic v13 (normal, 400), the original Unicode ranges and `font-display: swap`. HTML preloads only the two upright Latin subsets. The browser requests other subsets as needed. Neither the build nor the page contacts Google Fonts.

The [Gulp configuration](../_PROJECT/gulpfile.js) copies the published files without re-minifying them. ScrollTrigger ships with GSAP. After an npm dependency change, run `npx gulp vendor:build` or the full build. The watcher only monitors project sources. Deploy `BUILD/vendor/` together with the HTML.
