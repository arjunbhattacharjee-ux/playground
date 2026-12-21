"use client";

import { useMemo, useState } from "react";
import { copy, destinations, games, type Destination } from "@/lib/content";
import { DestinationArt, Flags, GameIcon, GlobeMark, WorldMap } from "@/components/art";

export default function Home() {
  const [selected, setSelected] = useState<Destination>(destinations[2]); // India, as in the design
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const visibleDestinations = useMemo(
    () => destinations.filter((d) => !q || `${d.name} ${d.gamesLabel}`.toLowerCase().includes(q)),
    [q]
  );
  const visibleGames = useMemo(
    () => games.filter((g) => !q || `${g.name} ${g.destination}`.toLowerCase().includes(q)),
    [q]
  );

  const comingSoon = (what: string) =>
    setNotice(`${what} is coming in Wave 1 — we're building one game at a time, starting with the flagship. This landing page is the first stamp.`);

  return (
    <main>
      <header className="site-header">
        <a className="brand" href="#top" aria-label="Passport to the World's Games — home">
          <GlobeMark />
          <span>
            <small>{copy.brandTop}</small>
            <strong>{copy.brandBottom}</strong>
          </span>
        </a>

        <nav className={`main-nav ${menuOpen ? "open" : ""}`} aria-label="Primary">
          <a className="active" href="#top">Discover</a>
          <a href="#destinations">Countries</a>
          <a href="#games">Games</a>
          <a href="#passport">My Passport</a>
        </nav>

        <div className="header-actions">
          <label className="search">
            <span aria-hidden="true">⌕</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search countries & games"
              aria-label="Search countries and games"
            />
          </label>
          <button className="guest" onClick={() => comingSoon("Guest play")} aria-label="Guest account">
            <span className="guest-avatar" aria-hidden="true">◯</span> Guest <span aria-hidden="true">▾</span>
          </button>
          <button className="menu-button" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} aria-label="Toggle menu">
            ☰
          </button>
        </div>
      </header>

      {notice && (
        <div className="notice" role="status">
          <p>{notice}</p>
          <button onClick={() => setNotice(null)} aria-label="Dismiss">×</button>
        </div>
      )}

      <section className="hero" id="top">
        <div className="hero-map" aria-hidden="true">
          <WorldMap />
          {destinations.map((d) => (
            <button
              key={d.id}
              className={`map-pin ${selected.id === d.id ? "selected" : ""}`}
              style={{ left: `${d.pin.x}%`, top: `${d.pin.y}%` }}
              onClick={() => setSelected(d)}
              aria-label={`Select ${d.stampName}`}
            >
              <span className="pin-dot" />
              <span className={`pin-label ${d.pin.labelSide}`}>{d.stampName}</span>
            </button>
          ))}
        </div>

        <div className="hero-copy">
          <h1>
            {copy.headline[0]}
            <br />
            {copy.headline[1]}
          </h1>
          <p className="hero-sub">{copy.subline}</p>
          <div className="hero-ctas">
            <a className="btn btn-light" href="#games">{copy.playFriend} <span aria-hidden="true">→</span></a>
            <a className="btn btn-outline" href="#games">{copy.playBot} <span aria-hidden="true">→</span></a>
          </div>
          <p className="trust"><span aria-hidden="true">👥</span> {copy.trustLine1}</p>
          <p className="trust"><span aria-hidden="true">🛡</span> {copy.trustLine2}</p>
        </div>

        <aside className="passport-card" id="passport" aria-label="Your passport preview">
          <div className="passport-cover">
            <GlobeMark size={72} />
            <p className="passport-word">Passport</p>
            <p className="passport-sub">to the World&rsquo;s Games</p>
            <svg viewBox="0 0 220 34" className="skyline" aria-hidden="true">
              <path d="M4 32V20h14v12M26 32V12l10-6 10 6v20M54 32V18h16v14M78 32V8h6v24M92 32l10-18 10 18M120 32V16h18v16M146 32V10l12 8v14M166 32V20h16v12M190 32V14h12v18" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
          </div>
          <div className="passport-progress">
            <p><strong>1 / 4</strong> Destinations</p>
            <div className="progress-track" role="progressbar" aria-valuenow={1} aria-valuemin={0} aria-valuemax={4} aria-label="1 of 4 destinations collected">
              <span style={{ width: "25%" }} />
            </div>
            <p className="next-stamp">Next stamp: <strong>{selected.stampName}</strong> — {selected.gamesLabel.replace(" & more", "")} &amp; more</p>
            <a href="#destinations">View Passport <span aria-hidden="true">→</span></a>
          </div>
        </aside>
      </section>

      <section className="section" id="destinations">
        <div className="section-head">
          <h2>Discover by destination</h2>
          <a href="#destinations">View all destinations <span aria-hidden="true">→</span></a>
        </div>

        {visibleDestinations.length === 0 ? (
          <p className="empty">No destinations match &ldquo;{query}&rdquo; yet — Wave 1 covers West Africa, the Philippines, India and South Korea.</p>
        ) : (
          <div className="destination-grid">
            {visibleDestinations.map((d) => (
              <button
                key={d.id}
                className={`destination-card ${selected.id === d.id ? "selected" : ""}`}
                onClick={() => setSelected(d)}
                aria-pressed={selected.id === d.id}
              >
                <span className="destination-art"><DestinationArt art={d.art} /></span>
                <span className="destination-flags"><Flags id={d.id} /></span>
                <span className="destination-meta">
                  <span>
                    <strong>{d.name}</strong>
                    <small>{d.gamesLabel}</small>
                  </span>
                  <span className="card-arrow" aria-hidden="true">→</span>
                </span>
              </button>
            ))}
          </div>
        )}
        <p className="selected-intro" aria-live="polite">
          <strong>{selected.name}.</strong> {selected.intro}
        </p>
      </section>

      <section className="section" id="games">
        <p className="eyebrow">Popular games</p>
        <div className="section-head">
          <h2>Games to play, cultures to explore.</h2>
          <a href="#games">Browse all games <span aria-hidden="true">→</span></a>
        </div>

        {visibleGames.length === 0 ? (
          <p className="empty">No games match &ldquo;{query}&rdquo; in Wave 1.</p>
        ) : (
          <div className="game-grid">
            {visibleGames.map((g) => (
              <article className="game-card" key={g.id}>
                <div className="game-top">
                  <GameIcon icon={g.icon} />
                  {g.flagship && <span className="badge">Flagship</span>}
                </div>
                <h3>{g.name}</h3>
                <p className="game-from">{g.destination}</p>
                <p>{g.blurb}</p>
                <p className="game-players">{g.players}</p>
                {g.href ? (
                  <a className="btn btn-gold" href={g.href}>Play now <span aria-hidden="true">→</span></a>
                ) : (
                  <button className="btn btn-gold" onClick={() => comingSoon(g.name)}>
                    Play <span aria-hidden="true">→</span>
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="section how">
        <p className="eyebrow">How it works</p>
        <h2>One passport. Every table you sit at.</h2>
        <ol className="steps">
          <li><span>1</span><h3>Choose a country</h3><p>Start with West Africa, the Philippines, India or South Korea.</p></li>
          <li><span>2</span><h3>Learn the game</h3><p>A short tutorial and a cultural note reviewed by local advisors.</p></li>
          <li><span>3</span><h3>Play your way</h3><p>Private rooms with friends, a bot when you&rsquo;re solo, or async turns across time zones.</p></li>
          <li><span>4</span><h3>Earn the stamp</h3><p>Qualifying play earns a country stamp. Stamps are earned, never bought.</p></li>
        </ol>
      </section>

      <section className="section promise">
        <div>
          <p className="eyebrow">Our promise</p>
          <h2>Cultural discovery that happens to be multiplayer.</h2>
          <p>
            No gambling mechanics, no loot boxes, no pay-to-win. Preset phrases instead of free-text chat with
            strangers, guest play without registration, and rules checked with cultural advisors before they ship.
          </p>
        </div>
        <ul>
          <li>✓ Child-safe by design</li>
          <li>✓ Stamps &amp; souvenirs are earn-only</li>
          <li>✓ Original artwork, documented provenance</li>
          <li>✓ Fast on mid-range phones &amp; slow networks</li>
        </ul>
      </section>

      <section className="cta">
        <GlobeMark size={56} />
        <h2>Your first stamp is waiting.</h2>
        <p>Wave 1 is being built one game at a time. Start with a destination above — the journey collects itself.</p>
        <a className="btn btn-light" href="#destinations">Explore destinations <span aria-hidden="true">→</span></a>
      </section>

      <footer>
        <div className="brand">
          <GlobeMark size={34} />
          <span><small>{copy.brandTop}</small><strong>{copy.brandBottom}</strong></span>
        </div>
        <p>Play the world. Collect the journey.</p>
        <nav aria-label="Footer">
          <a href="#destinations">Countries</a>
          <a href="#games">Games</a>
          <a href="#passport">My Passport</a>
        </nav>
      </footer>
    </main>
  );
}
