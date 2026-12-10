export default function HeroArt() {
  return (
    <div className="hero-art">
      <div className="hero-art__frame">
        <img
          src="/buddhaimage.jpg"
          alt="Buddha statue in meditation at Jetavana, Shravasti"
          className="hero-art__photo"
          width="1269"
          height="1240"
          loading="eager"
          decoding="async"
        />
        <span className="hero-art__glow" aria-hidden="true" />
      </div>

      <div className="hero-art__chip hero-art__chip--delivery" aria-hidden="true">
        <span className="hero-art__chip-icon">⚡</span>
        <div>
          <strong>15 minutes</strong>
          <span>at your door</span>
        </div>
      </div>

      <div className="hero-art__chip hero-art__chip--local" aria-hidden="true">
        <span className="hero-art__chip-icon">🪔</span>
        <div>
          <strong>Local &amp; handmade</strong>
          <span>by Shravasti artisans</span>
        </div>
      </div>

      <div className="hero-art__seal" aria-hidden="true">
        <span>श्रा</span>
        <small>वस्ती</small>
      </div>
    </div>
  );
}
