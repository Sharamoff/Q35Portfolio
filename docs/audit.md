# Q35 post-change audit

[Project guide](README.md) · [Current behavior](architecture.md) · [Regression checklist](rules.md)

## Current working tree after local fonts and libraries

The local build contains 195 files (38.43 MB, decimal), including both video formats. The clean build and rebuild passed. Chrome loaded two Latin font files with external requests blocked. Text measurements and sampled timeline states matched the Google Fonts version at 1440 × 900, 1280 × 800, 430 × 932 and 844 × 390. Keep the existing typography, GSAP timeline durations, scrub settings, video damping and Splide transitions as the baseline.

### Resize recovery (implemented)

Previously, resizing from 1440 × 900 to 1440 × 800 left scrollY at 18,180 px, moving the page from 80% of Scenes into the gap before Gallery. The [responsive setup](../_PROJECT/SRC/js/gsap-animation.js) now restores 16,160 px at the smaller height and 18,180 px on return. Chrome checks covered all pins and gaps, rapid resize across breakpoints, reload, wheel cancellation, a small touch height change and emulated rotations from 430 × 932 and 820 × 1180. Measured positions after restoration were within one CSS pixel of the target.

### Image recovery (implemented)

Previously a single failed request left the first screenshot blank. Chrome checks of the [recovery path](architecture.md#image-recovery) covered an aborted request, corrupt WebP bytes, delayed responses during rotation, persistent 404s and simulated offline recovery. Each failed source used at most two attempts across clones and section revisits. With all thumbnails blocked, Gallery requested eight main renders during the initial observation including autoplay. Selecting slot 07 replaced its number with the matching full render. Emulated touch navigation wrapped from screenshot 1 to 27 and back.

### Gallery resize (implemented)

In Chrome, observe direct child-list mutations on each Gallery `.splide__list` while reducing viewport height by 5 px five times at 200 ms intervals. Removing the extra window resize handler reduced main list mutations from 40 to zero at 1440 × 900, 430 × 932 and 844 × 390. Desktop thumbnail mutations dropped from 220 to zero. These counts measure DOM changes, not frame rate. Splide still adjusted the desktop square from 745 to 720 px and the landscape square from 390 to 365 px. The portrait square stayed at 430 px.

The selected slide stayed centered after changes across 769–770 px, a thumbnail click during resize, a loop from slide 1 to 59 and emulated swipes during height changes. Wider tracks may legitimately add thumbnail clones. Hidden thumbnail mounting is unchanged.

### Gallery autoplay (implemented)

In Chrome at 1440 × 900 and emulated touch at 430 × 932, Splide emitted zero `autoplay:playing` events on Hero and during the Gallery title. The visible carousel advanced from slide 1 to 2. Returning to Scenes for more than three seconds left the event count and index unchanged. Re-entry and reload retained slide 2. Separate checks covered hover, keyboard focus, a touch swipe, rotation, reduced motion and simulated tab visibility changes. These measurements cover the autoplay timer only.

### Touch Scenes loading (implemented)

Chrome touch emulation at 430 × 932 and 844 × 390 requested five distinct screenshots on first approach. The files for 1, 27, 2, 26 and 3 total 722,814 bytes compared with 3,946,408 bytes for the desktop sequence, a reduction of 81.7% in initial screenshot file size. This excludes Gallery, transfer overhead and retries. Swiping to 27 added only screenshot 25. Returning to 1 reused the existing files. Rotation retained screenshot 4 and reload requested 4, 3, 5, 2 and 6. Switching to mouse loaded the remaining desktop screenshots.

### Video startup (implemented)

With a cold local HTTP page in Chrome at 1440 × 900 and 430 × 932, media bytes reported by DevTools during the first 4.2 seconds after DOMContentLoaded fell from 12.45 MB to 1.05 MB without scrolling. The local server wrote 15.20 MB before and 3.67–3.80 MB after. The first scroll advanced the WebM buffer from 0.92 to 11.99 seconds within 950 ms. This defers traffic until interaction. Total transfer depends on the browser and range requests.

With 850 ms added to each media response, jumping directly to 50% of Stage took about 2.64 seconds to complete the WebM seek with `none` and 0.88 seconds with the final [metadata strategy](architecture.md#video-seeking). A forced MP4 run in touch emulation reached its target in 1.48 seconds. Both formats reached the expected time after reversing and reloading. These individual samples measure seek completion, not display frame rate. Verify physical devices and production hosting separately.

### Release checks

Automate the cases above and check four pins, reload progress, image errors and local asset URLs after a clean build. Test the one-pixel differences between SCSS (577 and 769 px) and GSAP (576 and 768 px) before aligning any thresholds. Keep the current layout where it fits. Check pinch zoom over Gallery, which uses `pan-y` while touch Scenes also allows pinch zoom. Add a readable fallback for missing scripts, meaningful primary image descriptions and a separate reduced-motion path. Verify production caching and range responses on the deployed host before drawing hosting conclusions.

The current tests used desktop Chrome and touch emulation. Real browser chrome, battery use and physical-device decoding remain unmeasured. See [device checks](improvements.md#4-verify-on-devices).

## Historical baseline

The following sections describe revision `8776bf7` before the working-tree updates. The [short-screen fixes](architecture.md#styles-and-viewport-conditions) and [reload recovery](architecture.md#reload-recovery) in sections 1 and 2 have since been implemented. Use the current measurements above for build size and behavior.

## 1. Fix clipping on short screens first

The [layout](../_PROJECT/SRC/style/_grid.scss) clips each section to the viewport. The desktop gallery can require 995 px of height for an 840 px square, 10 px gap, 100 px thumbnails, 40 px padding and 5 px border. Thumbnails appear as soon as both viewport dimensions exceed 769 px. This creates a range of heights where the larger layout cannot fit.

Measured in Chrome with Nunito and League Gothic loaded. Values are vertical CSS pixel coordinates, rounded to the nearest pixel. Measurements were taken at 92% of Hero and 96% of Gallery after the animations settled.

| Viewport | Last Hero text line | Main gallery image | Thumbnail strip |
| --- | --- | --- | --- |
| 1440 × 900 | 804–831 | −7–793 | 823–923 |
| 1280 × 800 | 799–826 | −57–743 | 773–873 |
| 430 × 932 | 560–593 | 266–666 | Hidden |
| 844 × 390 | 448–465 | 15–375 | Hidden |

At 844 × 390 the tool logos start at y=408, so the entire tools block disappears. On a 1280 × 800 desktop, the last Hero line and much of the thumbnail strip are clipped. At 1920 × 1080 and 1920 × 1200 the same checks found no clipping.

**Browser-only experiment.** Capping the desktop gallery square at `min(840px, 100vw - 48px, 100svh - 155px)` kept the thumbnail strip at y=675–775 on 1280 × 800 and y=775–875 on 1440 × 900. This reduces the rendered image size on short screens. Derive the allowance from the actual strip, gap, padding and border when implementing it. Keep the existing size wherever it fits.

Reducing Hero block margins from 40 to 25 px on the short desktop moved the final line to y=754–781. Reducing vertical padding and text gaps in phone landscape moved it to y=370–387, leaving only 1 px before the border. Allow more space or scroll the final block into view during the existing pin when text still overflows. Keep the existing typography and test with font fallback and zoom. At 1024 × 600, check Stage and Scenes too. The video box exceeded the section by 75 px in total.

## 2. Restore the scene after reload

Reloading at 96% of Gallery returned Chrome to 60% of Hero at all four sizes above. At 430 × 932, scrollY went from 18,528 to 2,796. The [intro](../_PROJECT/SRC/js/gsap-animation.js) waits 1.5 seconds before creating the pins. The restored position matches the maximum scroll distance of the unpinned four-section page. The current position handler covers breakpoint changes only.

On reload, restore the active section and its local progress after all four triggers have refreshed. Preserve the regular intro on a fresh visit. Avoid overriding navigation if the visitor has already started scrolling. Test reloads during Stage, Scenes and Gallery, history navigation, rotation and a fresh visit at the top. Keep the existing trigger order, easing and scrub settings.

## 3. Recover from missing assets

- Blocking cdnjs originally left all four Hero text blocks hidden. The [local vendor build](architecture.md#network-dependencies) now supplies GSAP, ScrollTrigger and Splide. A readable static layout remains worth testing if initialization fails for other reasons.
- Blocking `b01.webp` left the active mobile screenshot blank on first entry and after leaving and returning. [The loader](../_PROJECT/SRC/js/function.js) deletes `data-src` before success and disconnects the Scenes observer. Track loading, success and error separately. Allow a bounded retry and keep the last decoded image visible while its replacement loads. Test slow connections and fast reversals.

## 4. Reduce work without retiming animations

| Observation | Recommended experiment | Guardrail |
| --- | --- | --- |
| Gallery advanced from slide 1 to 2 while Hero was visible. The hidden mobile thumbnail list contained 87 slide nodes including clones. Five height-only resizes produced 40 child-list mutations in the main track. | Skip redundant refreshes when the carousel dimensions and thumbnail mode are unchanged. Mount thumbnails only when needed. Consider pausing offscreen autoplay separately. | Check swipe, wraparound, active index and timing on re-entry. Pausing offscreen changes which slide appears on arrival. |
| Opening Hero requested zero render WebPs. Entering Scenes on touch requested all 27 screenshots, totaling 3.95 MB. | Keep desktop preloading for fast scroll scrubbing. On touch, test loading the selected image and two neighbors on either side, wrapping at both ends. | Keep the current frame until the destination decodes. Verify fast swipes and desktop/touch switches. |
| The build is 37.69 MB. WebM is 17.05 MB and MP4 is 12.93 MB. Chrome selected WebM on opening Hero. Both files have 450 keyframes for 450 frames. | Compare the existing preload with metadata first and early loading during Hero. Measure transferred bytes, first seek latency and reverse scrubbing on real devices. | File sizes are not initial network transfer. The browser selects one source. Preserve the keyframes, frame mapping and damping unless measurements support a change. |

## 5. Accessibility and maintenance

- The page starts with level-three headings, and all 59 primary gallery renders have empty alt text. Add a meaningful page heading and concise descriptions for primary images. Keep duplicate thumbnails decorative when the navigation has accessible labels. Check keyboard navigation while sections are visually hidden.
- Reduced motion currently removes the touch screenshot fade. Review the intro, pinned motion, video and autoplay for users who opt out. Keep the default animation path unchanged.
- Both older README files describe three pins and an inactive gallery. Point them to the [current guide](README.md) when updating project metadata.
- A fresh temporary build matched all 174 tracked output files byte for byte. Cleanup and rebuild passed. The 170 local HTML and manifest references plus CSS URLs resolved with matching case at both `/` and `/_q35/`. Add those checks to a repeatable smoke test along with the viewport cases above. The build warned about stale Browserslist data. Compare generated CSS before accepting an update.
- The separate `_PROJECT/animation/` directory accounts for about 896 MB of working files outside the site build. Keep production media decisions separate from archive management. Moving this material would not speed up the published page.

## Test limits

The checks used a local build in Chrome, including touch emulation and a viewport sweep across 16 sizes. Browser-only CSS experiments were discarded. Actual Safari and Android browser bars, network throughput, battery consumption and production cache headers were not measured. Run the [device checks](improvements.md#4-verify-on-devices) before shipping changes.
