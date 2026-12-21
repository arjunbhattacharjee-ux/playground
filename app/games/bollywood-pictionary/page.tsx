"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import type { DataConnection, Peer } from "peerjs";
import DrawingCanvas, { type CanvasApi, type Segment } from "@/components/DrawingCanvas";
import { GlobeMark } from "@/components/art";
import {
  isCorrectGuess,
  makeRoomCode,
  movieHint,
  peerIdForRoom,
  pickMovie,
  type Difficulty,
  type Movie,
} from "@/lib/bollywood";

type Role = "host" | "player" | "tv";
type Phase = "lobby" | "drawing" | "reveal";
type Player = { id: string; name: string; score: number; connected: boolean };

type HostState = {
  roomCode: string;
  hostName: string;
  players: Player[];
  phase: Phase;
  round: number;
  drawerId: string | null;
  lastDrawerId: string | null;
  movie: Movie | null;
  usedTitles: string[];
  hintRevealed: boolean;
  endsAt: number | null;
  timeLimitSec: number;
  difficulty: Difficulty;
  lastResult: string | null;
  tvCount: number;
};

type PublicState = Omit<HostState, "movie" | "usedTitles" | "lastDrawerId"> & {
  movieTitle: string | null;
  hint: string | null;
};

type Guess = { id: string; playerId: string; name: string; text: string; correct: boolean };

const COLORS = ["#1b2a4a", "#c63b3b", "#e07b2a", "#d9a441", "#2e8b57", "#2470a0", "#7a4a9e", "#e5639e"];
const GAME_PATH = "/games/bollywood-pictionary";
// STUN + TURN relays so phones/TVs can connect across home Wi-Fi and mobile
// networks where a direct peer connection is blocked by NAT.
const PEER_CONFIG = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "turn:openrelay.metered.ca:80", username: "openrelayproject", credential: "openrelayproject" },
    { urls: "turn:openrelay.metered.ca:443", username: "openrelayproject", credential: "openrelayproject" },
    { urls: "turn:openrelay.metered.ca:443?transport=tcp", username: "openrelayproject", credential: "openrelayproject" },
  ],
};

function toPublic(state: HostState, includeMovie: boolean): PublicState {
  const { movie, usedTitles: _u, lastDrawerId: _l, ...rest } = state;
  return {
    ...rest,
    movieTitle: includeMovie && movie ? movie.title : state.phase === "reveal" && movie ? movie.title : null,
    hint: movie ? movieHint(movie) : null,
  };
}

