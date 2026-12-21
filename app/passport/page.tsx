import { copy, destinations } from "@/lib/content";
import { Flags, GlobeMark } from "@/components/art";

export const metadata = {
  title: "Your Game Passport — Passport to the World's Games",
  description:
    "How your game passport works: play traditional games from around the world and collect a stamp for every country.",
};

export default function PassportPage() {
  return (
    <main className="passport-page">
      <header className="site-header">
        <a className="brand" href="/" aria-label="Passport to the World's Games — home">
          <GlobeMark />
          <span>
            <small>{copy.brandTop}</small>
            <strong>{copy.brandBottom}</strong>
          </span>
        </a>
        <nav className="main-nav" aria-label="Primary">
          <a href="/#live-games">Games</a>
          <a href="/#destinations">Countries</a>
          <a className="active" href="/passport">Your Game Passport</a>
        </nav>
      </header>

      <section className="passport-hero">
        <div>
          <p className="eyebrow">Your Game Passport</p>
          <h1>One passport. Every table you sit at.</h1>
          <p className="hero-sub">
            Every country on the journey has its own traditional game. Play it, and you earn that
            country&rsquo;s stamp in your game passport. Collect them all, one game at a time.
          </p>
          <p className="trust">
            <span aria-hidden="true">🚧</span> Passports and avatars are under construction — right
            now you can only play as a guest, no sign-up needed. Your passport will appear here
            once login is ready.
          </p>
          <div className="hero-ctas">
            <a className="btn btn-light" href="/games/bollywood-pictionary">
              Play a live game <span aria-hidden="true">→</span>
            </a>
            <a className="btn btn-outline" href="/#destinations">
              See the countries <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>

        <aside className="passport-card" aria-label="Passport preview">
          <div className="passport-cover">
            <GlobeMark size={72} />
            <p className="passport-word">Passport</p>
            <p className="passport-sub">to the World&rsquo;s Games</p>
            <svg viewBox="0 0 220 34" className="skyline" aria-hidden="true">
              <path d="M4 32V20h14v12M26 32V12l10-6 10 6v20M54 32V18h16v14M78 32V8h6v24M92 32l10-18 10 18M120 32V16h18v16M146 32V10l12 8v14M166 32V20h16v12M190 32V14h12v18" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
          </div>
          <div className="passport-progress">
            <p><strong>0 / 4</strong> Stamps collected</p>
            <div className="progress-track" role="progressbar" aria-valuenow={0} aria-valuemin={0} aria-valuemax={4} aria-label="0 of 4 stamps collected">
              <span style={{ width: "0%" }} />
            </div>
            <p className="next-stamp">First stamp waiting: <strong>India</strong> — Bollywood Pictionary is live now.</p>
          </div>
        </aside>
      </section>

      <section className="section how">
        <p className="eyebrow">How it works</p>
        <h2>Collecting your stamps</h2>
        <ol className="steps">
          <li><span>1</span><h3>Choose a country</h3><p>Start with India, West Africa, the Philippines or South Korea.</p></li>
          <li><span>2</span><h3>Learn the game</h3><p>A short, friendly introduction to how it&rsquo;s played back home.</p></li>
          <li><span>3</span><h3>Play your way</h3><p>Invite friends with a link, wherever they are — or play against the computer when you&rsquo;re solo.</p></li>
          <li><span>4</span><h3>Earn the stamp</h3><p>Playing earns the country stamp. Stamps are earned, never bought.</p></li>
        </ol>
      </section>

      <section className="section">
        <p className="eyebrow">The first stamps</p>
        <div className="section-head">
          <h2>Four countries to collect</h2>
        </div>
        <div className="stamp-grid">
          {destinations.map((d) => (
            <article className="stamp-card" key={d.id}>
              <Flags id={d.id} />
              <strong>{d.stampName}</strong>
              <small>{d.gamesLabel}</small>
            </article>
          ))}
        </div>
      </section>

      <footer>
        <div className="brand">
          <GlobeMark size={34} />
          <span><small>{copy.brandTop}</small><strong>{copy.brandBottom}</strong></span>
        </div>
        <p>Play the world. Collect the journey.</p>
        <nav aria-label="Footer">
          <a href="/#live-games">Games</a>
          <a href="/#destinations">Countries</a>
          <a href="/passport">Your Game Passport</a>
        </nav>
      </footer>
    </main>
  );
}
