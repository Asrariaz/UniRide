import { useState } from "react";
import { ArrowLeft, ArrowRight, BusFront, Check, MapPin, SkipForward } from "lucide-react";
import MobilityArtwork from "./MobilityArtwork.jsx";

const slides = [
  {
    eyebrow: "YOUR CITY, YOUR CAMPUS",
    title: "Find your campus ride.",
    description: "See the shuttle routes and pickup stops that bring your part of Karachi closer to campus.",
    art: "city",
    color: "mint",
    badge: "Karachi routes, made simple",
  },
  {
    eyebrow: "A SEAT WITH YOUR NAME ON IT",
    title: "Reserve your seat.",
    description: "Choose your shuttle seat in a tap and keep your daily commute feeling like your own.",
    art: "seat",
    color: "coral",
    badge: "Your seat. Your space.",
  },
  {
    eyebrow: "EVERY STOP, IN THE LOOP",
    title: "Know your shuttle route.",
    description: "See the sample bus location, pickup stops, and route details before your morning ride.",
    art: "track",
    color: "lavender",
    badge: "One clear route to campus",
  },
];

export function LaunchSplash() {
  return (
    <main className="launch-splash">
      <div className="launch-splash-scene">
        <MobilityArtwork variant="city" className="launch-splash-art" />
        <div className="splash-skyline-glow" />
        <div className="launch-splash-copy">
          <span className="launch-brand-mark"><BusFront size={23} strokeWidth={2.5} /></span>
          <span className="launch-wordmark">UniRide<span>.</span></span>
          <h1>Your Campus.<br /><em>Your Ride.</em></h1>
          <p>Karachi mornings, a little more joyful.</p>
        </div>
        <span className="launch-splash-caption"><MapPin size={14} /> BUILT FOR THE IOBM CAMPUS COMMUTE</span>
      </div>
      <div className="launch-splash-loader" aria-label="Loading UniRide"><i /></div>
    </main>
  );
}

export function OnboardingFlow({ onComplete }) {
  const [activeSlide, setActiveSlide] = useState(0);
  const slide = slides[activeSlide];
  const isLast = activeSlide === slides.length - 1;

  function finish() {
    onComplete();
  }

  function next() {
    if (isLast) {
      finish();
      return;
    }
    setActiveSlide((current) => current + 1);
  }

  return (
    <main className={`welcome-screen welcome-${slide.color}`}>
      <header className="welcome-header">
        <div className="welcome-brand" aria-label="UniRide">
          <span><BusFront size={21} /></span><strong>UniRide<span>.</span></strong>
        </div>
        <button className="welcome-skip" type="button" onClick={finish}>Skip intro <SkipForward size={15} /></button>
      </header>
      <section className="welcome-content" aria-live="polite">
        <div className="welcome-art-wrap" key={`${slide.art}-art`}>
          <span className="welcome-art-sticker">{slide.badge}</span>
          <MobilityArtwork variant={slide.art === "city" ? "city" : slide.art} />
          <span className="welcome-art-counter">0{activeSlide + 1}<i> / 03</i></span>
        </div>
        <div className="welcome-copy" key={`${activeSlide}-copy`}>
          <span className="welcome-eyebrow"><i />{slide.eyebrow}</span>
          <h1>{slide.title}</h1>
          <p>{slide.description}</p>
          <div className="welcome-controls">
            <div className="welcome-indicators" aria-label={`Slide ${activeSlide + 1} of ${slides.length}`}>
              {slides.map((item, index) => (
                <button
                  aria-label={`Go to slide ${index + 1}`}
                  aria-current={index === activeSlide ? "step" : undefined}
                  className={index === activeSlide ? "welcome-indicator active" : "welcome-indicator"}
                  key={item.title}
                  onClick={() => setActiveSlide(index)}
                  type="button"
                />
              ))}
            </div>
            <div className="welcome-button-row">
              {activeSlide > 0 && <button className="welcome-back" type="button" onClick={() => setActiveSlide((current) => current - 1)}><ArrowLeft size={17} /> Back</button>}
              <button className="welcome-next" type="button" onClick={next}>
                {isLast ? <>Get started <Check size={18} /></> : <>Next <ArrowRight size={18} /></>}
              </button>
            </div>
          </div>
        </div>
      </section>
      <footer className="welcome-footer"><span>01 — 03</span><span>YOUR CAMPUS. YOUR RIDE.</span><span>KARACHI, PK <i>✳</i></span></footer>
    </main>
  );
}