export default function BollywoodPictionary() {
  const [role, setRole] = useState<Role | null>(null);
  const [tab, setTab] = useState<"create" | "join" | "tv">("create");
  const [name, setName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);

  const [hostState, setHostState] = useState<HostState | null>(null);
  const [clientState, setClientState] = useState<PublicState | null>(null);
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [guessText, setGuessText] = useState("");
  const [guessFeedback, setGuessFeedback] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const [color, setColor] = useState(COLORS[0]);
  const [brushWidth, setBrushWidth] = useState(8);
  const [erasing, setErasing] = useState(false);

  const peerRef = useRef<Peer | null>(null);
  const hostConnsRef = useRef<Map<string, { conn: DataConnection; role: Role; playerId?: string }>>(new Map());
  const clientConnRef = useRef<DataConnection | null>(null);
  const hostStateRef = useRef<HostState | null>(null);
  const canvasApiRef = useRef<CanvasApi | null>(null);
  const pendingSegmentsRef = useRef<Segment[]>([]);
  const applySegmentBuffered = (seg: Segment) => {
    if (canvasApiRef.current) canvasApiRef.current.applySegment(seg);
    else pendingSegmentsRef.current.push(seg);
  };
  const myPlayerIdRef = useRef<string>("");
  const clientStateRef = useRef<PublicState | null>(null);
  const autoJoinedRef = useRef(false);

  const display: PublicState | null = role === "host" && hostState ? toPublic(hostState, true) : clientState;
  const me = display?.players.find((p) => p.id === myPlayerIdRef.current) || null;
  const drawer = display?.players.find((p) => p.id === display.drawerId) || null;
  const iAmDrawer = role === "player" && !!display && display.drawerId === myPlayerIdRef.current;
  const secondsLeft = display?.endsAt ? Math.max(0, Math.ceil((display.endsAt - now) / 1000)) : null;

  const joinLink = display ? `${window.location.origin}${GAME_PATH}?room=${display.roomCode}` : "";
  const tvLink = display ? `${window.location.origin}${GAME_PATH}?room=${display.roomCode}&role=tv` : "";

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!display || role === "player") return;
    QRCode.toDataURL(joinLink, { width: 220, margin: 1, color: { dark: "#07182b", light: "#f5efe3" } })
      .then(setQrUrl)
      .catch(() => setQrUrl(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [display?.roomCode, role]);

  const broadcast = useCallback((state: HostState) => {
    hostConnsRef.current.forEach(({ conn, role: connRole, playerId }) => {
      if (!conn.open) return;
      const includeMovie = connRole === "player" && playerId === state.drawerId;
      conn.send({ type: "state", state: toPublic(state, includeMovie) });
    });
  }, []);

  const updateHost = useCallback(
    (mutate: (draft: HostState) => void) => {
      const current = hostStateRef.current;
      if (!current) return null;
      const next: HostState = JSON.parse(JSON.stringify(current));
      mutate(next);
      hostStateRef.current = next;
      setHostState(next);
      broadcast(next);
      return next;
    },
    [broadcast]
  );

  const relayToOthers = useCallback((msg: unknown, exceptConnId?: string) => {
    hostConnsRef.current.forEach(({ conn }, connId) => {
      if (conn.open && connId !== exceptConnId) conn.send(msg);
    });
  }, []);

  // Host timer expiry
  useEffect(() => {
    if (role !== "host") return;
    const t = setInterval(() => {
      const s = hostStateRef.current;
      if (s && s.phase === "drawing" && s.endsAt && Date.now() >= s.endsAt) {
        updateHost((d) => {
          d.phase = "reveal";
          d.endsAt = null;
          d.lastResult = "Time's up! Nobody guessed it.";
        });
      }
    }, 500);
    return () => clearInterval(t);
  }, [role, updateHost]);

  const handleHostMessage = useCallback(
    (conn: DataConnection, msg: any) => {
      const s = hostStateRef.current;
      if (!s || !msg || typeof msg.type !== "string") return;
      const entry = hostConnsRef.current.get(conn.connectionId);

      if (msg.type === "hello") {
        const connRole: Role = msg.role === "tv" ? "tv" : "player";
        hostConnsRef.current.set(conn.connectionId, { conn, role: connRole, playerId: msg.playerId });
        if (connRole === "player" && msg.playerId && typeof msg.name === "string") {
          updateHost((d) => {
            const existing = d.players.find((p) => p.id === msg.playerId);
            if (existing) {
              existing.connected = true;
              existing.name = msg.name.slice(0, 24) || existing.name;
            } else {
              d.players.push({ id: msg.playerId, name: msg.name.slice(0, 24) || "Player", score: 0, connected: true });
            }
          });
        } else if (connRole === "tv") {
          updateHost((d) => { d.tvCount = [...hostConnsRef.current.values()].filter((c) => c.role === "tv").length; });
        }
        const latest = hostStateRef.current!;
        conn.send({
          type: "state",
          state: toPublic(latest, connRole === "player" && msg.playerId === latest.drawerId),
        });
        const segments = canvasApiRef.current?.getSegments() || [];
        if (segments.length) conn.send({ type: "segments", segments });
        return;
      }

      if (!entry) return;
      if (msg.type === "segment" && entry.playerId === s.drawerId && s.phase === "drawing") {
        applySegmentBuffered(msg.segment as Segment);
        relayToOthers({ type: "segment", segment: msg.segment }, conn.connectionId);
      } else if (msg.type === "clear" && entry.playerId === s.drawerId) {
        canvasApiRef.current?.clear(); pendingSegmentsRef.current = [];
        relayToOthers({ type: "clear" }, conn.connectionId);
      } else if (msg.type === "undo" && entry.playerId === s.drawerId) {
        canvasApiRef.current?.undoStroke(msg.strokeId);
        relayToOthers({ type: "undo", strokeId: msg.strokeId }, conn.connectionId);
      } else if (msg.type === "guess" && entry.playerId && s.phase === "drawing" && entry.playerId !== s.drawerId) {
        const player = s.players.find((p) => p.id === entry.playerId);
        const text = String(msg.text || "").slice(0, 80);
        if (!player || !text.trim()) return;
        const correct = s.movie ? isCorrectGuess(text, s.movie.title) : false;
        setGuesses((g) => [{ id: Math.random().toString(36).slice(2), playerId: player.id, name: player.name, text, correct }, ...g].slice(0, 30));
        conn.send({ type: "guessAck", correct });
      }
    },
    [relayToOthers, updateHost]
  );

  async function createRoom() {
    if (!name.trim()) { setError("Add your name first — you're the host and referee."); return; }
    setConnecting(true); setError(null); setStatus("Creating your room…");
    const { default: Peer } = await import("peerjs");
    let attempts = 0;
    const tryCreate = () => {
      attempts++;
      const code = makeRoomCode();
      const peer = new Peer(peerIdForRoom(code), { debug: 0, config: PEER_CONFIG });
      peerRef.current = peer;
      peer.on("open", () => {
        const initial: HostState = {
          roomCode: code, hostName: name.trim(), players: [], phase: "lobby", round: 0,
          drawerId: null, lastDrawerId: null, movie: null, usedTitles: [], hintRevealed: false,
          endsAt: null, timeLimitSec: 60, difficulty: "all", lastResult: null, tvCount: 0,
        };
        hostStateRef.current = initial;
        setHostState(initial);
        setRole("host");
        setConnecting(false);
        setStatus(null);
      });
      peer.on("connection", (conn) => {
        conn.on("data", (data) => handleHostMessage(conn, data));
        conn.on("close", () => {
          const entry = hostConnsRef.current.get(conn.connectionId);
          hostConnsRef.current.delete(conn.connectionId);
          if (entry?.role === "player" && entry.playerId) {
            updateHost((d) => {
              const p = d.players.find((pl) => pl.id === entry.playerId);
              if (p) p.connected = false;
            });
          } else if (entry?.role === "tv") {
            updateHost((d) => { d.tvCount = [...hostConnsRef.current.values()].filter((c) => c.role === "tv").length; });
          }
        });
      });
      peer.on("disconnected", () => { try { peer.reconnect(); } catch { /* noop */ } });
      peer.on("error", (err: any) => {
        if (err?.type === "unavailable-id" && attempts < 4) { peer.destroy(); tryCreate(); return; }
        setConnecting(false);
        setError("Couldn't create the room. Check your connection and try again.");
      });
    };
    tryCreate();
  }

  const joinRoom = useCallback(async (codeRaw: string, joinRole: "player" | "tv", playerName: string) => {
    const code = codeRaw.trim().toUpperCase();
    if (code.length < 4) { setError("Enter the room code from the host."); return; }
    if (joinRole === "player" && !playerName.trim()) { setError("Add your name to join."); return; }
    setConnecting(true); setError(null);
    setStatus(joinRole === "tv" ? "Connecting TV screen…" : "Joining room…");

    let playerId = sessionStorage.getItem("pwg-player-id") || "";
    if (!playerId) {
      playerId = Math.random().toString(36).slice(2) + Date.now().toString(36);
      sessionStorage.setItem("pwg-player-id", playerId);
    }
    myPlayerIdRef.current = playerId;

    const { default: Peer } = await import("peerjs");
    const peer = new Peer({ debug: 0, config: PEER_CONFIG });
    peerRef.current = peer;
    const timeout = setTimeout(() => {
      if (!clientConnRef.current?.open) {
        setConnecting(false);
        setStatus(null);
        setError("Couldn't reach that room. Check the code — and that the host still has the room open.");
      }
    }, 15000);

    peer.on("open", () => {
      const conn = peer.connect(peerIdForRoom(code), { reliable: true });
      clientConnRef.current = conn;
      conn.on("open", () => {
        clearTimeout(timeout);
        conn.send({ type: "hello", role: joinRole, playerId, name: playerName.trim() });
        setRole(joinRole);
        setConnecting(false);
        setStatus(null);
      });
      conn.on("data", (data: any) => {
        if (!data || typeof data.type !== "string") return;
        if (data.type === "state") {
          setClientState((prev) => {
            if (prev && prev.round !== data.state.round) setGuessFeedback(null);
            return data.state as PublicState;
          });
          if (data.state.phase === "drawing" && canvasApiRef.current && data.state.round !== (clientStateRef.current?.round ?? -1)) {
            // new round: board is cleared by host message too; nothing needed here
          }
          clientStateRef.current = data.state;
        } else if (data.type === "segment") {
          applySegmentBuffered(data.segment as Segment);
        } else if (data.type === "segments") {
          (data.segments as Segment[]).forEach((seg) => applySegmentBuffered(seg));
        } else if (data.type === "clear") {
          canvasApiRef.current?.clear();
          pendingSegmentsRef.current = [];
        } else if (data.type === "undo") {
          canvasApiRef.current?.undoStroke(data.strokeId);
        } else if (data.type === "guessAck") {
          setGuessFeedback(data.correct ? "🎉 That's correct! The host will award the points." : "Not quite — keep guessing!");
        }
      });
      conn.on("close", () => setError("Disconnected from the room. The host may have closed it — rejoin with the same code to continue."));
    });
    peer.on("error", (err: any) => {
      clearTimeout(timeout);
      setConnecting(false);
      setStatus(null);
      setError(
        err?.type === "peer-unavailable"
          ? "Room not found. Check the code — and that the host still has the room open."
          : "Connection problem. Check your internet and try again."
      );
    });
  }, []);

  // Prefill from URL; TV links auto-connect.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const room = params.get("room");
    const savedName = localStorage.getItem("pwg-name") || "";
    if (savedName) setName(savedName);
    if (room) {
      setJoinCode(room.toUpperCase());
      if (params.get("role") === "tv") {
        setTab("tv");
        if (!autoJoinedRef.current) {
          autoJoinedRef.current = true;
          joinRoom(room, "tv", "");
        }
      } else {
        setTab("join");
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (name.trim()) localStorage.setItem("pwg-name", name.trim());
  }, [name]);

  // ---- Host actions ----
  function startRound() {
    const s = hostStateRef.current;
    if (!s) return;
    const connected = s.players.filter((p) => p.connected);
    if (connected.length < 2) { setError("You need at least 2 players in the room to start."); return; }
    setError(null);
    // Next drawer in join order after the previous drawer.
    let nextDrawer = connected[0];
    if (s.lastDrawerId) {
      const idx = s.players.findIndex((p) => p.id === s.lastDrawerId);
      for (let i = 1; i <= s.players.length; i++) {
        const candidate = s.players[(idx + i) % s.players.length];
        if (candidate.connected) { nextDrawer = candidate; break; }
      }
    }
    const movie = pickMovie(s.difficulty, s.usedTitles);
    canvasApiRef.current?.clear();
    relayToOthers({ type: "clear" });
    setGuesses([]);
    updateHost((d) => {
      d.phase = "drawing";
      d.round += 1;
      d.drawerId = nextDrawer.id;
      d.lastDrawerId = nextDrawer.id;
      d.movie = movie;
      d.usedTitles = [...d.usedTitles, movie.title];
      d.hintRevealed = false;
      d.endsAt = Date.now() + d.timeLimitSec * 1000;
      d.lastResult = null;
    });
  }

  function awardPoints(guesserId: string) {
    const s = hostStateRef.current;
    if (!s || s.phase !== "drawing" || !s.drawerId) return;
    const guesser = s.players.find((p) => p.id === guesserId);
    const drawerPlayer = s.players.find((p) => p.id === s.drawerId);
    if (!guesser || !drawerPlayer) return;
    updateHost((d) => {
      d.players.forEach((p) => {
        if (p.id === guesserId) p.score += 1;
        if (p.id === d.drawerId) p.score += 1;
      });
      d.phase = "reveal";
      d.endsAt = null;
      d.lastResult = `${guesser.name} guessed it! +1 to ${guesser.name} and +1 to ${drawerPlayer.name} for drawing.`;
    });
  }

  function endRoundNoGuess() {
    updateHost((d) => {
      d.phase = "reveal";
      d.endsAt = null;
      d.lastResult = "No one guessed it this time. No points.";
    });
  }

  function skipMovie() {
    const s = hostStateRef.current;
    if (!s || s.phase !== "drawing") return;
    const movie = pickMovie(s.difficulty, s.usedTitles);
    canvasApiRef.current?.clear();
    relayToOthers({ type: "clear" });
    setGuesses([]);
    updateHost((d) => {
      d.movie = movie;
      d.usedTitles = [...d.usedTitles, movie.title];
      d.hintRevealed = false;
      d.endsAt = Date.now() + d.timeLimitSec * 1000;
    });
  }

  function sendGuess(e: React.FormEvent) {
    e.preventDefault();
    if (!guessText.trim() || !clientConnRef.current?.open) return;
    clientConnRef.current.send({ type: "guess", text: guessText.trim() });
    setGuessText("");
    setGuessFeedback("Guess sent to the host…");
  }

  function copyText(text: string, label: string) {
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(label);
      setTimeout(() => setCopied(null), 2000);
    }).catch(() => setCopied(null));
  }

  const sortedPlayers = useMemo(
    () => [...(display?.players || [])].sort((a, b) => b.score - a.score),
    [display?.players]
  );

  const scoreboard = (big = false) => (
    <div className={`scoreboard ${big ? "big" : ""}`}>
      <h3>Scores</h3>
      {sortedPlayers.length === 0 && <p className="muted">No players yet.</p>}
      <ol>
        {sortedPlayers.map((p) => (
          <li key={p.id} className={display?.drawerId === p.id && display.phase === "drawing" ? "drawing-now" : ""}>
            <span>
              {p.name}
              {display?.drawerId === p.id && display.phase === "drawing" ? " ✏️" : ""}
              {!p.connected ? " (away)" : ""}
            </span>
            <strong>{p.score}</strong>
          </li>
        ))}
      </ol>
    </div>
  );

  const timerBadge = display?.phase === "drawing" && secondsLeft !== null && (
    <div className={`timer-badge ${secondsLeft <= 10 ? "urgent" : ""}`} aria-live="polite">
      {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}
    </div>
  );

  // ---- Entry screen ----
  if (!role || !display) {
    return (
      <main className="game-shell">
        <header className="game-header">
          <a href="/" className="brand"><GlobeMark size={36} /><span><small>Passport to the</small><strong>World&rsquo;s Games</strong></span></a>
          <a className="back-link" href="/#games">← All games</a>
        </header>

        <section className="game-hero">
          <p className="eyebrow">India · Party game</p>
          <h1>Bollywood Pictionary</h1>
          <p className="game-sub">
            One host runs the room, players draw Bollywood movies on their phones, and the TV shows the
            live painting and scores. No login — just a name and a room code.
          </p>
          <ol className="game-how">
            <li><strong>Host</strong> creates a room and sets the time limit (1 or 3 minutes).</li>
            <li><strong>Players</strong> join with the code. The drawer sees the movie on their phone and draws.</li>
            <li><strong>TV screen</strong> shows the drawing and scores for the whole room.</li>
            <li>Guess correctly and <strong>you and the drawer each get a point</strong> — the host awards it.</li>
          </ol>
        </section>

        <section className="entry-card">
          <div className="entry-tabs" role="tablist" aria-label="How are you joining?">
            <button role="tab" aria-selected={tab === "create"} className={tab === "create" ? "active" : ""} onClick={() => setTab("create")}>🎬 Host a room</button>
            <button role="tab" aria-selected={tab === "join"} className={tab === "join" ? "active" : ""} onClick={() => setTab("join")}>✏️ Join as player</button>
            <button role="tab" aria-selected={tab === "tv"} className={tab === "tv" ? "active" : ""} onClick={() => setTab("tv")}>📺 TV screen</button>
          </div>

          {error && <p className="game-error" role="alert">{error}</p>}
          {status && <p className="game-status" role="status">{status}</p>}

          {tab === "create" && (
            <form onSubmit={(e) => { e.preventDefault(); createRoom(); }}>
              <label>Your name (host &amp; referee)
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Arjun" maxLength={24} autoComplete="name" />
              </label>
              <p className="muted small">You&rsquo;ll see each movie, run the timer, and award points. Keep this tab open — the room lives on your device.</p>
              <button className="btn btn-gold game-cta" disabled={connecting}>{connecting ? "Creating…" : "Create room →"}</button>
            </form>
          )}
          {tab === "join" && (
            <form onSubmit={(e) => { e.preventDefault(); joinRoom(joinCode, "player", name); }}>
              <label>Your name
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Priya" maxLength={24} autoComplete="name" />
              </label>
              <label>Room code
                <input value={joinCode} onChange={(e) => setJoinCode(e.target.value.toUpperCase())} placeholder="ABC123" maxLength={8} className="code-input" />
              </label>
              <button className="btn btn-gold game-cta" disabled={connecting}>{connecting ? "Joining…" : "Join room →"}</button>
            </form>
          )}
          {tab === "tv" && (
            <form onSubmit={(e) => { e.preventDefault(); joinRoom(joinCode, "tv", ""); }}>
              <p className="muted">Open this on the TV browser. It shows the live drawing, timer and scores — never the movie name.</p>
              <label>Room code
                <input value={joinCode} onChange={(e) => setJoinCode(e.target.value.toUpperCase())} placeholder="ABC123" maxLength={8} className="code-input" />
              </label>
              <button className="btn btn-gold game-cta" disabled={connecting}>{connecting ? "Connecting…" : "Connect TV screen →"}</button>
            </form>
          )}
        </section>
      </main>
    );
  }

  // ---- In-room screens ----
  const isTv = role === "tv";
  return (
    <main className={`game-shell ${isTv ? "tv-shell" : ""}`}>
      <header className="game-header">
        <a href="/" className="brand"><GlobeMark size={isTv ? 44 : 34} /><span><small>India</small><strong>Bollywood Pictionary</strong></span></a>
        <div className="room-chip">
          Room <strong>{display.roomCode}</strong>
          {timerBadge}
        </div>
      </header>

      {error && <p className="game-error" role="alert">{error}</p>}

      {display.phase === "lobby" && (
        <section className="lobby-grid">
          <div className="panel">
            <h2>{isTv ? "Waiting for the host to start…" : role === "host" ? "Your room is ready 🎬" : `You're in, ${me?.name || "player"}!`}</h2>
            <p className="muted">
              Host: <strong>{display.hostName}</strong> · {display.players.filter((p) => p.connected).length} player(s) in · {display.tvCount} TV screen(s)
            </p>
            {!isTv && (
              <div className="share-box">
                <p>Players join with code <strong className="big-code">{display.roomCode}</strong></p>
                <div className="share-actions">
                  <button className="btn btn-outline small-btn" onClick={() => copyText(joinLink, "join")}>{copied === "join" ? "Copied ✓" : "Copy player link"}</button>
                  <button className="btn btn-outline small-btn" onClick={() => copyText(tvLink, "tv")}>{copied === "tv" ? "Copied ✓" : "Copy TV link"}</button>
                </div>
                {qrUrl && role === "host" && (
                  <div className="qr-box">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={qrUrl} alt="QR code to join this room" width={160} height={160} />
                    <p className="muted small">Players scan to join</p>
                  </div>
                )}
              </div>
            )}
            {isTv && qrUrl && (
              <div className="qr-box tv-qr">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qrUrl} alt="QR code to join this room" width={220} height={220} />
                <p>Scan to join · Code <strong className="big-code">{display.roomCode}</strong></p>
              </div>
            )}

            {role === "host" && (
              <div className="host-settings">
                <div>
                  <h3>Time per movie</h3>
                  <div className="pill-row">
                    {[60, 180].map((sec) => (
                      <button key={sec} className={display.timeLimitSec === sec ? "pill active" : "pill"}
                        onClick={() => updateHost((d) => { d.timeLimitSec = sec; })}>
                        {sec === 60 ? "1 minute" : "3 minutes"}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <h3>Movie difficulty</h3>
                  <div className="pill-row">
                    {(["all", "easy", "medium", "hard"] as Difficulty[]).map((level) => (
                      <button key={level} className={display.difficulty === level ? "pill active" : "pill"}
                        onClick={() => updateHost((d) => { d.difficulty = level; })}>
                        {level[0].toUpperCase() + level.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>
                <button className="btn btn-gold game-cta" onClick={startRound} disabled={display.players.filter((p) => p.connected).length < 2}>
                  {display.players.filter((p) => p.connected).length < 2 ? "Waiting for 2+ players…" : "Start first round →"}
                </button>
              </div>
            )}
            {role === "player" && <p className="muted">The host will start the round. When it&rsquo;s your turn, the movie appears here and you draw on your phone.</p>}
          </div>
          {scoreboard(isTv)}
        </section>
      )}

      {(display.phase === "drawing" || display.phase === "reveal") && (
        <section className={isTv ? "tv-stage" : "play-grid"}>
          <div className="stage-main">
            <div className="stage-head">
              <h2>
                Round {display.round} · {drawer ? `${drawer.name} is drawing` : ""}
              </h2>
              {timerBadge}
            </div>

            {iAmDrawer && display.phase === "drawing" && (
              <p className="movie-secret">🎬 Your movie: <strong>{display.movieTitle}</strong><span>Don&rsquo;t say it out loud!</span></p>
            )}
            {role === "host" && display.phase === "drawing" && (
              <p className="movie-secret host-secret">Movie (only you &amp; the drawer see this): <strong>{display.movieTitle}</strong></p>
            )}
            {display.hintRevealed && display.phase === "drawing" && (
              <p className="hint-line">Hint: {display.hint}</p>
            )}
            {display.phase === "reveal" && (
              <div className="reveal-banner">
                <p className="reveal-movie">🎬 {display.movieTitle}</p>
                <p>{display.lastResult}</p>
              </div>
            )}

            <DrawingCanvas
              editable={iAmDrawer && display.phase === "drawing"}
              color={color}
              brushWidth={brushWidth}
              erasing={erasing}
              registerApi={(api) => {
                canvasApiRef.current = api;
                pendingSegmentsRef.current.forEach((seg) => api.applySegment(seg));
                pendingSegmentsRef.current = [];
              }}
              onSegment={(seg) => clientConnRef.current?.send({ type: "segment", segment: seg })}
            />

            {iAmDrawer && display.phase === "drawing" && (
              <div className="draw-tools">
                <div className="swatches">
                  {COLORS.map((c) => (
                    <button key={c} aria-label={`Colour ${c}`} className={color === c && !erasing ? "swatch active" : "swatch"}
                      style={{ background: c }} onClick={() => { setColor(c); setErasing(false); }} />
                  ))}
                </div>
                <div className="pill-row">
                  {[4, 8, 16].map((w) => (
                    <button key={w} className={brushWidth === w && !erasing ? "pill active" : "pill"} onClick={() => { setBrushWidth(w); setErasing(false); }}>
                      {w === 4 ? "Thin" : w === 8 ? "Medium" : "Thick"}
                    </button>
                  ))}
                  <button className={erasing ? "pill active" : "pill"} onClick={() => setErasing(!erasing)}>Eraser</button>
                  <button className="pill" onClick={() => {
                    const segs = canvasApiRef.current?.getSegments() || [];
                    const last = segs[segs.length - 1];
                    if (last) {
                      canvasApiRef.current?.undoStroke(last.strokeId);
                      clientConnRef.current?.send({ type: "undo", strokeId: last.strokeId });
                    }
                  }}>Undo</button>
                  <button className="pill danger" onClick={() => {
                    canvasApiRef.current?.clear();
                    clientConnRef.current?.send({ type: "clear" });
                  }}>Clear</button>
                </div>
              </div>
            )}

            {role === "player" && !iAmDrawer && display.phase === "drawing" && (
              <form className="guess-form" onSubmit={sendGuess}>
                <input value={guessText} onChange={(e) => setGuessText(e.target.value)} placeholder="Type your guess (or shout it out!)" maxLength={80} aria-label="Your guess" />
                <button className="btn btn-gold" type="submit">Guess</button>
                {guessFeedback && <p className="guess-feedback" role="status">{guessFeedback}</p>}
              </form>
            )}
          </div>

          <aside className="stage-side">
            {scoreboard(isTv)}

            {role === "host" && display.phase === "drawing" && (
              <div className="panel host-controls">
                <h3>Who guessed it?</h3>
                <p className="muted small">Tap the player — they and {drawer?.name} each get +1.</p>
                <div className="award-list">
                  {display.players.filter((p) => p.id !== display.drawerId).map((p) => (
                    <button key={p.id} className="btn btn-outline award-btn" onClick={() => awardPoints(p.id)}>
                      🏆 {p.name} guessed it
                    </button>
                  ))}
                </div>
                {guesses.length > 0 && (
                  <div className="guess-feed">
                    <h4>Typed guesses</h4>
                    <ul>
                      {guesses.map((g) => (
                        <li key={g.id} className={g.correct ? "correct" : ""}>
                          <strong>{g.name}:</strong> {g.text} {g.correct ? "✓ correct" : ""}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="host-secondary">
                  {!display.hintRevealed && (
                    <button className="pill" onClick={() => updateHost((d) => { d.hintRevealed = true; })}>Reveal hint</button>
                  )}
                  <button className="pill" onClick={skipMovie}>Skip movie</button>
                  <button className="pill danger" onClick={endRoundNoGuess}>End round, no points</button>
                </div>
              </div>
            )}

            {role === "host" && display.phase === "reveal" && (
              <div className="panel host-controls">
                <button className="btn btn-gold game-cta" onClick={startRound}>Next round →</button>
                <div className="host-secondary">
                  <button className="pill" onClick={() => updateHost((d) => { d.phase = "lobby"; d.drawerId = null; d.movie = null; d.lastResult = null; })}>
                    Back to lobby
                  </button>
                  <button className="pill danger" onClick={() => updateHost((d) => { d.players.forEach((p) => { p.score = 0; }); d.round = 0; d.usedTitles = []; })}>
                    Reset scores
                  </button>
                </div>
                <div className="pill-row" aria-label="Time per movie">
                  {[60, 180].map((sec) => (
                    <button key={sec} className={display.timeLimitSec === sec ? "pill active" : "pill"}
                      onClick={() => updateHost((d) => { d.timeLimitSec = sec; })}>
                      {sec === 60 ? "1 min" : "3 mins"}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isTv && display.phase === "drawing" && (
              <p className="tv-join-hint">Join with code <strong>{display.roomCode}</strong></p>
            )}
          </aside>
        </section>
      )}

      {!isTv && (
        <footer className="game-footer">
          <span>{role === "host" ? "You're the host — keep this tab open." : `Playing as ${me?.name || name}`}</span>
          <a href={GAME_PATH}>Leave room</a>
        </footer>
      )}
    </main>
  );
}
