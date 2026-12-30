(() => {
	'use strict';

	function loadImage(image) {
		if (!image.dataset.src) return;
		image.src = image.dataset.src;
		delete image.dataset.src;
	}

	function observeSection(section, onChange) {
		if (!section) return;
		if (!window.IntersectionObserver) return onChange(true);
		const observer = new IntersectionObserver(entries => {
			onChange(entries[entries.length - 1].isIntersecting, observer);
		}, { rootMargin: Math.round(window.innerHeight * 0.9) + 'px 0px' });
		observer.observe(section);
	}

	// All screenshots overlap, so native lazy loading cannot tell them apart.
	observeSection(document.querySelector('.scenes-screen'), (near, observer) => {
		if (!near) return;
		observer?.disconnect();
		document.querySelectorAll('.scenes-slide').forEach(loadImage);
	});

	const gallery = document.querySelector('.gallery-splide');
	if (!gallery || typeof Splide === 'undefined') return;
	const hideThumbs = window.matchMedia('(max-width: 769px), (max-height: 769px)');

	const main = new Splide('.gallery-splide__main', {
			type: 'loop',
			perPage: 1,
			perMove: 1,
			dragMinThreshold: { mouse: 0, touch: 8 },
			flickPower: 500,
			flickMaxPages: 1,
			arrows: false,
			pagination: false,
			drag: true,
			autoplay: true,
			interval: 3000,
			pauseOnHover: true,
			pauseOnFocus: true,
			resetProgress: true,
			speed: 650
	});

	const thumbs = new Splide('.gallery-splide__thumbs', {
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

	main.sync(thumbs);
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

	main.on('drag', () => main.Components.Autoplay.pause());
	main.on('dragged', () => main.Components.Autoplay.play());

	document.addEventListener('visibilitychange', () => {
		if (document.hidden) main.Components.Autoplay.pause();
		else main.Components.Autoplay.play();
	});

	let resizeFrame;
	window.addEventListener('resize', () => {
		cancelAnimationFrame(resizeFrame);
		resizeFrame = requestAnimationFrame(() => {
			main.refresh();
			if (!hideThumbs.matches) {
				thumbs.refresh();
				thumbs.go(main.index);
			}
		});
	});
})();
