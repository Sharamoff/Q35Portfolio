# Q35 page architecture

[Project guide](README.md) · [Editing rules](rules.md)

[`SRC/index.html`](../_PROJECT/SRC/index.html) defines the page and section order. [`gsap-animation.js`](../_PROJECT/SRC/js/gsap-animation.js) controls scroll animation. [`function.js`](../_PROJECT/SRC/js/function.js) controls the render gallery.

## Four pinned sections

The 1.5-second title animation runs once. On completion, `initResponsiveScenes()` registers a single `gsap.matchMedia()` context and builds the four timelines in document order. All four sections use `start: "top top"` and `pin: true`. The relative `end` value sets the scroll distance from the start of each pin.

On a media query change, GSAP reverts the pinned timelines. The cleanup callback cancels the previous video frame loop. Removing pins temporarily shortens the page, so the script records scroll progress relative to the final gallery trigger and restores it on the next animation frame. Scroll events during resize are ignored for that frame to avoid recording a browser adjustment.

| Section and initializer | `end` | Background in `SRC/img/` | Behavior |
| --- | --- | --- | --- |
| `.hero-screen` · `initHeroScene` | `+=500%` | `bkq35-1.webp` | The title moves up. The overview, challenge, solution, tools and video container appear in order. |
| `.stage-screen` · `initStageScene` | `+=600%` | `bkq35-2.webp` | Scrolling seeks forward and backward through the video. The container fades out at the end. |
| `.scenes-screen` · `initScenesScene` | `+=900%` desktop, `+=300%` touch | `bkq35-4.webp` | The title appears, followed by 27 Blender screenshots. |
| `.gallery-screen` · `initGalleryScene` | `+=300%` | `bkq35-3.webp` | The title and Splide carousel appear with 59 renders. |

## Video seeking

The `#q35video` element lists two [sources](../_PROJECT/SRC/animation/) in order of preference, `q35.webm` (VP9) and `q35.mp4` (H.264). Both are 800 × 800 pixels and run for 15 seconds at 30 fps.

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

On devices matching `(hover: none) and (pointer: coarse)`, GSAP reveals the title and frame, then holds the frame for manual navigation. Swipe left for the next screenshot or right for the previous one. A swipe must travel at least 32 CSS pixels horizontally and exceed 1.5 times its vertical distance. The arrow buttons offer the same looping navigation. Vertical scrolling remains native and moves toward Gallery or Stage.

The selected index lives on `.scenes-slides` and survives responsive rebuilds. The cleanup callback removes the gesture and button handlers. CSS crossfades screenshots over 300 ms and skips the fade for reduced motion.

In Gallery, GSAP reveals the container. The handlers in `function.js` manage autoplay during dragging and tab visibility changes, then refresh the carousel on window resize.

### Deferred image loading

The 145 WebP elements use `data-src` and asynchronous decoding. [The image loader](../_PROJECT/SRC/js/function.js) observes each section with a margin of 90% of the initial viewport height. Without IntersectionObserver, it treats both sections as nearby.

- Scenes requests all 27 screenshots together on first approach. The slides overlap and switch rapidly, so loading by individual element visibility would not predict the next crossfade.
- Gallery requests the destination first and keeps three neighbors ready on each side, wrapping around the ends. Splide clones use the same source as their originals. Loaded images remain available for reverse navigation. Autoplay stops initiating new requests while the section is far away.
- The 59 thumbnails load together only when the gallery is nearby and the thumbnail strip is visible. Resizing into a larger layout triggers the same check. The compact gallery reserves its square before the first image arrives.

## Styles and viewport conditions

[`main.scss`](../_PROJECT/SRC/style/main.scss) imports the [reset](../_PROJECT/SRC/style/_normalize.scss), [variables](../_PROJECT/SRC/style/_variables.scss), [fonts](../_PROJECT/SRC/style/_fonts.scss) and [layout](../_PROJECT/SRC/style/_grid.scss) in that order. Sections use `height: 100dvh`, `min-height: 100svh` and `overflow: hidden`. Long text can be clipped on short screens.

On devices matching `(hover: none) and (pointer: coarse)` with support for both viewport units, sections override the default height with `100lvh` to stabilize the background crop. Stage and Scenes reserve the difference between the large and small viewport heights as bottom padding. Hero positions its title relative to the small viewport. The compact gallery uses `100svh`. ScrollTrigger skips minor height-only refreshes on touch-only devices in this mode.

| File | Condition | Effect |
| --- | --- | --- |
| `gsap-animation.js` | Width or height ≤ 576 px | All four sections use direct scrubbing. Stage uses mobile damping and accelerated seeking. Larger layouts use scrub values of 0.6 for Hero and 1 for Scenes and Gallery. |
| `gsap-animation.js` | Portrait and width ≤ 768 px | Scenes and Gallery titles move to the top edge. |
| `_grid.scss` | Width or height ≤ 769 px | Thumbnails and the bottom scroll indicator disappear. Side hints appear in the gallery. |
| `function.js` | Width and height both > 769 px | The script loads nearby gallery thumbnails and restores their current index on resize. |

## Network dependencies

HTML loads GSAP 3.15.1 and ScrollTrigger 3.15.1 from cdnjs, Splide 4.1.4 from jsDelivr, then both local scripts. Splide CSS comes from jsDelivr. Google Fonts provides Nunito and League Gothic.

The exact npm dependency `gsap@3.15.1` includes ScrollTrigger. Gulp does not bundle these libraries. The browser loads the matching cdnjs scripts in order, GSAP first and ScrollTrigger second. If only the title and background appear, check script requests in Network and errors in Console.
