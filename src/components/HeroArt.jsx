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
    </div>
  );
}
