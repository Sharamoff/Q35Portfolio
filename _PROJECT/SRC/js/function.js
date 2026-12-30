// Only a reload of this page in the same tab should resume a saved view.
const reloadKey = 'q35:view:' + location.pathname + location.search;
const reloadView = (() => {
	try {
		const saved = sessionStorage.getItem(reloadKey);
		sessionStorage.removeItem(reloadKey);
		if (performance.getEntriesByType('navigation')[0]?.type !== 'reload') return;
		const view = JSON.parse(saved);
		if (Number.isInteger(view?.segment) && view.progress >= 0 && view.progress <= 1) return view;
	} catch {
		// Storage can be disabled. Keep the normal entry animation.
	}
})();

function createLoopCarousel(root, options) {
	return new Splide(root, {
		type: 'loop',
		perPage: 1,
		perMove: 1,
		dragMinThreshold: { mouse: 0, touch: 8 },
		flickPower: 500,
		flickMaxPages: 1,
		arrows: false,
		pagination: false,
		drag: true,
		speed: 650,
		...options
	});
}

(() => {
	'use strict';

	// Originals and Splide clones share one decode and one retry per URL.
	const requests = new Map();
	const started = new Set();
	const screenshots = [...document.querySelectorAll('.scenes-slide')];
	const renders = [...document.querySelectorAll('.gallery-splide__main-slide img')];
	const previews = new Map();
	const missingThumbs = new Map();
	const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

	async function decodeImage(src) {
		for (const url of [src, src + '?retry=1']) {
			const probe = new Image();
			probe.src = url;
			try {
				await probe.decode();
				return url;
			} catch {
				if (url !== src) break;
				await wait(400);
				if (!navigator.onLine) {
					await new Promise(resolve => window.addEventListener('online', resolve, { once: true }));
				}
			}
		}
		return null;
	}

	function requestImage(src) {
		if (!requests.has(src)) requests.set(src, decodeImage(src));
		return requests.get(src);
	}

	// A resize can replace clones while the request is in flight.
	function copies(src) {
		return document.querySelectorAll(`img[data-src="${src}"]`);
	}

	function showImage(src, url, preview = false) {
		copies(src).forEach(image => {
			image.src = url;
			if (preview) {
				if (image.title) image.dataset.originalTitle = image.title;
				image.title = 'Preview while image is unavailable';
				image.setAttribute('aria-label', image.title);
				return;
			}
			if (image.hasAttribute('aria-label')) {
				image.title = image.dataset.originalTitle || '';
				delete image.dataset.originalTitle;
				image.removeAttribute('aria-label');
			}
			image.parentElement.removeAttribute('data-missing-thumb');
			delete image.dataset.src;
		});
	}

	function showPreviews() {
		for (const [src, slides] of previews) {
			const index = slides.findIndex(image => image.dataset.src === src);
			if (index < 0) continue;
			const ready = image => image.src && !image.dataset.src;
			const neighbor = slides.find(image => ready(image) && image.closest('.is-active')) ||
				slides.slice(0, index).reverse().find(ready) || slides.slice(index + 1).find(ready);
			if (neighbor) {
				showImage(src, neighbor.src, true);
				previews.delete(src);
			}
		}
	}

	async function loadImage(image) {
		const src = image.dataset.src;
		if (!src || started.has(src)) return;
		started.add(src);
		const scene = image.classList.contains('scenes-slide');
		const thumb = image.closest('.gallery-splide__thumb-slide');
		const timer = !thumb && setTimeout(() => {
			previews.set(src, scene ? screenshots : renders);
			showPreviews();
		}, 150);
		let url = await requestImage(src);
		if (!url && thumb) {
			// Missing thumbnails must never trigger a download of the entire gallery.
			const full = src.replace('/_r', '/r');
			const number = src.match(/_r(\d+)/)?.[1] || '…';
			copies(src).forEach(copy => { copy.parentElement.dataset.missingThumb = number; });
			if (!requests.has(full)) {
				missingThumbs.set(full, src);
				return;
			}
			url = await requests.get(full);
		} else if (!url && !scene) {
			url = await requestImage(src.replace(/\/r(?=\d)/, '/_r'));
		}
		if (url) {
			if (!thumb) clearTimeout(timer);
			previews.delete(src);
			showImage(src, url);
			if (missingThumbs.has(src)) {
				showImage(missingThumbs.get(src), url);
				missingThumbs.delete(src);
			}
			if (previews.size) showPreviews();
		}
	}

	function observeSection(section, onChange) {
		if (!section) return;
		if (!window.IntersectionObserver) return onChange(true);
		const observer = new IntersectionObserver(entries => {
			onChange(entries[entries.length - 1].isIntersecting);
		}, { rootMargin: Math.round(window.innerHeight * 0.9) + 'px 0px' });
		observer.observe(section);
	}

	// Wait for GSAP to choose the layout, including on reload and input changes.
	let nearScenes = false;
	let sceneIndex;
	function loadScenes() {
		const count = screenshots.length;
		if (!nearScenes || !count || sceneIndex === undefined) return;
		if (sceneIndex === null) {
			// Desktop scroll can cross the entire stack in a single gesture.
			screenshots.forEach(loadImage);
			return;
		}
		// Use the original order, excluding Splide's loop clones.
		for (const offset of [0, -1, 1, -2, 2]) {
			loadImage(screenshots[(sceneIndex + offset + count) % count]);
		}
	}
	document.querySelector('.scenes-slides')?.addEventListener('scenechange', event => {
		sceneIndex = event.detail;
		loadScenes();
	});
	observeSection(document.querySelector('.scenes-screen'), near => {
		nearScenes = near;
		loadScenes();
	});

	const gallery = document.querySelector('.gallery-splide');
	if (!gallery || typeof Splide === 'undefined') return;
	const hideThumbs = window.matchMedia('(max-width: 769px), (max-height: 769px)');
	const start = reloadView?.gallery || 0;

	const main = createLoopCarousel('.gallery-splide__main', {
		start,
		autoplay: 'pause',
		interval: 3000,
		pauseOnHover: false,
		pauseOnFocus: false,
		resetProgress: true
	});

	const thumbs = new Splide('.gallery-splide__thumbs', {
			start,
			type: 'loop',
			fixedWidth: '100px',
			fixedHeight: '100px',
			gap: '10px',
			focus: 'center',
			perMove: 1,
			arrows: true,
			pagination: false,
			isNavigation: true,
			updateOnMove: true,
			drag: true,
			breakpoints: {
				1279: { perPage: 9 },
				1100: { perPage: 7, arrows: false },
			},
	});

	// Splide handles resize and keeps both tracks in sync without forced refreshes.
	main.sync(thumbs);
	main.on('mounted move', () => { gallery.dataset.index = main.index; });
	main.mount();
	thumbs.mount();

	let nearGallery = false;
	function loadNearby(index) {
		if (!nearGallery) return;
		const count = main.length;
		// Start the destination first, including jumps via thumbnail navigation.
		loadImage(main.Components.Slides.getAt(index).slide.querySelector('img'));
		main.Components.Slides.get().forEach(item => {
			const original = item.isClone ? item.slideIndex : item.index;
			const distance = Math.abs(original - index);
			if (Math.min(distance, count - distance) <= 3) {
				loadImage(item.slide.querySelector('img'));
			}
		});
	}

	function loadThumbnails() {
		if (!nearGallery || hideThumbs.matches) return;
		gallery.querySelectorAll('.gallery-splide__thumbs img[data-src]').forEach(loadImage);
	}

	main.on('move', loadNearby);
	main.on('refresh', () => loadNearby(main.index));
	hideThumbs.addEventListener('change', loadThumbnails);
	observeSection(gallery.closest('.gallery-screen'), near => {
		nearGallery = near;
		loadNearby(main.index);
		loadThumbnails();
	});

	// Keep autoplay independent of the larger image preload margin.
	const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
	const hover = window.matchMedia('(hover: hover)');
	let inView = !window.IntersectionObserver;
	let dragging = false;
	function updateAutoplay() {
		const paused = !inView || document.hidden || motion.matches || dragging ||
			Number(gallery.style.opacity) === 0 || main.root.matches(':focus-within') ||
			(hover.matches && main.root.matches(':hover'));
		if (paused) main.Components.Autoplay.pause();
		else main.Components.Autoplay.play();
	}
	if (window.IntersectionObserver) {
		const visibility = new IntersectionObserver(entries => {
			inView = entries[entries.length - 1].isIntersecting;
			updateAutoplay();
		});
		visibility.observe(main.root);
	}
	main.on('drag', () => { dragging = true; updateAutoplay(); });
	main.on('dragged', () => { dragging = false; updateAutoplay(); });
	for (const event of ['mouseenter', 'mouseleave', 'focusin', 'focusout']) {
		main.root.addEventListener(event, updateAutoplay);
	}
	gallery.addEventListener('galleryvisibility', updateAutoplay);
	motion.addEventListener('change', updateAutoplay);
	hover.addEventListener('change', updateAutoplay);
	document.addEventListener('visibilitychange', updateAutoplay);
})();
