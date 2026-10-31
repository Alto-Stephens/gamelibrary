import "./ArcadeVideo.css";

export default function ArcadeVideo() {
  return (
    <section className="home-video" aria-labelledby="home-video-title">
      <div className="home-section-heading">
        <h2 id="home-video-title">PROJECT PREVIEW</h2>
        <span>WATCH THE BUILD</span>
      </div>
      <div className="home-video__frame">
        <iframe
          src="https://www.youtube-nocookie.com/embed/V1Rak-i4XvE"
          title="Midnight Arcade project preview"
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
    </section>
  );
}
