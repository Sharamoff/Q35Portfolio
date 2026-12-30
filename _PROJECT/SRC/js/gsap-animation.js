gsap.registerPlugin(ScrollTrigger);
gsap.ticker.lagSmoothing(0);

const fps=30;
const totalFrames=450;
const video=document.getElementById("q35video");

video.pause();
video.currentTime=0;
video.preload="auto";
video.muted=true;
video.playsInline=true;

gsap.set(".stage",{opacity:0});
gsap.set(".text-block",{opacity:0,y:200});
gsap.set(".scenes-title",{top:"50%",x:0,xPercent:-100,yPercent:-50,opacity:0});
gsap.set(".scenes-slides",{y:160,opacity:0});
gsap.set(".gallery-title",{top:"50%",x:0,xPercent:100,yPercent:-50,opacity:0});
gsap.set(".gallery-splide",{y:160,opacity:0});

const intro=gsap.from(".hero-title",{y:"120vh",duration:1.5,ease:"power3.inOut"});
intro.eventCallback("onComplete",initResponsiveScenes);

function initResponsiveScenes(){
	// Removing all four pins temporarily shortens the page and clamps scrollY.
	let galleryTrigger;
	let pageProgress=0;
	let restoreFrame;
	let resizing=false;
	window.addEventListener("resize",()=>{
		// Chrome can adjust scrollY before the media queries have changed.
		if(resizing)return;
		resizing=true;
		requestAnimationFrame(()=>{resizing=false;});
	});
	window.addEventListener("scroll",()=>{
		if(!resizing && !restoreFrame && galleryTrigger?.end>0){
			pageProgress=gsap.utils.clamp(0,1,window.scrollY/galleryTrigger.end);
		}
	},{passive:true});
	function restorePosition(){
		restoreFrame=null;
		window.scrollTo(0,pageProgress*galleryTrigger.end);
		ScrollTrigger.update();
	}

	// Run the intro once. Rebuild only the pinned timelines on breakpoint changes.
	const media=gsap.matchMedia();
	media.add({
		all:"all",
		isMobile:"(max-width: 576px), (max-height: 576px)",
		portrait:"(max-width: 768px) and (orientation: portrait)",
		touch:"(hover: none) and (pointer: coarse)"
	},({conditions})=>{
		const {isMobile,portrait,touch}=conditions;
		ScrollTrigger.config({
			ignoreMobileResize:touch && CSS.supports("height: 100lvh") && CSS.supports("height: 100svh")
		});

		const titleOptions={
			top:portrait ? "0px" : (isMobile ? "40px" : "100px"),
			yPercent:portrait ? 0 : 40,
			scrub:isMobile ? true : 1
		};

		initHeroScene(isMobile);
		const stopVideoUpdates=initStageScene(isMobile);
		const stopScenesNavigation=initScenesScene(titleOptions,touch);
		galleryTrigger=initGalleryScene(titleOptions);
		return ()=>{
			stopVideoUpdates();
			stopScenesNavigation?.();
			cancelAnimationFrame(restoreFrame);
			restoreFrame=requestAnimationFrame(restorePosition);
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
	heroTL.to({}, {duration:0.25});
	heroTL.to(".stage",{opacity:1});
}

function initStageScene(isMobile){
	let animationFrame=null;
	let targetFrame=0;
	let smoothFrame=video.currentTime*fps;
	let lastFrame=Math.round(smoothFrame);
	const damping=isMobile?0.16:0.12;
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
			invalidateOnRefresh:true
		}
	});
	stageTL.to({},{
		duration:5,
		onUpdate:function(){
			let p=this.progress();
			if(isMobile)p*=1.2;
			p=Math.max(0,Math.min(1,p));
			targetFrame=p*(totalFrames-1);
			scheduleVideoUpdate();
		}
	});
	stageTL.to({}, {duration:0.2});
	stageTL.to(".stage",{opacity:0,duration:0.4}, "<");
	// A breakpoint change can leave the video at a previous scene's frame.
	scheduleVideoUpdate();
	return () => cancelAnimationFrame(animationFrame);
}

function initScenesNavigation(slides){
	const container=document.querySelector(".scenes-slides");
	const nav=container.querySelector(".scenes-nav");
	const [previous,next]=nav.querySelectorAll("button");
	const counter=nav.querySelector("span");
	let index=Number(container.dataset.index || 0);
	let start=null;

	function show(offset){
		slides[index].classList.remove("is-current");
		index=(index+offset+slides.length)%slides.length;
		slides[index].classList.add("is-current");
		container.dataset.index=index;
		counter.textContent=(index+1)+" / "+slides.length;
	}
	function back(){show(-1);}
	function forward(){show(1);}
	function begin(event){
		start=event.touches.length===1 ? event.touches[0] : null;
	}
	function finish(event){
		if(!start)return;
		const end=event.changedTouches[0];
		const dx=end.clientX-start.clientX;
		const dy=end.clientY-start.clientY;
		start=null;
		if(Math.abs(dx)>=32 && Math.abs(dx)>Math.abs(dy)*1.5){
			show(dx<0 ? 1 : -1);
		}
	}
	function cancel(){start=null;}

	show(0);
	container.classList.add("is-swipeable");
	previous.addEventListener("click",back);
	next.addEventListener("click",forward);
	container.addEventListener("touchstart",begin,{passive:true});
	container.addEventListener("touchend",finish,{passive:true});
	container.addEventListener("touchcancel",cancel,{passive:true});
	return ()=>{
		previous.removeEventListener("click",back);
		next.removeEventListener("click",forward);
		container.removeEventListener("touchstart",begin);
		container.removeEventListener("touchend",finish);
		container.removeEventListener("touchcancel",cancel);
		container.classList.remove("is-swipeable");
		slides[index].classList.remove("is-current");
	};
}

function initScenesScene({top,yPercent,scrub},touch){
	const sceneSlides=gsap.utils.toArray(".scenes-slide");
	const slideHoldDuration=2.4;
	// Keeps the original scroll pacing of the title and container after adding 27 slides.
	const sceneIntroTimingScale=touch ? 1 : 27;
	gsap.set(".scenes-title",{top:"50%",x:0,xPercent:-100,yPercent:0,opacity:0});
	gsap.set(".scenes-slides",{y:160,opacity:0});
	if(!touch)gsap.set(sceneSlides,{autoAlpha:0});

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
	gsap.set(".gallery-title",{top:"50%",x:0,xPercent:100,yPercent:0,opacity:0});
	gsap.set(".gallery-splide",{y:160,opacity:0});

	const galleryTL=gsap.timeline({
		scrollTrigger:{
			trigger:".gallery-screen",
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
	galleryTL.to(".gallery-splide",{y:0,opacity:1,duration:0.5,ease:"power3.out"});
	return galleryTL.scrollTrigger;
}
