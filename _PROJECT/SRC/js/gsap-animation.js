gsap.registerPlugin(ScrollTrigger);
gsap.ticker.lagSmoothing(0);

const fps=30;
const totalFrames=450;
const video=document.getElementById("q35video");

video.pause();
video.muted=true;
video.playsInline=true;

// Start buffering during Hero, including scrolls before the intro finishes.
function prepareVideo(){
	if(window.scrollY<=0)return;
	window.removeEventListener("scroll",prepareVideo);
	video.preload="auto";
	// Chrome can stay suspended after metadata until the first seek.
	if(video.readyState>=video.HAVE_METADATA && !video.seeking && video.currentTime===0){
		video.currentTime=0;
	}
}

if(window.scrollY>0 || (typeof reloadView!=="undefined" && reloadView)){
	video.preload="auto";
}else{
	window.addEventListener("scroll",prepareVideo,{passive:true});
}

// Measure layout offsets, which exclude the animated transforms on the blocks.
function fitHero(){
	const text=document.querySelector(".hero-text");
	const tools=text.querySelector(".block--tools");
	function measure(){
		delete text.dataset.fit;
		text.style.removeProperty("--hero-shift");
		const height=text.clientHeight;
		const remaining=()=>height-tools.offsetTop-tools.offsetHeight;
		if(remaining()>=0)return;
		const small=parseFloat(getComputedStyle(tools).fontSize)<=15;
		for(const level of ["spacing","compact","tight","small"]){
			if(level==="compact" && small)continue;
			text.dataset.fit=level;
			if(remaining()>=4)return;
		}
		// Finish between blocks instead of leaving a cut line at the top.
		const overview=text.querySelector(".block--overview");
		const shift=Math.min(remaining()-6,-overview.offsetTop-overview.offsetHeight);
		text.style.setProperty("--hero-shift",shift+"px");
	}
	measure();
	new ResizeObserver(measure).observe(text,{box:"border-box"});
	document.fonts.ready.then(measure);
	window.addEventListener("load",measure,{once:true});
}
fitHero();

gsap.set(".stage",{opacity:0});
gsap.set(".text-block",{opacity:0,y:200});
gsap.set(".scenes-title",{top:"50%",x:0,xPercent:-100,yPercent:-50,opacity:0});
gsap.set(".scenes-slides",{y:160,opacity:0});
gsap.set(".gallery-title",{top:"50%",x:0,xPercent:100,yPercent:-50,opacity:0});
gsap.set(".gallery-splide",{y:160,opacity:0});

// Include the spaces between pins when mapping a view to new scroll bounds.
function scrollStops(){
	return ScrollTrigger.getAll().filter(t=>t.pin).flatMap(t=>[Math.max(0,t.start),t.end]);
}

function viewAt(stops,scrollY){
	const y=Math.min(scrollY,stops[stops.length-1]);
	const end=stops.findIndex(stop=>stop>=y);
	if(end<=0)return;
	return {segment:end-1,progress:(y-stops[end-1])/(stops[end]-stops[end-1])};
}

let pendingView;
window.addEventListener("pagehide",()=>{
	const view=pendingView || viewAt(scrollStops(),window.scrollY);
	try {
		if(!view)return sessionStorage.removeItem(reloadKey);
		sessionStorage.setItem(reloadKey,JSON.stringify({
			...view,
			scene:Number(document.querySelector(".scenes-slides").dataset.index || 0),
			gallery:Number(document.querySelector(".gallery-splide").dataset.index || 0)
		}));
	} catch {
		// Reload recovery is optional when storage is unavailable.
	}
});

let restoring=false;
function applyView(stops,{segment,progress}){
	if(segment<0 || segment+1>=stops.length)return;
	restoring=true;
	window.scrollTo(0,gsap.utils.interpolate(stops[segment],stops[segment+1],progress));
	ScrollTrigger.update();
	ScrollTrigger.getAll().forEach(t=>{
		if(typeof t.vars.scrub==="number")t.getTween().progress(1);
	});
	restoring=false;
}

function restoreReloadView(){
	pendingView=null;
	ScrollTrigger.refresh();
	applyView(scrollStops(),reloadView);
}

if(typeof reloadView!=="undefined" && reloadView){
	document.querySelector(".scenes-slides").dataset.index=reloadView.scene;
	initResponsiveScenes();
	restoreReloadView();

	// Native scroll restoration can apply the old pixel offset after layout.
	// Only correct it if the visitor hasn't started interacting with the page.
	const guard=new AbortController();
	for(const event of ["pointerdown","touchstart","wheel","keydown"]){
		window.addEventListener(event,()=>guard.abort(),{passive:true,signal:guard.signal});
	}
	window.addEventListener("pageshow",()=>requestAnimationFrame(()=>{
		if(!guard.signal.aborted)restoreReloadView();
		guard.abort();
	}),{once:true});
}else{
	gsap.from(".hero-title",{y:"120vh",duration:1.5,ease:"power3.inOut",onComplete:initResponsiveScenes});
}

