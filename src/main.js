import "@fontsource/marcellus/latin-400.css";
import "@fontsource/manrope/latin-400.css";
import "@fontsource/manrope/latin-700.css";
import "@fontsource/amiri/arabic-400.css";
import "@fontsource/tajawal/arabic-400.css";
import "@fontsource/tajawal/arabic-700.css";
import "./base.css";
import "./style.css";
import { boot, gsap, reduced } from "./core.js";
import fxSilk from "./fx/silk.js";

boot();

if (!reduced) {
  document.documentElement.classList.add("motion");
  const narrow = matchMedia("(max-width:760px)").matches;

  // Signature 1: the arch window widens until the sea fills the screen.
  const from = narrow ? "inset(30% 12% 0% 12% round 50vw 50vw 0 0)" : "inset(22% 34% 0% 34% round 50vw 50vw 0 0)";
  gsap.timeline({ scrollTrigger: { trigger: ".portal", start: "top top", end: "+=130%", pin: true, scrub: true } })
    .fromTo(".window", { clipPath: from }, { clipPath: "inset(0% 0% 0% 0% round 0vw 0vw 0 0)", ease: "power1.inOut" })
    .to(".title", { opacity: 0, y: -60, duration: 0.3 }, 0)
    .fromTo(".window img", { scale: 1.25 }, { scale: 1 }, 0)
    .fromTo(".after", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.3 }, 0.7)
    .to({}, { duration: 0.35 });

  // The day: pinned shots cross-fade while each slowly zooms.
  const shots = gsap.utils.toArray(".shot");
  const tour = gsap.timeline({ scrollTrigger: { trigger: ".day", start: "top top", end: `+=${shots.length * 80}%`, pin: true, scrub: true } });
  shots.forEach((s, i) => {
    tour.fromTo(s.querySelector("img"), { scale: 1.18 }, { scale: 1, duration: 1.4, ease: "none" }, i);
    if (i) tour.to(shots[i - 1].querySelector(".glass"), { autoAlpha: 0, duration: 0.15 }, i - 0.15).fromTo(s, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35 }, i);
  });

  // Signature 2: the sunset deck hangs as silk.
  fxSilk(document.querySelector(".silk-img"), { wind: 0, pin: "top" });
}
