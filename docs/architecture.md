# Q35 page architecture

[Project guide](README.md) · [Editing rules](rules.md)

[`SRC/index.html`](../_PROJECT/SRC/index.html) defines the page and section order. [`gsap-animation.js`](../_PROJECT/SRC/js/gsap-animation.js) controls scroll animation. [`function.js`](../_PROJECT/SRC/js/function.js) controls the render gallery.

## Four pinned sections

The 1.5-second title animation calls `initHeroScene()` on completion. Each initializer creates its timeline and calls the next initializer. All four sections use `start: "top top"` and `pin: true`. The relative `end` value sets the scroll distance from the start of each pin.

| Section and initializer | `end` | Background in `SRC/img/` | Behavior |
| --- | --- | --- | --- |
| `.hero-screen` · `initHeroScene` | `+=500%` | `bkq35-1.webp` | The title moves up. The overview, challenge, solution, tools and video container appear in order. |
| `.stage-screen` · `initStageScene` | `+=600%` | `bkq35-2.webp` | Scrolling seeks forward and backward through the video. The container fades out at the end. |
| `.scenes-screen` · `initScenesScene` | `+=900%` | `bkq35-4.webp` | The title appears, followed by 27 Blender screenshots. |
| `.gallery-screen` · `initGalleryScene` | `+=300%` | `bkq35-3.webp` | The title and Splide carousel appear with 59 renders. |

## Video seeking

The `#q35video` element lists two [sources](../_PROJECT/SRC/animation/) in order of preference, `q35.webm` (VP9) and `q35.mp4` (H.264). Both are 800 × 800 pixels and run for 15 seconds at 30 fps.

The script pauses playback and maps animation progress to frames 0–449. A continuous `requestAnimationFrame` loop smooths the transition and sets `currentTime` to `frame / fps` whenever the rounded frame changes. On small screens the script multiplies progress by 1.2 and caps it at 1, reaching the final frame earlier.

## Blender screenshots and gallery

All three sequences live in [`SRC/img/renders/`](../_PROJECT/SRC/img/renders/). HTML determines the display order.

| Files | Element | Transition |
| --- | --- | --- |
| `b01.webp` … `b27.webp` | `.scenes-slide` | GSAP crossfades adjacent screenshots as the user scrolls. |
| `r01.webp` … `r59.webp` | `.gallery-splide__main` | Splide advances every three seconds or responds to dragging. |
| `_r01.webp` … `_r59.webp` | `.gallery-splide__thumbs` | `main.sync(thumbs)` pairs the two lists by index. |

In Scenes, `slideHoldDuration` sets the pause between transitions. The hardcoded `sceneIntroTimingScale = 27` controls the share of scroll time spent introducing the title and container. The script reads the slide count separately from the DOM.

In Gallery, GSAP reveals the container. The handlers in `function.js` manage autoplay during dragging and tab visibility changes, then refresh the carousel on window resize.

## Styles and viewport conditions

[`main.scss`](../_PROJECT/SRC/style/main.scss) imports the [reset](../_PROJECT/SRC/style/_normalize.scss), [variables](../_PROJECT/SRC/style/_variables.scss), [fonts](../_PROJECT/SRC/style/_fonts.scss) and [layout](../_PROJECT/SRC/style/_grid.scss) in that order. Sections use `height: 100dvh`, `min-height: 100svh` and `overflow: hidden`. Long text can be clipped on short screens.

| File | Condition | Effect |
| --- | --- | --- |
| `gsap-animation.js` | Width or height ≤ 576 px | Hero and Stage read this once at load. Scenes and Gallery respond through `ScrollTrigger.matchMedia`. |
| `gsap-animation.js` | Portrait and width ≤ 768 px | Scenes and Gallery titles move to the top edge. |
| `_grid.scss` | Width or height ≤ 769 px | Thumbnails and the bottom scroll indicator disappear. Side hints appear in the gallery. |
| `function.js` | Width ≥ 577 px and height ≥ 769 px | On resize, the script also refreshes thumbnails and restores the current index. |

## Network dependencies

HTML loads GSAP 3.12.5 and ScrollTrigger 3.12.5 from cdnjs, Splide 4.1.4 from jsDelivr, then both local scripts. Splide CSS comes from jsDelivr. Google Fonts provides Nunito and League Gothic.

Although `package.json` declares `gsap@^3.13.0`, Gulp does not bundle it. HTML script URLs determine the versions used in the browser. If only the title and background appear, check script requests in Network and errors in Console.