function initResponsiveScenes(){
	// Keep the last measured bounds and scroll offset before the browser clamps them.
	let stops=[];
	let lastY=window.scrollY;
	let width=window.innerWidth;
	let height=window.innerHeight;
	let ignoreMobileResize=false;
	function rememberView(){
		pendingView ??= viewAt(stops,lastY);
	}
	window.addEventListener("resize",()=>{
		// Match ScrollTrigger's toolbar exemption. No refresh follows these events.
		if(ignoreMobileResize && width===window.innerWidth &&
			Math.abs(height-window.innerHeight)<=window.innerHeight*0.25)return;
		rememberView();
	});
	window.addEventListener("scroll",()=>{
		if(!pendingView)lastY=window.scrollY;
	},{passive:true});
	for(const event of ["pointerdown","touchstart","touchmove","wheel","keydown"]){
		window.addEventListener(event,()=>{pendingView=null;},{passive:true});
	}
	ScrollTrigger.addEventListener("refresh",()=>{
		stops=scrollStops();
		width=window.innerWidth;
		height=window.innerHeight;
		if(pendingView)applyView(stops,pendingView);
		pendingView=null;
		lastY=window.scrollY;
	});

	// Run the intro once. Rebuild only the pinned timelines on breakpoint changes.
	const media=gsap.matchMedia();
	media.add({
		all:"all",
		isMobile:"(max-width: 576px), (max-height: 576px)",
		phoneWidth:"(max-width: 577px)",
		portrait:"(max-width: 768px) and (orientation: portrait)",
		coarse:"(pointer: coarse)"
	},({conditions})=>{
		const {isMobile,phoneWidth,portrait,coarse}=conditions;
		// A phone can advertise hover or a fine primary pointer alongside touch.
		const touch=coarse || (isMobile && navigator.maxTouchPoints>0);
		ignoreMobileResize=touch && CSS.supports("height: 100lvh") && CSS.supports("height: 100svh");
		ScrollTrigger.config({ignoreMobileResize});

		const titleOptions={
			top:portrait ? "0px" : (isMobile ? "40px" : "100px"),
			yPercent:portrait ? 0 : 40,
			scrub:isMobile ? true : 1
		};

		initHeroScene(isMobile);
		const stopVideoUpdates=initStageScene(isMobile);
		const useCarousel=(phoneWidth || touch) && typeof Splide!=="undefined" && typeof createLoopCarousel==="function";
		const stopScenesNavigation=initScenesScene(titleOptions,useCarousel);
		initGalleryScene(titleOptions);
		return ()=>{
			rememberView();
			stopVideoUpdates();
			stopScenesNavigation?.();
		};
	});
}

function initHeroScene(isMobile){
	gsap.set(".hero-title",{clearProps:"transform"});
	const heroTL=gsap.timeline({
		scrollTrigger:{
			trigger:".hero-screen",
			start:"top top",
			end:"+=500%",
			scrub:isMobile?true:0.6,
			pin:true,
			invalidateOnRefresh:true
		}
	});
	heroTL.to(".hero-title",{y:-300,opacity:0,ease:"none"});
	heroTL.to(".block--overview",{opacity:1,y:0});
	heroTL.to(".block--challenge",{opacity:1,y:0});
	heroTL.to(".block--solution",{opacity:1,y:0});
	heroTL.to(".block--tools",{opacity:1,y:0});
	heroTL.fromTo(".hero-text",{"--hero-progress":0},{"--hero-progress":1,duration:1,ease:"none"},"-=1");
	heroTL.to({}, {duration:0.25});
	heroTL.to(".stage",{opacity:1});
}

function initStageScene(isMobile){
	const seekDuration=5;
	let animationFrame=null;
	let targetFrame=0;
	let smoothFrame=video.currentTime*fps;
	let lastFrame=Math.round(smoothFrame);
	const damping=isMobile?0.16:0.12;
	function seek(progress){
		const p=gsap.utils.clamp(0,1,progress*(isMobile?1.2:1));
		targetFrame=p*(totalFrames-1);
		if(restoring)smoothFrame=targetFrame;
		scheduleVideoUpdate();
	}
	function scheduleVideoUpdate(){
		if(animationFrame!==null)return;
		if(lastFrame===Math.round(targetFrame)){
			smoothFrame=targetFrame;
			return;
		}
		animationFrame=requestAnimationFrame(updateVideo);
	}
	function updateVideo(){
		animationFrame=null;
		smoothFrame+=(targetFrame-smoothFrame)*damping;
		// A half-frame target can otherwise be approached forever from below.
		if(Math.abs(targetFrame-smoothFrame)<0.001)smoothFrame=targetFrame;
		const frame=Math.round(smoothFrame);
		if(frame!==lastFrame){
			video.currentTime=frame/fps;
			lastFrame=frame;
		}
		scheduleVideoUpdate();
	}
	const stageTL=gsap.timeline({
		scrollTrigger:{
			trigger:".stage-screen",
			start:"top top",
			end:"+=600%",
			scrub:true,
			pin:true,
			// A refresh can position a timeline without firing the seek tween.
			onRefresh:self=>seek(self.progress*self.animation.duration()/seekDuration),
			invalidateOnRefresh:true
		}
	});
	stageTL.to({},{
		duration:seekDuration,
		onUpdate:function(){seek(this.progress());}
	});
	stageTL.to({}, {duration:0.2});
	stageTL.to(".stage",{opacity:0,duration:0.4}, "<");
	// A breakpoint change can leave the video at a previous scene's frame.
	scheduleVideoUpdate();
	return () => cancelAnimationFrame(animationFrame);
}

