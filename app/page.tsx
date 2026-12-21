"use client";

import { useEffect, useMemo, useState } from "react";
import { copy, destinations, games, type Destination } from "@/lib/content";
import { DestinationArt, Flags, GameIcon, GlobeMark, WorldMap } from "@/components/art";

export default function Home() {
  const [selected, setSelected] = useState<Destination>(destinations[2]); // India, as in the design
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [countryImages, setCountryImages] = useState<Record<string, string>>({});
  useEffect(() => {
    import("@/lib/country-images").then((m) => setCountryImages(m.countryImages)).catch(() => {});
  }, []);

  const q = query.trim().toLowerCase();
  const visibleDestinations = useMemo(
    () => destinations.filter((d) => !q || `${d.name} ${d.gamesLabel}`.toLowerCase().includes(q)),
    [q]
  );
  const liveGames = useMemo(
    () => games.filter((g) => g.href && (!q || `${g.name} ${g.destination}`.toLowerCase().includes(q))),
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
          <a className="active" href="#live-games">Games</a>
          <a href="#destinations">Countries</a>
          <a href="/passport">Your Game Passport</a>
        </nav>

        <div className="header-actions">
          <label className="search">
            <svg className="search-icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
              <circle cx="10.5" cy="10.5" r="7" />
              <path d="M16 16 L21.5 21.5" />
            </svg>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search games & countries"
              aria-label="Search games and countries"
            />
          </label>
          <button
            className="guest"
            onClick={() => setNotice("Create Avatar is under construction — right now you can only play as a guest. No sign-up needed: pick a live game and just add your name in the room.")}
            aria-label="Create Avatar (under construction — guest play only for now)"
          >
            <svg className="avatar-icon" viewBox="0 0 48 48" width="34" height="34" aria-hidden="true">
              <circle cx="24" cy="24" r="22" fill="#12315c" stroke="#d9a441" strokeWidth="2.5" />
              <path d="M10 42c2.5-6 7.5-9 14-9s11.5 3 14 9" fill="#2e8b57" />
              <circle cx="24" cy="21" r="9" fill="#f2c79b" />
              <path d="M15 20c-1-7 4-11 9-11s10 4 9 11c-2.5-4-5.5-5.5-9-5.5S17.5 16 15 20Z" fill="#26324a" />
              <rect x="15.5" y="20" width="7" height="4.6" rx="2.3" fill="#101c2e" />
              <rect x="25.5" y="20" width="7" height="4.6" rx="2.3" fill="#101c2e" />
              <path d="M22.5 21.6h3" stroke="#101c2e" strokeWidth="1.6" />
              <path d="M20.5 28c1.2 1.4 2.4 2 3.5 2s2.3-.6 3.5-2" fill="none" stroke="#8a5a2e" strokeWidth="1.8" strokeLinecap="round" />
            </svg> Create Avatar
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
              <span className="pin-icon">
                <GameIcon icon={d.id === "west-africa" ? "oware" : d.id === "philippines" ? "sungka" : d.id === "south-korea" ? "yut" : "charades"} />
              </span>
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
            <a className="btn btn-light" href="#live-games">{copy.playFriend} <span aria-hidden="true">→</span></a>
            <a className="btn btn-outline" href="#live-games">{copy.playBot} <span aria-hidden="true">→</span></a>
          </div>
          <p className="trust"><span aria-hidden="true">👥</span> {copy.trustLine1}</p>
          <p className="trust"><span aria-hidden="true">🛡</span> {copy.trustLine2}</p>
        </div>

      </section>

      <section className="section" id="live-games">
        <p className="eyebrow">Live now</p>
        <div className="section-head">
          <h2>Live games</h2>
        </div>

        {liveGames.length === 0 ? (
          <p className="empty">No live games match &ldquo;{query}&rdquo; yet — more are being built one at a time.</p>
        ) : (
          <div className="game-grid">
            {liveGames.map((g) => (
              <article className="game-card" key={g.id}>
                <div className="game-top">
                  <GameIcon icon={g.icon} />
                  <span className="badge live-badge">● Live</span>
                </div>
                <h3>{g.name}</h3>
                <p className="game-from">{g.destination}</p>
                <p>{g.blurb}</p>
                <p className="game-players">{g.players}</p>
                <a className="btn btn-gold" href={g.href}>Play now <span aria-hidden="true">→</span></a>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="section" id="destinations">
        <div className="section-head">
          <h2>Countries</h2>
          <a href="#destinations">View all countries <span aria-hidden="true">→</span></a>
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
                <span className="destination-art">
                  {countryImages[d.id] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={countryImages[d.id]} alt={`${d.name} scenery`} loading="lazy" />
                  ) : (
                    <DestinationArt art={d.art} />
                  )}
                </span>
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
        <div className="country-panel" key={selected.id} aria-live="polite">
          <div className="country-panel-head">
            <span className="country-panel-flags"><Flags id={selected.id} /></span>
            <div>
              <h3>{selected.name}</h3>
              <p>{selected.intro}</p>
            </div>
          </div>
          <ul className="country-games">
            {games.filter((g) => g.destination === selected.name).map((g) => (
              <li key={g.id} className="country-game">
                <span className="country-game-icon"><GameIcon icon={g.icon} /></span>
                <span className="country-game-text">
                  <strong>{g.name}</strong>
                  <small>{g.players}</small>
                </span>
                {g.href ? (
                  <a className="btn btn-gold small-btn" href={g.href}>Play now <span aria-hidden="true">→</span></a>
                ) : (
                  <button className="soon-pill" onClick={() => comingSoon(g.name)}>Coming soon</button>
                )}
              </li>
            ))}
          </ul>
        </div>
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
          <a href="#live-games">Games</a>
          <a href="#destinations">Countries</a>
          <a href="/passport">Your Game Passport</a>
        </nav>
      </footer>
    </main>
  );
}
