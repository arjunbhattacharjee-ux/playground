"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import type { MqttClient } from "mqtt";
import DrawingCanvas, { type CanvasApi, type Segment } from "@/components/DrawingCanvas";
import { GlobeMark } from "@/components/art";
import {
  isCorrectGuess,
  makeRoomCode,
  movieHint,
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

// Rooms relay through a public MQTT broker over secure WebSockets. This works
// across home Wi-Fi and mobile networks without accounts or a game server;
// the host device stays authoritative for state, timer and scoring. Anyone
// with the room code can join, so codes should only be shared with players.
// 443 first: standard HTTPS port passes restrictive networks/firewalls.
const BROKER_URLS = [
  "wss://mqtt.iotbhai.io:443/mqtt",
  "wss://mqtt.eclipseprojects.io:443/mqtt",
  "wss://broker.emqx.io:8084/mqtt",
  "wss://broker.hivemq.com:8884/mqtt",
  "wss://test.mosquitto.org:8081",
];
const topicBase = (code: string) => `pwg/bp/v1/${code.toUpperCase()}`;

function toPublic(state: HostState, includeMovie: boolean): PublicState {
  const { movie, usedTitles: _u, lastDrawerId: _l, ...rest } = state;
  return {
    ...rest,
    movieTitle: includeMovie && movie ? movie.title : state.phase === "reveal" && movie ? movie.title : null,
    hint: movie ? movieHint(movie) : null,
  };
}

async function connectBroker(clientId: string): Promise<MqttClient> {
  const mqtt = (await import("mqtt")).default;
  let lastError: unknown = null;
  for (const url of BROKER_URLS) {
    try {
      return await new Promise<MqttClient>((resolve, reject) => {
        const client = mqtt.connect(url, {
          clientId,
          clean: true,
          connectTimeout: 6000,
          reconnectPeriod: 2000,
          keepalive: 30,
        });
        const timer = setTimeout(() => {
          client.end(true);
          reject(new Error("broker-timeout"));
        }, 7000);
        client.once("connect", () => {
          clearTimeout(timer);
          resolve(client);
        });
        client.once("error", (err) => {
          clearTimeout(timer);
          client.end(true);
          reject(err);
        });
      });
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error("broker-unreachable");
}

export default function BollywoodPictionary() {
  const [role, setRole] = useState<Role | null>(null);
  const [tab, setTab] = useState<"create" | "join" | "tv">("create");
  const [pairQrUrl, setPairQrUrl] = useState<string | null>(null);
  const [pairCode, setPairCode] = useState<string | null>(null);
  const [pairParam, setPairParam] = useState<string | null>(null);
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

  const mqttRef = useRef<MqttClient | null>(null);
  const roomCodeRef = useRef<string>("");
  const hostStateRef = useRef<HostState | null>(null);
  const clientStateRef = useRef<PublicState | null>(null);
  const canvasApiRef = useRef<CanvasApi | null>(null);
  const pendingSegmentsRef = useRef<Segment[]>([]);
  const myPlayerIdRef = useRef<string>("");
  const lastSeenRef = useRef<Map<string, number>>(new Map());
  const tvSeenRef = useRef<Map<string, number>>(new Map());
  const timersRef = useRef<ReturnType<typeof setInterval>[]>([]);
  const autoJoinedRef = useRef(false);

  const applySegmentBuffered = (seg: Segment) => {
    if (canvasApiRef.current) canvasApiRef.current.applySegment(seg);
    else pendingSegmentsRef.current.push(seg);
  };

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

  const publish = useCallback((topic: string, msg: unknown, qos: 0 | 1 = 0) => {
    mqttRef.current?.publish(topic, JSON.stringify(msg), { qos });
  }, []);

  const broadcast = useCallback(
    (state: HostState) => {
      const base = topicBase(state.roomCode);
      state.players.forEach((p) => {
        publish(`${base}/to-${p.id}`, { type: "state", state: toPublic(state, p.id === state.drawerId) }, 1);
      });
      publish(`${base}/tv`, { type: "state", state: toPublic(state, false) }, 1);
    },
    [publish]
  );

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

  const relayToOthers = useCallback(
    (msg: Record<string, unknown>) => {
      if (!roomCodeRef.current) return;
      publish(`${topicBase(roomCodeRef.current)}/all`, { ...msg, senderId: "host" });
    },
    [publish]
  );

  const sendToHost = useCallback(
    (msg: Record<string, unknown>) => {
      if (!roomCodeRef.current || !mqttRef.current) return;
      publish(
        `${topicBase(roomCodeRef.current)}/to-host`,
        { ...msg, senderId: myPlayerIdRef.current },
        msg.type === "segment" ? 0 : 1
      );
    },
    [publish]
  );

  // Host timer expiry + presence pruning
  useEffect(() => {
    if (role !== "host") return;
    const t = setInterval(() => {
      const s = hostStateRef.current;
      if (!s) return;
      if (s.phase === "drawing" && s.endsAt && Date.now() >= s.endsAt) {
        updateHost((d) => {
          d.phase = "reveal";
          d.endsAt = null;
          d.lastResult = "Time's up! Nobody guessed it.";
        });
        return;
      }
      const cutoff = Date.now() - 180000; // 3-min grace: phone lock / app switch shouldn't log a player out
      let changed = false;
      s.players.forEach((p) => {
        if (p.connected && (lastSeenRef.current.get(p.id) || 0) < cutoff) changed = true;
      });
      const tvAlive = [...tvSeenRef.current.values()].filter((ts) => ts >= cutoff).length;
      if (tvAlive !== s.tvCount) changed = true;
      if (changed) {
        updateHost((d) => {
          d.players.forEach((p) => {
            if ((lastSeenRef.current.get(p.id) || 0) < cutoff) p.connected = false;
          });
          d.tvCount = tvAlive;
        });
      }
    }, 1000);
    return () => clearInterval(t);
  }, [role, updateHost]);

  const handleHostMessage = useCallback(
    (msg: any) => {
      const s = hostStateRef.current;
      if (!s || !msg || typeof msg.type !== "string" || !msg.senderId) return;
      const senderId = String(msg.senderId);
      const base = topicBase(s.roomCode);

      if (msg.type === "hello" || msg.type === "ping") {
        if (msg.role === "tv") {
          tvSeenRef.current.set(senderId, Date.now());
          if (msg.type === "hello") {
            updateHost((d) => { d.tvCount = tvSeenRef.current.size; });
            const latest = hostStateRef.current!;
            publish(`${base}/tv`, { type: "state", state: toPublic(latest, false) }, 1);
            const segments = canvasApiRef.current?.getSegments() || [];
            if (segments.length) publish(`${base}/tv`, { type: "segments", segments }, 1);
          }
          return;
        }
        lastSeenRef.current.set(senderId, Date.now());
        if (msg.type === "ping") {
          const existing = s.players.find((p) => p.id === senderId);
          if (existing && !existing.connected) updateHost((d) => { const p = d.players.find((pl) => pl.id === senderId); if (p) p.connected = true; });
        }
        if (msg.type === "hello" && typeof msg.name === "string") {
          updateHost((d) => {
            const existing = d.players.find((p) => p.id === senderId);
            // Reclaim an away seat with the same name (e.g. player closed the
            // tab and rejoined) so scores carry over without a duplicate.
            const awaySeat = !existing
              ? d.players.find((p) => !p.connected && p.name.toLowerCase() === msg.name.trim().toLowerCase())
              : undefined;
            if (existing) {
              existing.connected = true;
              existing.name = msg.name.slice(0, 24) || existing.name;
            } else if (awaySeat) {
              if (d.drawerId === awaySeat.id) d.drawerId = senderId;
              if (d.lastDrawerId === awaySeat.id) d.lastDrawerId = senderId;
              awaySeat.id = senderId;
              awaySeat.connected = true;
            } else {
              d.players.push({ id: senderId, name: msg.name.slice(0, 24) || "Player", score: 0, connected: true });
            }
          });
          const latest = hostStateRef.current!;
          publish(`${base}/to-${senderId}`, { type: "state", state: toPublic(latest, senderId === latest.drawerId) }, 1);
          const segments = canvasApiRef.current?.getSegments() || [];
          if (segments.length) publish(`${base}/to-${senderId}`, { type: "segments", segments }, 1);
        }
        return;
      }

      if (msg.type === "bye") {
        if (msg.role === "tv") {
          tvSeenRef.current.delete(senderId);
          updateHost((d) => { d.tvCount = tvSeenRef.current.size; });
        } else {
          updateHost((d) => {
            const p = d.players.find((pl) => pl.id === senderId);
            if (p) p.connected = false;
          });
        }
        return;
      }

      lastSeenRef.current.set(senderId, Date.now());
      if (msg.type === "segment" && senderId === s.drawerId && s.phase === "drawing") {
        applySegmentBuffered(msg.segment as Segment);
        relayToOthers({ type: "segment", segment: msg.segment });
      } else if (msg.type === "clear" && senderId === s.drawerId) {
        canvasApiRef.current?.clear();
        pendingSegmentsRef.current = [];
        relayToOthers({ type: "clear" });
      } else if (msg.type === "undo" && senderId === s.drawerId) {
        canvasApiRef.current?.undoStroke(msg.strokeId);
        relayToOthers({ type: "undo", strokeId: msg.strokeId });
      } else if (msg.type === "guess" && s.phase === "drawing" && senderId !== s.drawerId) {
        const player = s.players.find((p) => p.id === senderId);
        const text = String(msg.text || "").slice(0, 80);
        if (!player || !text.trim()) return;
        const correct = s.movie ? isCorrectGuess(text, s.movie.title) : false;
        setGuesses((g) => [{ id: Math.random().toString(36).slice(2), playerId: player.id, name: player.name, text, correct }, ...g].slice(0, 30));
        publish(`${base}/to-${senderId}`, { type: "guessAck", correct }, 1);
      }
    },
    [publish, relayToOthers, updateHost]
  );

  async function createRoom() {
    if (!name.trim()) { setError("Add your name first — you're the host and referee."); return; }
    setConnecting(true); setError(null); setStatus("Creating your room…");
    const code = makeRoomCode();
    try {
      const client = await connectBroker(`pwg-host-${code}-${Math.random().toString(36).slice(2, 8)}`);
      mqttRef.current = client;
      roomCodeRef.current = code;
      const initial: HostState = {
        roomCode: code, hostName: name.trim(), players: [], phase: "lobby", round: 0,
        drawerId: null, lastDrawerId: null, movie: null, usedTitles: [], hintRevealed: false,
        endsAt: null, timeLimitSec: 60, difficulty: "all", lastResult: null, tvCount: 0,
      };
      hostStateRef.current = initial;
      client.subscribe(`${topicBase(code)}/to-host`, { qos: 1 });
      client.on("message", (_topic, payload) => {
        try { handleHostMessage(JSON.parse(payload.toString())); } catch { /* ignore */ }
      });
      client.on("reconnect", () => setStatus("Reconnecting…"));
      client.on("connect", () => setStatus(null));
      if (pairParam) {
        client.publish(
          `pwg/bp/v1/pair-${pairParam}`,
          JSON.stringify({ type: "paired", roomCode: code }),
          { qos: 1, retain: true }
        );
      }
      setHostState(initial);
      setRole("host");
      setConnecting(false);
      setStatus(null);
    } catch {
      setConnecting(false);
      setStatus(null);
      setError("Couldn't reach the room service. Check your connection and try again.");
    }
  }

  const joinRoom = useCallback(async (codeRaw: string, joinRole: "player" | "tv", playerName: string) => {
    const code = codeRaw.trim().toUpperCase();
    if (code.length < 4) { setError("Enter the room code from the host."); return; }
    if (joinRole === "player" && !playerName.trim()) { setError("Add your name to join."); return; }
    setConnecting(true); setError(null);
    setStatus(joinRole === "tv" ? "Connecting TV screen…" : "Joining room…");
    roomCodeRef.current = code;

    let playerId = sessionStorage.getItem("pwg-player-id") || "";
    if (joinRole === "tv" || !playerId) {
      playerId = (joinRole === "tv" ? "tv-" : "") + Math.random().toString(36).slice(2) + Date.now().toString(36);
      if (joinRole === "player") sessionStorage.setItem("pwg-player-id", playerId);
    }
    myPlayerIdRef.current = playerId;

    try {
      const client = await connectBroker(`pwg-${playerId}-${Math.random().toString(36).slice(2, 6)}`);
      mqttRef.current = client;
      const base = topicBase(code);
      client.subscribe([`${base}/all`, joinRole === "tv" ? `${base}/tv` : `${base}/to-${playerId}`], { qos: 1 });

      let acknowledged = false;
      const hello = () =>
        client.publish(
          `${base}/to-host`,
          JSON.stringify({ type: "hello", role: joinRole, name: playerName.trim(), senderId: playerId }),
          { qos: 1 }
        );
      hello();
      const helloTimer = setInterval(() => { if (!acknowledged) hello(); }, 2500);
      const heartbeat = setInterval(() => {
        if (acknowledged) {
          client.publish(`${base}/to-host`, JSON.stringify({ type: "ping", role: joinRole, senderId: playerId }), { qos: 0 });
        }
      }, 8000);
      timersRef.current.push(helloTimer, heartbeat);
      const onReturn = () => { if (document.visibilityState === "visible") hello(); };
      document.addEventListener("visibilitychange", onReturn);
      window.addEventListener("focus", onReturn);
      window.addEventListener("online", onReturn);

      const timeout = setTimeout(() => {
        if (!acknowledged) {
          clearInterval(helloTimer);
          setConnecting(false);
          setStatus(null);
          setError("Couldn't reach that room. Check the code — and that the host still has the room open.");
        }
      }, 20000);

      client.on("message", (_topic, payload) => {
        let data: any;
        try { data = JSON.parse(payload.toString()); } catch { return; }
        if (!data || typeof data.type !== "string") return;
        if (data.senderId && data.senderId === playerId) return;
        if (data.type === "state") {
          if (!acknowledged) {
            acknowledged = true;
            clearTimeout(timeout);
            clearInterval(helloTimer);
            setRole(joinRole);
            setConnecting(false);
            setStatus(null);
            setError(null);
          }
          if (clientStateRef.current && clientStateRef.current.round !== data.state.round) setGuessFeedback(null);
          clientStateRef.current = data.state;
          setClientState(data.state as PublicState);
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
      client.on("error", () => {
        if (!acknowledged) {
          clearTimeout(timeout);
          setConnecting(false);
          setStatus(null);
          setError("Connection problem. Check your internet and try again.");
        }
      });
    } catch {
      setConnecting(false);
      setStatus(null);
      setError("Couldn't reach the room service. Check your connection and try again.");
    }
  }, []);

  // Prefill from URL; TV links auto-connect.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const room = params.get("room");
    const pair = params.get("pair");
    if (pair) {
      setPairParam(pair.toUpperCase());
      setTab("create");
    }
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

  // TV pairing: show a QR the host scans with their phone. When the host
  // creates the room, this TV receives the room code and connects itself.
  useEffect(() => {
    if (tab !== "tv" || role) return;
    const code = makeRoomCode();
    setPairCode(code);
    let client: Awaited<ReturnType<typeof connectBroker>> | null = null;
    let cancelled = false;
    QRCode.toDataURL(`${window.location.origin}${GAME_PATH}?pair=${code}`, {
      width: 260, margin: 1, color: { dark: "#07182b", light: "#f5efe3" },
    }).then((url) => { if (!cancelled) setPairQrUrl(url); }).catch(() => {});
    connectBroker(`pwg-pair-${code}-${Math.random().toString(36).slice(2, 6)}`)
      .then((c) => {
        if (cancelled) { c.end(true); return; }
        client = c;
        c.subscribe(`pwg/bp/v1/pair-${code}`, { qos: 1 });
        c.on("message", (_topic, payload) => {
          try {
            const data = JSON.parse(payload.toString());
            if (data.type === "paired" && data.roomCode && !cancelled) {
              cancelled = true;
              c.end(true);
              joinRoom(String(data.roomCode), "tv", "");
            }
          } catch { /* ignore */ }
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      setPairQrUrl(null);
      client?.end(true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, role]);

  // ---- Host actions ----
  function startRound() {
    const s = hostStateRef.current;
    if (!s) return;
    const connected = s.players.filter((p) => p.connected);
    if (s.players.length < 2) { setError("You need at least 2 players in the room to start."); return; }
    if (connected.length < 1) { setError("All players are away right now — wait for one to come back, then start."); return; }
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
    if (!guessText.trim() || !mqttRef.current) return;
    sendToHost({ type: "guess", text: guessText.trim() });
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
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Priya" maxLength={24} autoComplete="name" />
              </label>
              {pairParam && <p className="game-status">📺 A TV is waiting to connect — create your room and it will join automatically.</p>}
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
              <div className="pair-box">
                {pairQrUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={pairQrUrl} alt="QR code for the host to scan and connect this TV" width={230} height={230} />
                ) : (
                  <p className="muted">Preparing QR code…</p>
                )}
                <p><strong>Host: scan this with your phone</strong></p>
                <p className="muted small">Create your room on your phone and this TV connects automatically. Waiting for host…</p>
                {pairCode && <p className="muted small">Pairing code: <strong>{pairCode}</strong></p>}
              </div>
              <p className="muted small pair-or">— or enter the room code —</p>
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
              Host: <strong>{display.hostName}</strong> · {display.players.length} player(s) in · {display.tvCount} TV screen(s)
            </p>
            {!isTv && (
              <div className="share-box">
                <p>Players join with code <strong className="big-code">{display.roomCode}</strong></p>
                <div className="share-actions">
                  <button className="btn btn-outline small-btn" onClick={() => copyText(joinLink, "join")}>{copied === "join" ? "Copied ✓" : "Copy player link"}</button>
                  <button className="btn btn-outline small-btn" onClick={() => copyText(tvLink, "tv")}>{copied === "tv" ? "Copied ✓" : "Copy TV link"}</button>
                  <a
                    className="btn btn-outline small-btn"
                    href={`https://wa.me/?text=${encodeURIComponent(`🎬 Join my Bollywood Pictionary room! Code: ${display.roomCode} — tap to join: ${joinLink}`)}`}
                    target="_blank" rel="noreferrer"
                  >Send via WhatsApp</a>
                  <a
                    className="btn btn-outline small-btn"
                    href={`mailto:?subject=${encodeURIComponent("Join my Bollywood Pictionary room 🎬")}&body=${encodeURIComponent(`Hi! Join my Bollywood Pictionary room.

Room code: ${display.roomCode}
Tap to join: ${joinLink}

No sign-up — just add your name.`)}`}
                  >Send via Email</a>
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
                <button className="btn btn-gold game-cta" onClick={startRound} disabled={display.players.length < 2 || display.players.filter((p) => p.connected).length < 1}>
                  {display.players.length < 2 ? "Waiting for 2+ players…" : display.players.filter((p) => p.connected).length < 1 ? "Players away — waiting for one to return…" : display.round > 0 ? "Start next round →" : "Start first round →"}
                </button>
                {display.players.length >= 2 && display.players.some((p) => !p.connected) && display.players.some((p) => p.connected) && (
                  <p className="muted small">Someone is away — you can still start. They'll rejoin the round when they come back.</p>
                )}
                {display.round > 0 && (
                  <button className="pill danger" onClick={() => updateHost((d) => { d.players.forEach((p) => { p.score = 0; }); d.usedTitles = []; })}>
                    Reset scores
                  </button>
                )}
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
                Round {display.round} · {drawer ? `${drawer.name} is drawing${drawer.connected ? "" : " (away right now — they rejoin when they return, or skip the movie)"}` : ""}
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
              onSegment={(seg) => sendToHost({ type: "segment", segment: seg })}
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
                      sendToHost({ type: "undo", strokeId: last.strokeId });
                    }
                  }}>Undo</button>
                  <button className="pill danger" onClick={() => {
                    canvasApiRef.current?.clear();
                    sendToHost({ type: "clear" });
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
                  <button className="pill danger" onClick={() => updateHost((d) => { d.players.forEach((p) => { p.score = 0; }); d.usedTitles = []; })}>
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