function initScenesNavigation(slides){
	const container=document.querySelector(".scenes-slides");
	// Keep the desktop image stack intact outside the touch media context.
	const carousel=document.createElement("div");
	carousel.className="splide scenes-carousel";
	carousel.setAttribute("aria-label","Blender screenshots");
	const track=document.createElement("div");
	track.className="splide__track";
	const list=document.createElement("ul");
	list.className="splide__list";
	for(const image of slides){
		const item=document.createElement("li");
		item.className="splide__slide";
		item.append(image);
		list.append(item);
	}
	track.append(list);
	carousel.append(track);
	container.prepend(carousel);

	const slider=createLoopCarousel(carousel,{start:Number(container.dataset.index || 0)});
	slider.on("mounted move",()=>{
		container.dataset.index=slider.index;
		container.dispatchEvent(new CustomEvent("scenechange",{detail:slider.index}));
	});
	slider.mount();
	return ()=>{
		container.dataset.index=slider.index;
		slider.destroy(true);
		container.prepend(...slides);
		carousel.remove();
	};
}

function initScenesScene({top,yPercent,scrub},touch){
	const sceneSlides=gsap.utils.toArray(".scenes-slide");
	const slideHoldDuration=2.4;
	// Keeps the original scroll pacing of the title and container after adding 27 slides.
	const sceneIntroTimingScale=touch ? 1 : 27;
	gsap.set(".scenes-title",{top:"50%",x:0,xPercent:-100,yPercent:0,opacity:0});
	gsap.set(".scenes-slides",{y:160,opacity:0});
	if(!touch){
		gsap.set(sceneSlides,{autoAlpha:0});
		document.querySelector(".scenes-slides").dispatchEvent(new CustomEvent("scenechange"));
	}

	const scenesTL=gsap.timeline({
		scrollTrigger:{
			trigger:".scenes-screen",
			start:"top top",
			end:touch ? "+=300%" : "+=900%",
			scrub,
			pin:true,
			invalidateOnRefresh:true
		}
	});

	scenesTL.to(".scenes-title",{
		x:0,
		xPercent:-50,
		opacity:1,
		duration:0.4*sceneIntroTimingScale,
		ease:"power2.out"
	});
	scenesTL.to(".scenes-title",{
		top,
		yPercent,
		duration:0.5*sceneIntroTimingScale,
		ease:"power2.inOut"
	});
	scenesTL.to(".scenes-slides",{
		y:0,
		opacity:1,
		duration:0.5*sceneIntroTimingScale,
		ease:"power3.out"
	});
	scenesTL.to({}, {duration:1});
	if(touch)return initScenesNavigation(sceneSlides);
	scenesTL.to(sceneSlides[0],{autoAlpha:1,duration:0.5,ease:"power2.out"});
	scenesTL.to({}, {duration:slideHoldDuration});

	sceneSlides.slice(1).forEach((slide,index)=>{
		const previousSlide=sceneSlides[index];
		scenesTL.to(previousSlide,{autoAlpha:0,duration:0.3,ease:"power1.inOut"});
		scenesTL.to(slide,{autoAlpha:1,duration:0.3,ease:"power1.inOut"},"<");
		scenesTL.to({}, {duration:slideHoldDuration});
	});

	scenesTL.to({}, {duration:1});
}

function initGalleryScene({top,yPercent,scrub}){
	const gallery=document.querySelector(".gallery-splide");
	// IntersectionObserver also sees the carousel during the transparent title intro.
	let revealed=false;
	function syncVisibility(){
		const visible=Number(gallery.style.opacity)>0;
		if(visible===revealed)return;
		revealed=visible;
		gallery.dispatchEvent(new Event("galleryvisibility"));
	}
	gsap.set(".gallery-title",{top:"50%",x:0,xPercent:100,yPercent:0,opacity:0});
	gsap.set(gallery,{y:160,opacity:0});
	gallery.dispatchEvent(new Event("galleryvisibility"));

	const galleryTL=gsap.timeline({
		scrollTrigger:{
			id:"gallery",
			trigger:".gallery-screen",
			onRefresh:syncVisibility,
			start:"top top",
			end:"+=300%",
			scrub,
			pin:true,
			invalidateOnRefresh:true
		}
	});

	galleryTL.to(".gallery-title",{x:0,xPercent:-50,opacity:1,duration:0.4,ease:"power2.out"});
	galleryTL.to(".gallery-title",{
		top,
		yPercent,
		duration:0.5,
		ease:"power2.inOut"
	});
	galleryTL.to(gallery,{y:0,opacity:1,duration:0.5,ease:"power3.out",onUpdate:syncVisibility});
}
