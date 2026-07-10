import React, { useState, useEffect } from "react";
import {
  Users, Zap, Target, Hand, Dumbbell,
  Plus, RotateCcw, AlertTriangle, Info, Flame, Trophy,
  ChevronDown, Trash2, Star, Settings, X, Play, Save, Download, Copy, Upload, Check
} from "lucide-react";

/* ---------- palette ---------- */
const C = {
  bg: "#122019", panel: "#192C22", raised: "#213A2C", border: "#2E4A3A",
  text: "#ECE6D8", muted: "#9DB0A2", clay: "#CC7A4B", seam: "#D9434A",
  chalk: "#F5F2EA", good: "#86B86A", warn: "#E0A33E",
  gold: "#D9B85C", silver: "#C6CBC4", bronze: "#C0845A",
  wood: "#B07D4F", woodLt: "#DBA76A", woodDk: "#7E5533",
  grass: "#2E6B3E", dirt: "#B07A4E",
};
// per-section accent colors so each area has its own pop
const ACC = { team: "#E4A93E", hitting: "#E8663F", pitching: "#4FA6CE", fielding: "#79B85F", body: "#C98A3E" };

/* ---------- storage ---------- */
const STORE = { checks: "dugout:checks", teams: "dugout:teams", roster: "dugout:roster", pitch: "dugout:pitch", leaders: "dugout:leaders" };
// Persistence uses the browser's localStorage so everything saves on this device automatically.
function loadKey(key, fb) { try { const r = localStorage.getItem(key); return r ? JSON.parse(r) : fb; } catch { return fb; } }
function saveKey(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} }

/* ---------- helpers ---------- */
const isoToday = () => new Date().toISOString().slice(0, 10);
const addDaysISO = (iso, d) => { const dt = new Date(iso + "T00:00:00"); dt.setDate(dt.getDate() + d); return dt.toISOString().slice(0, 10); };
const fmtISO = (iso) => { try { return new Date(iso + "T00:00:00").toLocaleDateString(undefined, { month: "short", day: "numeric" }); } catch { return iso; } };
const uid = (p = "id") => p + Date.now() + Math.floor(Math.random() * 9999);
const todayShort = () => new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" });
const cleanName = (s) => s.replace(/^\d+\s*·\s*/, "").trim();
const ytUrl = (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;

/* ---------- metrics, positions, pitch smart ---------- */
const METRICS = [
  { key: "exit", label: "Exit Velo", short: "EXIT", unit: "mph", lowerBetter: false },
  { key: "pvelo", label: "Pitch Velo", short: "VELO", unit: "mph", lowerBetter: false },
  { key: "dash", label: "60 Dash", short: "60", unit: "s", lowerBetter: true },
];
const bestOf = (arr, lower) => !arr || !arr.length ? null : (lower ? Math.min(...arr.map(e => e.value)) : Math.max(...arr.map(e => e.value)));
const POS = ["P", "C", "1B", "2B", "3B", "SS", "LF", "CF", "RF", "DH", "UTIL"];
const youthLadder = [[20, 0], [35, 1], [50, 2], [65, 3], [Infinity, 4]];
const hsLadder = [[30, 0], [45, 1], [60, 2], [80, 3], [Infinity, 4]];
const collegeLadder = [[30, 0], [45, 1], [60, 2], [80, 3], [105, 4], [Infinity, 5]];
const BRACKETS = [
  { key: "9-10", label: "9-10U", max: 75, ladder: youthLadder },
  { key: "11-12", label: "11-12U", max: 85, ladder: youthLadder },
  { key: "13-14", label: "13-14U", max: 95, ladder: youthLadder },
  { key: "15-16", label: "15-16U", max: 95, ladder: hsLadder },
  { key: "17-18", label: "17-18U", max: 105, ladder: hsLadder },
  { key: "19-22", label: "College", max: 120, ladder: collegeLadder },
];
const bracketFor = (key) => BRACKETS.find(b => b.key === key) || BRACKETS[2];
const restDaysFor = (ladder, pitches) => { for (const [hi, d] of ladder) if (pitches <= hi) return d; return ladder[ladder.length - 1][1]; };

/* ---------- training content (videoTag per section adds search context) ---------- */
const L = (id, name, detail) => ({ id, name, detail });
const HITTING = { tag: "baseball hitting drill", s: [
  { kind: "info", title: "Core protocol", body: "4–5 rounds of: 10 overload (~+20%) → 10 game bat → 10 underload (~−20%). About 120–150 intent swings. The load must never break the swing." },
  { kind: "list", title: "Session Build", items: [
    L("hit-1", "Primer", "Very light implement, game-like dry swings × 10"),
    L("hit-2", "Overload underload swings", "Tee, × 4–5 rounds"),
    L("hit-3", "Regular-bat tee work", "× 10, contact quality"),
    L("hit-4", "Machine / front toss", "× rounds"),
    L("hit-5", "Pitch recognition", "Track and decide"),
  ]},
  { kind: "list", title: "Rotational Transfer", sub: "Gym ↔ cage carryover", items: [
    L("hit-6", "Med ball rotational throw", "4 × 4 / side"),
    L("hit-7", "Scoop toss", "4 × 4, hip-shoulder separation"),
    L("hit-8", "Landmine rotation", "3 × 8 / side"),
    L("hit-9", "Overhead slam", "3 × 5"),
  ]},
  { kind: "clay", title: "Coaching guardrail", body: "If the swing degrades, the weight is wrong, scale back. Exit velo runs about 1.2–1.4× bat speed, so chase bat speed and exit velo follows." },
]};
const FIELDING = { tag: "baseball fielding drill", s: [
  { kind: "info", title: "Defense is reps + footwork", body: "The lateral power and sprint work in the Body tab feeds first-step quickness. Pick your position block and get volume." },
  { kind: "list", title: "Footwork & First Step", sub: "All positions", items: [
    L("fld-1", "Agility ladder", "In-outs, lateral, icky shuffle — 2 rounds"),
    L("fld-2", "Lateral shuffle crossover", "6 / side"),
    L("fld-3", "Reaction drill", "Partner points, explode — 10"),
    L("fld-4", "Pre-pitch creep", "Sync the timing hop to pitch release"),
  ]},
  { kind: "list", title: "Infield", items: [
    L("fld-5", "Fielding triangle", "Glove out front, field through the ball"),
    L("fld-6", "Short hop reps", "Partner, close — 20"),
    L("fld-7", "Forehand and backhand picks", "10 each"),
    L("fld-8", "Transfer exchange speed", "Quick hands × 20"),
    L("fld-9", "Throw on the move", "Footwork to the bag × 10"),
    L("fld-10", "Barehand slow roller", "Do-or-die × 8"),
  ]},
  { kind: "list", title: "Outfield", items: [
    L("fld-11", "Drop step crossover routes", "6 / side"),
    L("fld-12", "Reading fly balls off the bat", "Angle routes"),
    L("fld-13", "Do-or-die ground balls", "× 8"),
    L("fld-14", "Crow hop throwing footwork", "Line up the feet × 10"),
    L("fld-15", "Long hop accuracy", "To a target × 10"),
  ]},
  { kind: "list", title: "Hands & Reactions", items: [
    L("fld-16", "Tennis ball wall reactions", "2 min"),
    L("fld-17", "Barehand short hops", "× 20"),
    L("fld-18", "Two ball drop reaction", "Partner × 10"),
  ]},
  { kind: "list", title: "Catcher", sub: "Optional block", items: [
    L("fld-19", "Catcher receiving framing", "Quiet glove, stick borderline × 20"),
    L("fld-20", "Catcher blocking", "Drop-and-smother × 15"),
    L("fld-21", "Catcher pop time transfer", "× 10"),
  ]},
]};
const MOBILITY = { tag: "baseball mobility drill", s: [
  { kind: "list", title: "Daily Dynamic Warm-Up", sub: "Before every session", items: [
    L("mob-1", "Leg swings", "Front/back & lateral, 10 each"),
    L("mob-2", "Walking spiderman with rotation", "6 / side"),
    L("mob-3", "World's greatest stretch", "5 / side"),
    L("mob-4", "Band shoulder series", "Pull-aparts, dislocates, ER — 15 each"),
    L("mob-5", "Ramp-up catch", "Easy to medium"),
  ]},
  { kind: "list", title: "Thoracic Spine", sub: "Where the 'long' delivery comes from", items: [
    L("mob-6", "Open book stretch", "8 / side, eyes follow the hand"),
    L("mob-7", "Quadruped t-spine rotation", "8 / side"),
    L("mob-8", "Bench thoracic extension", "10 reps"),
    L("mob-9", "Side-lying windmill", "8 / side"),
  ]},
  { kind: "list", title: "Hips & Ankles", items: [
    L("mob-10", "90/90 hip switches", "8 / side"),
    L("mob-11", "Half kneeling ankle rocks", "10 / side"),
    L("mob-12", "Adductor rock-backs", "10 / side"),
    L("mob-13", "Cossack squats", "6 / side"),
  ]},
  { kind: "list", title: "Arm Care Circuit", sub: "After throwing & lifting. Light, smooth, 12–20 reps", items: [
    L("mob-14", "Band external rotation", "15 / arm"),
    L("mob-15", "Side lying external rotation", "15 / arm"),
    L("mob-16", "Prone Y T W raises", "10 each"),
    L("mob-17", "Band pull-aparts", "20"),
    L("mob-18", "Face pulls", "15"),
    L("mob-19", "Wrist forearm pronation", "15 each"),
  ]},
  { kind: "list", title: "Recovery Flush", items: [
    L("mob-20", "Foam rolling", "T-spine, lats, quads, adductors, calves"),
    L("mob-21", "Box breathing", "5 min"),
    L("mob-22", "Sleep 8–9 hrs", "Biggest recovery input there is"),
  ]},
  { kind: "rule", title: "Don't over-stretch the throwing arm", body: "Never aggressively stretch into extreme external rotation or horizontal abduction. External rotation comes naturally from long toss over a season. Be patient." },
]};
const STRENGTH = { tag: "baseball strength exercise", s: [
  { kind: "info", title: "Three phases", body: "Foundation (wk 1–6): heavy compounds. Power (wk 7–12): lighter, moved fast. In-season: maintain, 1–2 short sessions, keep intensity, cut volume ~50%." },
  { kind: "list", title: "Foundation — Strength", sub: "Moderate–heavy, controlled", items: [
    L("str-1", "Trap bar deadlift", "4 × 5"), L("str-2", "Back squat", "4 × 5"),
    L("str-3", "Bulgarian split squat", "3 × 8 / leg"), L("str-4", "Incline dumbbell press", "3 × 8"),
    L("str-5", "Chest supported row", "3 × 10"), L("str-6", "Weighted pull-ups", "3 × 6"),
    L("str-7", "Reverse lunge", "3 × 8 / leg"), L("str-8", "Pallof press", "3 × 10 / side"),
  ]},
  { kind: "list", title: "Power — Explosive", sub: "Move FAST, full intent, long rest", items: [
    L("str-9", "Med ball rotational throw", "4 × 4 / side"), L("str-10", "Med ball scoop toss", "4 × 4"),
    L("str-11", "Med ball overhead slam", "4 × 5"), L("str-12", "Box jump", "4 × 3, stick it"),
    L("str-13", "Broad jump", "4 × 3"), L("str-14", "Lateral bound", "4 × 4 / side"),
    L("str-15", "Trap bar jump", "4 × 3"),
  ]},
  { kind: "list", title: "Speed & Conditioning", items: [
    L("str-16", "10 yard acceleration sprints", "6, full rest"),
    L("str-17", "Build-up sprints", "4"), L("str-18", "Sled push", "5, heavy drive"),
    L("str-19", "Deceleration landing drill", "Build the brakes first"),
  ]},
]};
const P_DYNAMICS = { tag: "pitching mechanics", s: [
  { kind: "info", title: "The 8-phase delivery", body: "Popularized by Trevor Bauer. Treat these as movements that chain into one continuous motion, not rigid positions to freeze in. Feel the sequence from the ground up." },
  { kind: "list", title: "The 8 Phases", sub: "Work one phase at a time, then let it flow", items: [
    L("dyn-1", "1 · Drift", "Move down the mound while staying back. COM eases to the plate, weight stays loaded on the back leg. Don't rush"),
    L("dyn-2", "2 · Drop", "Sink into the back hip. Hip and knee flex to load the posterior chain like a coiled spring as the lead leg lifts"),
    L("dyn-3", "3 · Rotate", "Start opening the pelvis toward the plate. Hips lead into foot strike"),
    L("dyn-4", "4 · Block", "Front leg plants and braces. The lead-leg block stops the lower half so energy transfers up the chain"),
    L("dyn-5", "5 · Separate", "Hips have turned but the shoulders stay closed. This hip-shoulder separation stores torque"),
    L("dyn-6", "6 · Load", "The arm lays back into external rotation as the scap loads. Peak arm cocking"),
    L("dyn-7", "7 · Spiral", "The trunk unwinds and flexes, whipping the arm forward through thoracic rotation"),
    L("dyn-8", "8 · Throw", "Release out front and decelerate. Finish long, let the back side come through"),
  ]},
  { kind: "clay", title: "How to use it", body: "Isolate a phase in a constraint drill (see Mechanics), feel it, then blend it back into the full motion. Don't stack cues on the mound during a game." },
]};
const P_PLYO = { tag: "plyo ball pitching drill", s: [
  { kind: "info", title: "How to use plyos", body: "Heavier balls groove a more efficient arm action. Throw them daily at sub-max intent. Only 1–2 high-intent plyo days per week, never 3. Keep constraint drills at 9 oz or lighter." },
  { kind: "list", title: "The Routine", sub: "Reverse throws always go first", items: [
    L("ply-1", "Reverse throws", "Posterior shoulder + t-spine. Upright, rock to release, torso only, thumbs-up. 1–2 × 10"),
    L("ply-2", "Pivot picks", "Cleans up arm action, hand break to release"),
    L("ply-3", "Roll-ins", "Rhythm and momentum into a connected release"),
    L("ply-4", "Marshall drill pitching", "Arm action, scap load, glove-side integrity"),
    L("ply-5", "Rebounder throws", "Force reception, forearm/bicep deceleration"),
    L("ply-6", "Walking windups", "Athletic, game-like. Usually last"),
  ]},
  { kind: "rule", title: "Watch these faults", body: "On reverse throws: don't start the ball out in front, don't collapse the front knee, don't flip to thumbs-down. Small errors here train the wrong pattern." },
]};
const P_MECH = { tag: "pitching drill", s: [
  { kind: "info", title: "The delivery, in order", body: "Setup → leg lift & load → stride + separation → foot plant & block → trunk stack → acceleration → release → deceleration. Energy sequences from the ground up." },
  { kind: "list", title: "Constraint Drills by Fault", sub: "Pick what you actually need to fix", items: [
    L("mec-1", "Drop step throws pitching", "Isolate the upper half, time rotation"),
    L("mec-2", "Step behind drill pitching", "Fixes vaulting, lateral tilt, early/late pelvis rotation"),
    L("mec-3", "Step back throw pitching", "Cuts transition time, more ground force. COM forward/back, NOT up"),
    L("mec-4", "Rocker drill pitching", "Athletic integration, add once other pieces clean up"),
    L("mec-5", "Hip shoulder separation drill", "Pelvis loads and unloads before the torso fires"),
    L("mec-6", "Wall drill pitching", "Front-side and posture check, no ball"),
  ]},
  { kind: "clay", title: "Cue philosophy", body: "External cues (what the ball does) beat internal cues (body positions). Let the drills teach. Make changes in drills, not mid-pen." },
]};
const P_VELO = { tag: "pitching velocity", s: [
  { kind: "info", title: "Day-type intensity", body: "Recovery: 50–60%. Hybrid B: ~70%. Hybrid A: ~90%. Velocity: max. Program 1–2 max-intent days per week with lower-intent days between." },
  { kind: "list", title: "Velocity Menu", items: [
    L("vel-1", "Pulldowns pitching", "Run-and-gun max throws. Counts as a max day"),
    L("vel-2", "Weighted ball velocity", "Short form 5→6→4oz. Long form adds 7 & 3oz"),
    L("vel-3", "Long toss", "Back half of the week. Arm strength + natural ER"),
    L("vel-4", "Plyo velo test", "Beat your mound velo with the lightest plyo"),
  ]},
  { kind: "rule", title: "Don't stack velo on games", body: "Never run a velo block on top of a heavy game schedule. Two max-intent throwing days never sit back to back." },
]};
const P_PEN = { tag: "bullpen command drill", s: [
  { kind: "info", title: "Pen types", body: "Build-up: ramp count, mostly fastballs. Command: quadrants and counts, chart every pitch. Pitch-design: shape one on Rapsodo. Up-down/live: simulate innings with a hitter." },
  { kind: "list", title: "Command Pen Routine", sub: "Chart every pitch strike or ball", items: [
    L("pen-1", "Bullpen warm-up ladder", "Build to intent, not cold"),
    L("pen-2", "Fastball arm side command", "Down and arm side × 5"),
    L("pen-3", "Fastball glove side command", "Down and glove side × 5"),
    L("pen-4", "Fastball up in the zone", "Ride at the top × 5"),
    L("pen-5", "Offspeed command", "Command it × 8"),
    L("pen-6", "Second offspeed command", "× 8"),
    L("pen-7", "Pitching to counts", "0-0, 1-1, 0-2, 3-2 × 10"),
    L("pen-8", "Finish pitch", "End an at-bat, full intent"),
  ]},
  { kind: "clay", title: "Pitch-count discipline", body: "A focused command pen is 25–40 pitches, not 80. Quality reps beat volume. Then get arm-care in." },
]};
const PITCH_SUBS = [
  { key: "dynamics", label: "Dynamics", data: P_DYNAMICS },
  { key: "plyo", label: "Plyo", data: P_PLYO },
  { key: "mechanics", label: "Mechanics", data: P_MECH },
  { key: "velo", label: "Velo", data: P_VELO },
  { key: "bullpen", label: "Bullpen", data: P_PEN },
];
const BODY_SUBS = [
  { key: "mobility", label: "Mobility", data: MOBILITY },
  { key: "strength", label: "Strength", data: STRENGTH },
];

/* ---------- emblem + field ---------- */
function BatBall() {
  return (
    <svg width="30" height="30" viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <linearGradient id="wood" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor={C.woodDk} /><stop offset="0.5" stopColor={C.woodLt} /><stop offset="1" stopColor={C.wood} />
        </linearGradient>
      </defs>
      <g transform="rotate(8 24 24)">
        <circle cx="10" cy="37" r="3.4" fill="url(#wood)" stroke={C.woodDk} strokeWidth="0.6" />
        <path d="M12 34 L30 12 Q33 8 37 10 Q41 13 38 18 L18 39 Q15 42 12 38 Z" fill="url(#wood)" stroke={C.woodDk} strokeWidth="0.6" />
      </g>
      <g transform="translate(34 32)">
        <circle r="7" fill={C.chalk} />
        <path d="M-4.5 -4 Q-1 0 -4.5 4" fill="none" stroke={C.seam} strokeWidth="1.3" />
        <path d="M4.5 -4 Q1 0 4.5 4" fill="none" stroke={C.seam} strokeWidth="1.3" />
      </g>
    </svg>
  );
}
function BackgroundField() {
  return (
    <svg className="fixed inset-0 w-full h-full pointer-events-none" style={{ zIndex: 0 }} viewBox="0 0 400 820" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="grass" cx="50%" cy="78%" r="65%">
          <stop offset="0" stopColor={C.grass} stopOpacity="0.35" /><stop offset="100%" stopColor={C.grass} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="dirt" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.dirt} stopOpacity="0.22" /><stop offset="1" stopColor={C.dirt} stopOpacity="0.10" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="400" height="820" fill="url(#grass)" />
      <g fill="none" stroke={C.seam} strokeWidth="2.6" strokeLinecap="round" strokeDasharray="7 10" opacity="0.18">
        <path d="M40,116 C110,52 290,52 360,116" /><path d="M40,146 C110,210 290,210 360,146" />
      </g>
      {/* infield */}
      <polygon points="200,470 360,630 200,790 40,630" fill="url(#dirt)" stroke={C.chalk} strokeWidth="2.2" strokeOpacity="0.28" />
      <polygon points="200,520 322,630 200,740 78,630" fill={C.grass} fillOpacity="0.16" />
      <circle cx="200" cy="630" r="21" fill={C.dirt} fillOpacity="0.28" stroke={C.chalk} strokeOpacity="0.22" strokeWidth="1.5" />
      <g fill={C.chalk} fillOpacity="0.30">
        <rect x="352" y="622" width="15" height="15" transform="rotate(45 360 630)" />
        <rect x="192" y="462" width="15" height="15" transform="rotate(45 200 470)" />
        <rect x="32" y="622" width="15" height="15" transform="rotate(45 40 630)" />
        <path d="M193,783 h14 v9 l-7,6 l-7,-6 z" />
      </g>
    </svg>
  );
}

/* ---------- shared UI ---------- */
function Seam({ style }) {
  return <div style={{ height: 3, borderRadius: 2, backgroundImage: `repeating-linear-gradient(90deg, ${C.seam} 0 7px, transparent 7px 14px)`, opacity: 0.8, ...style }} />;
}
function CheckRow({ item, done, onToggle, watchUrl, accent }) {
  return (
    <div className="w-full flex items-center gap-2 rounded-xl transition-colors" style={{ background: done ? "rgba(134,184,106,0.10)" : C.raised, border: `1px solid ${done ? "rgba(134,184,106,0.35)" : C.border}` }}>
      <button onClick={onToggle} className="flex-1 min-w-0 flex items-start gap-3 text-left px-3 py-3">
        <span className="flex-shrink-0 mt-0.5 flex items-center justify-center rounded-md" style={{ width: 22, height: 22, border: `2px solid ${done ? C.good : C.muted}`, background: done ? C.good : "transparent" }}>
          {done && <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={C.bg} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>}
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-[15px] font-semibold leading-tight" style={{ color: done ? C.muted : C.text, textDecoration: done ? "line-through" : "none" }}>{item.name}</span>
          {item.detail && <span className="block text-[12.5px] mt-0.5 leading-snug" style={{ color: C.muted }}>{item.detail}</span>}
        </span>
      </button>
      {watchUrl && (
        <a href={watchUrl} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()} title="Watch a demo"
          className="flex-shrink-0 mr-2 flex items-center justify-center rounded-full" style={{ width: 30, height: 30, background: "transparent", border: `1.5px solid ${accent}` }}>
          <Play size={13} fill={accent} style={{ color: accent, marginLeft: 1 }} />
        </a>
      )}
    </div>
  );
}
function NoteCard({ kind, title, body }) {
  const map = { info: { accent: C.clay, Icon: Info }, rule: { accent: C.seam, Icon: AlertTriangle }, clay: { accent: C.clay, Icon: Flame } };
  const { accent, Icon } = map[kind] || map.info;
  return (
    <div className="rounded-xl px-4 py-3.5" style={{ background: C.panel, border: `1px solid ${C.border}`, borderLeft: `4px solid ${accent}` }}>
      <div className="flex items-center gap-2 mb-1.5"><Icon size={16} style={{ color: accent }} />
        <span className="ft-display text-[15px] font-bold uppercase tracking-wide" style={{ color: C.text }}>{title}</span></div>
      <p className="text-[13px] leading-relaxed" style={{ color: C.muted }}>{body}</p>
    </div>
  );
}
function Sparkline({ values }) {
  if (!values || values.length < 2) return null;
  const w = 56, h = 18, min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
  const pts = values.map((v, i) => `${((i / (values.length - 1)) * w).toFixed(1)},${(h - ((v - min) / span) * h).toFixed(1)}`).join(" ");
  return <svg width={w} height={h}><polyline points={pts} fill="none" stroke={C.seam} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
function TrainingSections({ pack, checks, onToggle, onClear, accent }) {
  const sections = pack.s, tag = pack.tag;
  const listItems = sections.filter(s => s.kind === "list").flatMap(s => s.items);
  const done = listItems.filter(i => checks[i.id]).length;
  const pct = listItems.length ? Math.round((done / listItems.length) * 100) : 0;
  return (
    <>
      {listItems.length > 0 && (
        <div className="px-1 mb-4 flex items-center gap-3">
          <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: C.raised }}>
            <div className="h-full rounded-full transition-all duration-300" style={{ width: `${pct}%`, background: pct === 100 ? C.good : accent }} />
          </div>
          <span className="ft-readout text-[13px] font-semibold" style={{ color: pct === 100 ? C.good : C.muted }}>{done}/{listItems.length}</span>
          <button onClick={onClear} className="flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg" style={{ color: C.muted, border: `1px solid ${C.border}` }}><RotateCcw size={11} /> Clear</button>
        </div>
      )}
      <div className="space-y-5">
        {sections.map((s, i) => {
          if (s.kind !== "list") return <NoteCard key={i} kind={s.kind} title={s.title} body={s.body} />;
          return (
            <section key={i}>
              <div className="px-1 mb-2.5 flex items-center gap-2">
                <span style={{ width: 4, height: 16, borderRadius: 2, background: accent }} />
                <h3 className="ft-display text-[18px] font-bold uppercase tracking-wide leading-none" style={{ color: accent }}>{s.title}</h3>
                {s.sub && <span className="text-[12px]" style={{ color: C.muted }}>· {s.sub}</span>}
              </div>
              <div className="space-y-2">
                {s.items.map(it => <CheckRow key={it.id} item={it} done={!!checks[it.id]} onToggle={() => onToggle(it.id)} watchUrl={ytUrl(`${cleanName(it.name)} ${tag}`)} accent={accent} />)}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}

/* ---------- player + pitcher rows (unchanged logic) ---------- */
function PlayerRow({ player, expanded, onExpand, onToggleLineup, onLog, onDeleteEntry, onDelete }) {
  const [inputs, setInputs] = useState({ exit: "", pvelo: "", dash: "" });
  const setIn = (k, v) => setInputs(p => ({ ...p, [k]: v }));
  const metrics = player.metrics || {};
  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: C.panel, border: `1px solid ${C.border}` }}>
      <div className="flex items-center gap-2.5 px-3 py-3">
        <div className="flex items-center justify-center rounded-lg flex-shrink-0" style={{ width: 36, height: 36, background: `linear-gradient(135deg, ${C.woodLt}, ${C.woodDk})` }}>
          <span className="ft-readout text-[16px] font-bold" style={{ color: C.bg }}>{player.num || "–"}</span>
        </div>
        <button onClick={onExpand} className="flex-1 min-w-0 text-left">
          <div className="flex items-center gap-2">
            <span className="text-[16px] font-semibold truncate" style={{ color: C.text }}>{player.name}</span>
            {player.pos && <span className="ft-readout text-[10px] px-1.5 py-0.5 rounded" style={{ background: C.raised, color: ACC.team, border: `1px solid ${C.border}` }}>{player.pos}</span>}
          </div>
          <div className="flex gap-3 mt-0.5">
            {METRICS.map(m => { const b = bestOf(metrics[m.key], m.lowerBetter);
              return <span key={m.key} className="text-[11px]" style={{ color: C.muted }}>{m.short} <span className="ft-readout font-bold" style={{ color: b != null ? C.text : C.muted }}>{b != null ? b : "—"}</span></span>; })}
          </div>
        </button>
        <button onClick={onToggleLineup} className="flex-shrink-0 p-1.5" title="Toggle lineup"><Star size={20} fill={player.lineup ? C.gold : "none"} style={{ color: player.lineup ? C.gold : C.muted }} /></button>
        <button onClick={onExpand} className="flex-shrink-0 p-1"><ChevronDown size={18} style={{ color: C.muted, transform: expanded ? "rotate(180deg)" : "none", transition: "transform .2s" }} /></button>
      </div>
      {expanded && (
        <div className="px-3 pb-3 pt-1 space-y-2.5" style={{ borderTop: `1px solid ${C.border}` }}>
          {METRICS.map(m => {
            const arr = metrics[m.key] || []; const b = bestOf(arr, m.lowerBetter); const last = arr.length ? arr[arr.length - 1].value : null;
            return (
              <div key={m.key} className="rounded-xl px-3 py-2.5" style={{ background: C.raised, border: `1px solid ${C.border}` }}>
                <div className="flex items-center justify-between mb-2">
                  <span className="ft-display text-[13px] font-bold uppercase tracking-wide" style={{ color: ACC.team }}>{m.label}</span>
                  <div className="flex items-center gap-3"><Sparkline values={arr.map(e => e.value)} />
                    <div className="text-right"><div className="ft-readout text-[19px] font-bold leading-none" style={{ color: C.seam }}>{b != null ? b : "—"}</div>
                      <div className="text-[9px] uppercase tracking-wide" style={{ color: C.muted }}>best {m.unit}</div></div></div>
                </div>
                <div className="flex items-center gap-2">
                  <input value={inputs[m.key]} onChange={e => setIn(m.key, e.target.value)} inputMode="decimal" placeholder={last != null ? `last ${last}` : `add ${m.label}`}
                    className="ft-readout flex-1 min-w-0 px-3 py-2 rounded-lg text-[14px] outline-none" style={{ background: C.panel, border: `1px solid ${C.border}`, color: C.text }} />
                  <button onClick={() => { const n = parseFloat(inputs[m.key]); if (!isNaN(n)) { onLog(m.key, n); setIn(m.key, ""); } }}
                    className="flex items-center gap-1 px-3 py-2 rounded-lg font-bold text-[13px]" style={{ background: C.seam, color: C.chalk }}><Plus size={14} /> Log</button>
                </div>
                {arr.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {arr.slice(-6).map((e, i) => { const realIdx = arr.length - Math.min(6, arr.length) + i;
                      return <span key={realIdx} className="ft-readout text-[11px] pl-2 pr-1 py-0.5 rounded flex items-center gap-1" style={{ background: C.panel, color: C.muted, border: `1px solid ${C.border}` }}>
                        {e.date}: {e.value}<button onClick={() => onDeleteEntry(m.key, realIdx)} className="p-0.5"><X size={11} style={{ color: C.muted }} /></button></span>; })}
                  </div>
                )}
              </div>
            );
          })}
          <button onClick={onDelete} className="flex items-center gap-1.5 text-[12px] px-2 py-1" style={{ color: C.muted }}><Trash2 size={13} /> Remove player</button>
        </div>
      )}
    </div>
  );
}
function PitcherRow({ player, outings, bracket, expanded, onExpand, onAdd, onDeleteOuting }) {
  const [val, setVal] = useState("");
  const today = isoToday();
  const valid = outings.filter(o => o.iso);
  const total = outings.reduce((a, o) => a + o.pitches, 0);
  const byDay = {}; valid.forEach(o => { byDay[o.iso] = (byDay[o.iso] || 0) + o.pitches; });
  const todayTotal = byDay[today] || 0;
  const lastDay = valid.length ? valid.map(o => o.iso).sort().slice(-1)[0] : null;
  const lastDayTotal = lastDay ? byDay[lastDay] : 0;
  const rest = lastDay ? restDaysFor(bracket.ladder, lastDayTotal) : 0;
  const eligibleISO = lastDay ? addDaysISO(lastDay, rest) : null;
  const available = !lastDay || today >= eligibleISO;
  const over = todayTotal > bracket.max;
  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: C.panel, border: `1px solid ${over ? C.seam : C.border}` }}>
      <button onClick={onExpand} className="w-full flex items-center gap-3 px-4 py-3 text-left">
        <div className="flex items-center justify-center rounded-lg flex-shrink-0" style={{ width: 34, height: 34, background: `linear-gradient(135deg, ${C.woodLt}, ${C.woodDk})` }}>
          <span className="ft-readout text-[14px] font-bold" style={{ color: C.bg }}>{player.num || "–"}</span>
        </div>
        <div className="flex-1 min-w-0">
          <span className="text-[15px] font-semibold truncate block" style={{ color: C.text }}>{player.name}</span>
          <span className="ft-readout text-[11px] px-1.5 py-0.5 rounded inline-block mt-0.5" style={{ background: available ? "rgba(134,184,106,0.15)" : "rgba(224,163,62,0.15)", color: available ? C.good : C.warn, border: `1px solid ${available ? "rgba(134,184,106,0.4)" : "rgba(224,163,62,0.4)"}` }}>
            {available ? "Available" : `Rest to ${fmtISO(eligibleISO)}`}</span>
        </div>
        <div className="text-right"><div className="ft-readout text-[22px] font-bold leading-none" style={{ color: over ? C.seam : todayTotal ? C.warn : C.muted }}>{todayTotal}</div>
          <div className="text-[9px] uppercase tracking-wide" style={{ color: C.muted }}>today / {bracket.max}</div></div>
      </button>
      {expanded && (
        <div className="px-4 pb-3.5 pt-2 space-y-2" style={{ borderTop: `1px solid ${C.border}` }}>
          <div className="flex items-center justify-between text-[11px]" style={{ color: C.muted }}>
            <span>Tournament total <span className="ft-readout font-bold" style={{ color: C.text }}>{total}</span></span>
            {lastDay && !available && <span style={{ color: C.warn }}>Threw {lastDayTotal} on {fmtISO(lastDay)} · {rest}d rest</span>}
          </div>
          <div className="flex items-center gap-2">
            <input value={val} onChange={e => setVal(e.target.value)} inputMode="numeric" placeholder="Pitches this outing"
              className="ft-readout flex-1 min-w-0 px-3 py-2 rounded-lg text-[14px] outline-none" style={{ background: C.raised, border: `1px solid ${C.border}`, color: C.text }} />
            <button onClick={() => { const n = parseInt(val); if (!isNaN(n) && n > 0) { onAdd(n); setVal(""); } }}
              className="flex items-center gap-1 px-3 py-2 rounded-lg font-bold text-[13px]" style={{ background: C.seam, color: C.chalk }}><Plus size={14} /> Add</button>
          </div>
          {outings.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {outings.map((o, i) => (
                <span key={i} className="ft-readout text-[11px] pl-2 pr-1 py-0.5 rounded flex items-center gap-1" style={{ background: C.raised, color: o.pitches > bracket.max ? C.seam : C.muted, border: `1px solid ${C.border}` }}>
                  {o.iso ? fmtISO(o.iso) : (o.date || "?")}: {o.pitches}<button onClick={() => onDeleteOuting(i)} className="p-0.5"><X size={11} style={{ color: C.muted }} /></button></span>
              ))}
            </div>
          )}
          {over && <p className="text-[11.5px]" style={{ color: C.seam }}>Over the daily max for {bracket.label}. This pitcher is done for the day and owes rest before the next outing.</p>}
        </div>
      )}
    </div>
  );
}

/* ---------- save & backup menu ---------- */
function SaveMenu({ payload, onClose, onImport }) {
  const [text, setText] = useState(""); const [confirm, setConfirm] = useState(false);
  const [err, setErr] = useState(""); const [copied, setCopied] = useState(false);
  const exportStr = JSON.stringify(payload, null, 2);
  const copy = async () => {
    try { await navigator.clipboard.writeText(exportStr); setCopied(true); }
    catch { try { const ta = document.getElementById("dg-export"); ta.focus(); ta.select(); document.execCommand("copy"); setCopied(true); } catch {} }
    setTimeout(() => setCopied(false), 1800);
  };
  const download = () => {
    try { const blob = new Blob([exportStr], { type: "application/json" }); const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = "dugout-backup.json"; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    } catch {}
  };
  const onFile = (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    const r = new FileReader(); r.onload = () => { setText(String(r.result || "")); setErr(""); setConfirm(true); }; r.readAsText(f);
  };
  const doImport = () => {
    try { const parsed = JSON.parse(text); if (!parsed || typeof parsed !== "object" || !("teams" in parsed)) { setErr("That doesn't look like a Dugout backup."); return; } onImport(parsed); onClose(); }
    catch { setErr("Couldn't read that. Paste or upload the full backup."); }
  };
  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center" style={{ background: "rgba(0,0,0,0.55)" }} onClick={onClose}>
      <div className="w-full max-w-md rounded-t-2xl sm:rounded-2xl p-4" style={{ background: C.panel, border: `1px solid ${C.border}`, maxHeight: "90vh", overflowY: "auto" }} onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2"><Save size={18} style={{ color: ACC.team }} /><h3 className="ft-display text-[20px] font-bold uppercase tracking-wide" style={{ color: C.text }}>Save & Backup</h3></div>
          <button onClick={onClose} className="p-1"><X size={20} style={{ color: C.muted }} /></button>
        </div>

        <div className="rounded-xl px-3 py-2.5 mb-4 flex items-center gap-2" style={{ background: "rgba(134,184,106,0.12)", border: `1px solid rgba(134,184,106,0.4)` }}>
          <Check size={16} style={{ color: C.good }} />
          <span className="text-[13px]" style={{ color: C.text }}>Auto-save is on. Everything you enter saves to this device automatically.</span>
        </div>

        <p className="text-[12px] mb-2" style={{ color: C.muted }}>To move your data to another phone or keep a safety copy, save a backup:</p>
        <div className="flex gap-2 mb-2">
          <button onClick={copy} className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl font-bold text-[13px]" style={{ background: copied ? C.good : C.raised, color: copied ? C.bg : C.text, border: `1px solid ${copied ? C.good : C.border}` }}>
            {copied ? <><Check size={15} /> Copied</> : <><Copy size={15} /> Copy backup</>}
          </button>
          <button onClick={download} className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl font-bold text-[13px]" style={{ background: C.raised, color: C.text, border: `1px solid ${C.border}` }}>
            <Download size={15} /> Download file
          </button>
        </div>
        <textarea id="dg-export" readOnly value={exportStr} onFocus={e => e.target.select()} className="ft-readout w-full text-[10px] rounded-lg p-2 mb-4 outline-none" style={{ background: C.raised, border: `1px solid ${C.border}`, color: C.muted, height: 70 }} />

        <div className="flex items-center gap-2 mb-2">
          <h4 className="ft-display text-[15px] font-bold uppercase tracking-wide" style={{ color: ACC.team }}>Restore</h4>
          <span className="text-[11px]" style={{ color: C.muted }}>replaces everything</span>
        </div>
        <label className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl font-bold text-[13px] mb-2 cursor-pointer" style={{ background: C.raised, color: C.text, border: `1px dashed ${C.border}` }}>
          <Upload size={15} /> Upload a backup file
          <input type="file" accept="application/json,.json" onChange={onFile} style={{ display: "none" }} />
        </label>
        <textarea value={text} onChange={e => { setText(e.target.value); setErr(""); setConfirm(false); }} placeholder="…or paste backup text here"
          className="ft-readout w-full text-[10px] rounded-lg p-2 outline-none" style={{ background: C.raised, border: `1px solid ${C.border}`, color: C.text, height: 60 }} />
        {err && <p className="text-[12px] mt-1" style={{ color: C.seam }}>{err}</p>}
        {confirm && text.trim() && (
          <div className="flex gap-2 mt-3">
            <button onClick={doImport} className="flex-1 py-2.5 rounded-xl font-bold text-[14px]" style={{ background: C.seam, color: C.chalk }}>Replace everything</button>
            <button onClick={() => setConfirm(false)} className="px-4 py-2.5 rounded-xl text-[14px]" style={{ color: C.muted, border: `1px solid ${C.border}` }}>Cancel</button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- team screen ---------- */
function TeamScreen({
  teams, selectedId, onSelect, onAddTeam, onDeleteTeam, roster, pitch, leaders,
  onAddPlayer, onToggleLineup, onLogMetric, onDeleteMetricEntry, onDeletePlayer,
  onAddOuting, onDeleteOuting, onSetAge, onResetTourney, onSetLeaderTitle, onAddLeader, onDeleteLeader,
}) {
  const accent = ACC.team;
  const [view, setView] = useState("roster");
  const [addingTeam, setAddingTeam] = useState(false); const [teamName, setTeamName] = useState("");
  const [delArm, setDelArm] = useState(false); const [resetArm, setResetArm] = useState(false);
  const [num, setNum] = useState(""); const [name, setName] = useState(""); const [pos, setPos] = useState("");
  const [expandedId, setExpandedId] = useState(null); const [pExpandedId, setPExpandedId] = useState(null);
  const [lName, setLName] = useState(""); const [lScore, setLScore] = useState("");
  const players = (roster[selectedId] || []);
  const teamPitch = pitch[selectedId] || { age: "13-14", outings: {} };
  const bracket = bracketFor(teamPitch.age);
  const starters = players.filter(p => p.lineup); const subs = players.filter(p => !p.lineup);
  const medal = [C.gold, C.silver, C.bronze];
  const rankedLeaders = [...(leaders.entries || [])].sort((a, b) => b.score - a.score);
  const addPlayer = () => { if (name.trim()) { onAddPlayer(selectedId, { num: num.trim(), name: name.trim(), pos }); setNum(""); setName(""); setPos(""); } };
  const pill = (active) => ({ background: active ? accent : C.panel, color: active ? C.bg : C.muted, border: `1px solid ${active ? accent : C.border}` });

  return (
    <div>
      {view !== "leaders" && (
        <div className="mb-3">
          <div className="flex gap-2 overflow-x-auto noscroll items-center" style={{ scrollbarWidth: "none" }}>
            {teams.map(t => (
              <button key={t.id} onClick={() => { onSelect(t.id); setDelArm(false); }} className="flex-shrink-0 px-3 py-1.5 rounded-full text-[13px] font-semibold" style={pill(selectedId === t.id)}>{t.name}</button>
            ))}
            {addingTeam ? (
              <div className="flex-shrink-0 flex items-center gap-1">
                <input autoFocus value={teamName} onChange={e => setTeamName(e.target.value)} placeholder="Team name" className="px-2 py-1.5 rounded-full text-[13px] outline-none" style={{ background: C.raised, border: `1px solid ${C.border}`, color: C.text, width: 120 }} />
                <button onClick={() => { if (teamName.trim()) { onAddTeam(teamName.trim()); setTeamName(""); setAddingTeam(false); } }} className="p-1.5 rounded-full" style={{ background: C.seam, color: C.chalk }}><Plus size={14} /></button>
              </div>
            ) : (
              <button onClick={() => setAddingTeam(true)} className="flex-shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-full text-[13px] font-semibold" style={{ background: C.panel, color: C.muted, border: `1px dashed ${C.border}` }}><Plus size={13} /> Team</button>
            )}
          </div>
          {selectedId && teams.length > 0 && (
            <div className="mt-1.5">
              {delArm ? (
                <span className="text-[11px]" style={{ color: C.seam }}>Delete this team?
                  <button onClick={() => { onDeleteTeam(selectedId); setDelArm(false); }} className="ml-2 font-bold" style={{ color: C.seam }}>Yes</button>
                  <button onClick={() => setDelArm(false)} className="ml-2" style={{ color: C.muted }}>Cancel</button></span>
              ) : (<button onClick={() => setDelArm(true)} className="flex items-center gap-1 text-[11px]" style={{ color: C.muted }}><Trash2 size={11} /> Delete team</button>)}
            </div>
          )}
        </div>
      )}

      <div className="flex gap-2 mb-4">
        {[["roster", "Roster"], ["pitch", "Pitch Count"], ["leaders", "Leaders"]].map(([v, lbl]) => (
          <button key={v} onClick={() => setView(v)} className="flex-1 py-2 rounded-xl ft-display text-[13px] font-bold uppercase tracking-wide" style={pill(view === v)}>{lbl}</button>
        ))}
      </div>

      {view !== "leaders" && teams.length === 0 && (
        <div className="text-center py-12 px-6"><Users size={30} style={{ color: C.muted, margin: "0 auto 10px" }} />
          <p className="text-[14px]" style={{ color: C.muted }}>Add a team above to start a roster. Run as many teams as you're coaching this weekend.</p></div>
      )}

      {view === "roster" && teams.length > 0 && (
        <>
          <div className="rounded-2xl px-3 py-3 mb-4" style={{ background: C.panel, border: `1px solid ${C.border}` }}>
            <div className="flex items-center gap-2">
              <input value={num} onChange={e => setNum(e.target.value)} inputMode="numeric" placeholder="#" className="ft-readout px-2 py-2.5 rounded-lg text-[15px] outline-none text-center" style={{ background: C.raised, border: `1px solid ${C.border}`, color: C.text, width: 46 }} />
              <input value={name} onChange={e => setName(e.target.value)} placeholder="Player name" className="flex-1 min-w-0 px-3 py-2.5 rounded-lg text-[15px] outline-none" style={{ background: C.raised, border: `1px solid ${C.border}`, color: C.text }} />
              <select value={pos} onChange={e => setPos(e.target.value)} className="ft-readout px-2 py-2.5 rounded-lg text-[13px] outline-none" style={{ background: C.raised, border: `1px solid ${C.border}`, color: pos ? C.text : C.muted }}>
                <option value="">POS</option>{POS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
              <button onClick={addPlayer} className="p-2.5 rounded-lg" style={{ background: C.seam, color: C.chalk }}><Plus size={16} /></button>
            </div>
          </div>
          {players.length === 0 ? (
            <div className="text-center py-10 px-6"><p className="text-[14px]" style={{ color: C.muted }}>No players yet. Add your lineup and subs, then tap the star to set your 9 starters.</p></div>
          ) : (
            <>
              <div className="flex items-center gap-2 px-1 mb-2"><Star size={14} fill={C.gold} style={{ color: C.gold }} />
                <h3 className="ft-display text-[16px] font-bold uppercase tracking-wide" style={{ color: C.text }}>In the Game</h3>
                <span className="ft-readout text-[13px] font-bold" style={{ color: starters.length > 9 ? C.seam : C.muted }}>{starters.length}/9</span></div>
              <div className="space-y-2 mb-5">
                {starters.length === 0 && <p className="text-[12px] px-1" style={{ color: C.muted }}>Tap the star on a player to add them to the lineup.</p>}
                {starters.map(p => (<PlayerRow key={p.id} player={p} expanded={expandedId === p.id} onExpand={() => setExpandedId(expandedId === p.id ? null : p.id)}
                  onToggleLineup={() => onToggleLineup(selectedId, p.id)} onLog={(mk, v) => onLogMetric(selectedId, p.id, mk, v)}
                  onDeleteEntry={(mk, idx) => onDeleteMetricEntry(selectedId, p.id, mk, idx)} onDelete={() => { onDeletePlayer(selectedId, p.id); setExpandedId(null); }} />))}
              </div>
              <div className="flex items-center gap-2 px-1 mb-2"><h3 className="ft-display text-[16px] font-bold uppercase tracking-wide" style={{ color: C.text }}>Subs</h3>
                <span className="ft-readout text-[13px] font-bold" style={{ color: C.muted }}>{subs.length}</span></div>
              <div className="space-y-2">
                {subs.map(p => (<PlayerRow key={p.id} player={p} expanded={expandedId === p.id} onExpand={() => setExpandedId(expandedId === p.id ? null : p.id)}
                  onToggleLineup={() => onToggleLineup(selectedId, p.id)} onLog={(mk, v) => onLogMetric(selectedId, p.id, mk, v)}
                  onDeleteEntry={(mk, idx) => onDeleteMetricEntry(selectedId, p.id, mk, idx)} onDelete={() => { onDeletePlayer(selectedId, p.id); setExpandedId(null); }} />))}
              </div>
            </>
          )}
        </>
      )}

      {view === "pitch" && teams.length > 0 && (
        <>
          <NoteCard kind="info" title="Pitch Smart rest" body="Pick the age group and the app applies MLB Pitch Smart daily limits and required rest, then tells you the date each arm is eligible again. No pitcher should throw on three straight days regardless of count." />
          <div className="flex items-center gap-2 my-4 px-1 flex-wrap">
            <span className="text-[13px] font-semibold" style={{ color: C.text }}>Age group</span>
            <select value={teamPitch.age || "13-14"} onChange={e => onSetAge(selectedId, e.target.value)} className="ft-readout px-2 py-1.5 rounded-lg text-[14px] outline-none" style={{ background: C.raised, border: `1px solid ${C.border}`, color: C.text }}>
              {BRACKETS.map(b => <option key={b.key} value={b.key}>{b.label}</option>)}
            </select>
            <span className="ft-readout text-[12px] px-2 py-1 rounded-full" style={{ background: C.panel, color: accent, border: `1px solid ${C.border}` }}>max {bracket.max}/day</span>
            {resetArm ? (
              <span className="ml-auto text-[11px]" style={{ color: C.seam }}>Reset counts?
                <button onClick={() => { onResetTourney(selectedId); setResetArm(false); }} className="ml-2 font-bold" style={{ color: C.seam }}>Yes</button>
                <button onClick={() => setResetArm(false)} className="ml-2" style={{ color: C.muted }}>No</button></span>
            ) : (<button onClick={() => setResetArm(true)} className="ml-auto flex items-center gap-1 text-[12px] px-2.5 py-1.5 rounded-lg" style={{ color: C.muted, border: `1px solid ${C.border}` }}><RotateCcw size={12} /> New tournament</button>)}
          </div>
          {players.length === 0 ? (
            <div className="text-center py-8 px-6"><p className="text-[14px]" style={{ color: C.muted }}>Add players on the Roster tab first, then log their pitch counts here.</p></div>
          ) : (
            <div className="space-y-2">
              {[...players].sort((a, b) => (b.pos === "P" ? 1 : 0) - (a.pos === "P" ? 1 : 0)).map(p => (
                <PitcherRow key={p.id} player={p} outings={(teamPitch.outings || {})[p.id] || []} bracket={bracket}
                  expanded={pExpandedId === p.id} onExpand={() => setPExpandedId(pExpandedId === p.id ? null : p.id)}
                  onAdd={(n) => onAddOuting(selectedId, p.id, n)} onDeleteOuting={(idx) => onDeleteOuting(selectedId, p.id, idx)} />
              ))}
            </div>
          )}
        </>
      )}

      {view === "leaders" && (
        <>
          <div className="mb-3">
            <input value={leaders.title || ""} onChange={e => onSetLeaderTitle(e.target.value)} placeholder="Leaderboard title" className="ft-display w-full text-[22px] font-bold uppercase tracking-tight bg-transparent outline-none" style={{ color: accent }} />
            <p className="text-[12px]" style={{ color: C.muted }}>Drop in names and scores. Highest rises to the top.</p>
          </div>
          <div className="rounded-2xl px-3 py-3 mb-4" style={{ background: C.panel, border: `1px solid ${C.border}` }}>
            <div className="flex items-center gap-2">
              <input value={lName} onChange={e => setLName(e.target.value)} placeholder="Name" className="flex-1 min-w-0 px-3 py-2.5 rounded-lg text-[15px] outline-none" style={{ background: C.raised, border: `1px solid ${C.border}`, color: C.text }} />
              <input value={lScore} onChange={e => setLScore(e.target.value)} inputMode="decimal" placeholder="Score" className="ft-readout px-3 py-2.5 rounded-lg text-[15px] outline-none text-center" style={{ background: C.raised, border: `1px solid ${C.border}`, color: C.text, width: 90 }} />
              <button onClick={() => { const s = parseFloat(lScore); if (lName.trim() && !isNaN(s)) { onAddLeader(lName.trim(), s); setLName(""); setLScore(""); } }} className="p-2.5 rounded-lg" style={{ background: C.seam, color: C.chalk }}><Plus size={16} /></button>
            </div>
          </div>
          {rankedLeaders.length === 0 ? (
            <div className="text-center py-10 px-6"><Trophy size={26} style={{ color: C.muted, margin: "0 auto 10px" }} /><p className="text-[14px]" style={{ color: C.muted }}>Add up to 40 names with their scores to build the board.</p></div>
          ) : (
            <div className="space-y-2">
              {rankedLeaders.map((e, i) => (
                <div key={e.id} className="flex items-center gap-3 px-4 py-2.5 rounded-xl" style={{ background: C.panel, border: `1px solid ${i < 3 ? medal[i] : C.border}` }}>
                  <span className="ft-display text-[18px] font-extrabold w-6 text-center" style={{ color: i < 3 ? medal[i] : C.muted }}>{i + 1}</span>
                  <span className="flex-1 text-[15px] font-semibold truncate" style={{ color: C.text }}>{e.name}</span>
                  <span className="ft-readout text-[19px] font-bold" style={{ color: i < 3 ? medal[i] : C.text }}>{e.score}</span>
                  <button onClick={() => onDeleteLeader(e.id)} className="p-1"><Trash2 size={14} style={{ color: C.muted }} /></button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* ---------- main ---------- */
const NAV = [
  { key: "team", label: "Team", icon: Users }, { key: "hitting", label: "Hitting", icon: Zap },
  { key: "pitching", label: "Pitching", icon: Target }, { key: "fielding", label: "Fielding", icon: Hand },
  { key: "body", label: "Body", icon: Dumbbell },
];

export default function Dugout() {
  const [section, setSection] = useState("team");
  const [pitchSub, setPitchSub] = useState("dynamics");
  const [bodySub, setBodySub] = useState("mobility");
  const [checks, setChecks] = useState({});
  const [teams, setTeams] = useState([]); const [selectedId, setSelectedId] = useState(null);
  const [roster, setRoster] = useState({}); const [pitch, setPitch] = useState({});
  const [leaders, setLeaders] = useState({ title: "Leaderboard", entries: [] });
  const [showData, setShowData] = useState(false);

  useEffect(() => { (async () => {
    const [c, t, r, p, l] = await Promise.all([loadKey(STORE.checks, {}), loadKey(STORE.teams, []), loadKey(STORE.roster, {}), loadKey(STORE.pitch, {}), loadKey(STORE.leaders, { title: "Leaderboard", entries: [] })]);
    setChecks(c || {}); setTeams(t || []); setRoster(r || {}); setPitch(p || {}); setLeaders(l || { title: "Leaderboard", entries: [] });
    if (t && t.length) setSelectedId(t[0].id);
  })(); }, []);

  const toggle = (id) => setChecks(prev => { const n = { ...prev, [id]: !prev[id] }; saveKey(STORE.checks, n); return n; });
  const clearSection = (pack) => { const ids = pack.s.filter(s => s.kind === "list").flatMap(s => s.items).map(i => i.id);
    setChecks(prev => { const n = { ...prev }; ids.forEach(i => delete n[i]); saveKey(STORE.checks, n); return n; }); };
  const addTeam = (nm) => { const id = uid("t");
    setTeams(prev => { const n = [...prev, { id, name: nm }]; saveKey(STORE.teams, n); return n; });
    setRoster(prev => { const n = { ...prev, [id]: [] }; saveKey(STORE.roster, n); return n; });
    setPitch(prev => { const n = { ...prev, [id]: { age: "13-14", outings: {} } }; saveKey(STORE.pitch, n); return n; });
    setSelectedId(id); };
  const deleteTeam = (id) => {
    setTeams(prev => { const n = prev.filter(t => t.id !== id); saveKey(STORE.teams, n); setSelectedId(n.length ? n[0].id : null); return n; });
    setRoster(prev => { const n = { ...prev }; delete n[id]; saveKey(STORE.roster, n); return n; });
    setPitch(prev => { const n = { ...prev }; delete n[id]; saveKey(STORE.pitch, n); return n; }); };
  const addPlayer = (teamId, { num, name, pos }) => { const player = { id: uid("p"), num, name, pos, lineup: false, metrics: { exit: [], pvelo: [], dash: [] } };
    setRoster(prev => { const n = { ...prev, [teamId]: [...(prev[teamId] || []), player] }; saveKey(STORE.roster, n); return n; }); };
  const patchPlayer = (teamId, playerId, fn) => setRoster(prev => { const list = (prev[teamId] || []).map(p => p.id === playerId ? fn(p) : p); const n = { ...prev, [teamId]: list }; saveKey(STORE.roster, n); return n; });
  const toggleLineup = (teamId, playerId) => patchPlayer(teamId, playerId, p => ({ ...p, lineup: !p.lineup }));
  const logMetric = (teamId, playerId, mk, val) => patchPlayer(teamId, playerId, p => { const m = p.metrics || { exit: [], pvelo: [], dash: [] }; return { ...p, metrics: { ...m, [mk]: [...(m[mk] || []), { date: todayShort(), value: val }] } }; });
  const deleteMetricEntry = (teamId, playerId, mk, idx) => patchPlayer(teamId, playerId, p => { const m = p.metrics || {}; const arr = [...(m[mk] || [])]; arr.splice(idx, 1); return { ...p, metrics: { ...m, [mk]: arr } }; });
  const deletePlayer = (teamId, playerId) => setRoster(prev => { const n = { ...prev, [teamId]: (prev[teamId] || []).filter(p => p.id !== playerId) }; saveKey(STORE.roster, n); return n; });
  const addOuting = (teamId, playerId, pitches) => setPitch(prev => { const t = prev[teamId] || { age: "13-14", outings: {} }; const outs = (t.outings[playerId] || []);
    const n = { ...prev, [teamId]: { ...t, outings: { ...t.outings, [playerId]: [...outs, { iso: isoToday(), pitches }] } } }; saveKey(STORE.pitch, n); return n; });
  const deleteOuting = (teamId, playerId, idx) => setPitch(prev => { const t = prev[teamId] || { age: "13-14", outings: {} }; const arr = [...(t.outings[playerId] || [])]; arr.splice(idx, 1);
    const n = { ...prev, [teamId]: { ...t, outings: { ...t.outings, [playerId]: arr } } }; saveKey(STORE.pitch, n); return n; });
  const setAge = (teamId, age) => setPitch(prev => { const t = prev[teamId] || { age: "13-14", outings: {} }; const n = { ...prev, [teamId]: { ...t, age } }; saveKey(STORE.pitch, n); return n; });
  const resetTourney = (teamId) => setPitch(prev => { const t = prev[teamId] || { age: "13-14", outings: {} }; const n = { ...prev, [teamId]: { ...t, outings: {} } }; saveKey(STORE.pitch, n); return n; });
  const setLeaderTitle = (title) => setLeaders(prev => { const n = { ...prev, title }; saveKey(STORE.leaders, n); return n; });
  const addLeader = (name, score) => setLeaders(prev => { const n = { ...prev, entries: [...(prev.entries || []), { id: uid("l"), name, score }] }; saveKey(STORE.leaders, n); return n; });
  const deleteLeader = (id) => setLeaders(prev => { const n = { ...prev, entries: (prev.entries || []).filter(e => e.id !== id) }; saveKey(STORE.leaders, n); return n; });
  const importAll = (data) => { const t = data.teams || [], r = data.roster || {}, p = data.pitch || {}, l = data.leaders || { title: "Leaderboard", entries: [] }, c = data.checks || {};
    setTeams(t); setRoster(r); setPitch(p); setLeaders(l); setChecks(c); setSelectedId(t.length ? t[0].id : null);
    saveKey(STORE.teams, t); saveKey(STORE.roster, r); saveKey(STORE.pitch, p); saveKey(STORE.leaders, l); saveKey(STORE.checks, c); };

  const cur = NAV.find(n => n.key === section);
  const accent = ACC[section];
  const pitchData = PITCH_SUBS.find(s => s.key === pitchSub) || PITCH_SUBS[0];
  const bodyData = BODY_SUBS.find(s => s.key === bodySub);
  const subline = {
    team: "Rosters, Pitch Smart counts, and leaderboards for every team you run.",
    hitting: "Bat speed is the highest-leverage input. Overload/underload moves it fast.",
    pitching: "Dynamics, drills, velo, and the pen, all in one lab.",
    fielding: "Defense is reps and footwork. Feed it with the Body work.",
    body: "Mobility keeps them loose and long; strength is the engine under the velo.",
  }[section];
  const subPill = (active) => ({ background: active ? accent : C.panel, color: active ? C.bg : C.muted, border: `1px solid ${active ? accent : C.border}` });

  return (
    <div className="ft-body min-h-screen w-full relative" style={{ background: "linear-gradient(180deg,#15281D 0%,#101B14 100%)", color: C.text }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700;800&family=Barlow:wght@400;500;600&family=Oxanium:wght@500;600;700&display=swap');
        .ft-body{font-family:'Barlow',system-ui,sans-serif;}
        .ft-display{font-family:'Barlow Condensed',sans-serif;}
        .ft-readout{font-family:'Oxanium',ui-monospace,monospace;font-variant-numeric:tabular-nums;}
        .ft-fade{animation:ftf .3s ease both;}
        @keyframes ftf{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
        @media (prefers-reduced-motion: reduce){.ft-fade{animation:none}}
        input::placeholder,textarea::placeholder{color:${C.muted};opacity:.7}
        select{-webkit-appearance:none;appearance:none}
        .noscroll::-webkit-scrollbar{display:none}
        *{-webkit-tap-highlight-color:transparent}
      `}</style>

      <BackgroundField />
      {showData && <SaveMenu payload={{ v: 1, teams, roster, pitch, leaders, checks }} onClose={() => setShowData(false)} onImport={importAll} />}

      <div className="max-w-md mx-auto relative" style={{ zIndex: 1, paddingBottom: 96 }}>
        <header className="sticky top-0 z-20 px-5 pt-4 pb-3" style={{ background: "linear-gradient(180deg,#15281D,#13241B)", borderBottom: `1px solid ${C.border}` }}>
          <div className="flex items-center gap-2.5">
            <BatBall />
            <h1 className="ft-display text-[30px] font-extrabold uppercase tracking-tight leading-none" style={{ color: C.chalk }}>Dugout</h1>
            <span className="ft-readout text-[11px] px-1.5 py-0.5 rounded" style={{ background: C.seam, color: C.chalk }}>D1</span>
            <button onClick={() => setShowData(true)} className="ml-auto flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg" style={{ border: `1px solid ${C.border}`, background: C.panel }} title="Save & backup">
              <Save size={15} style={{ color: ACC.team }} /><span className="text-[12px] font-semibold" style={{ color: C.muted }}>Save</span>
            </button>
          </div>
          <p className="text-[12px] mt-1" style={{ color: C.muted }}>Player development · pitching lab · team tracking</p>
          <Seam style={{ marginTop: 10 }} />
        </header>

        <div className="px-5 pt-5 ft-fade" key={section}>
          <div className="flex items-center gap-2">
            <span style={{ width: 5, height: 22, borderRadius: 3, background: accent }} />
            <h2 className="ft-display text-[26px] font-bold uppercase tracking-tight leading-none" style={{ color: accent }}>{cur.label}</h2>
          </div>
          <p className="text-[13px] mt-1.5 leading-snug" style={{ color: C.muted }}>{subline}</p>
          {section === "pitching" && (
            <div className="flex gap-2 mt-4 overflow-x-auto noscroll" style={{ scrollbarWidth: "none" }}>
              {PITCH_SUBS.map(s => (<button key={s.key} onClick={() => setPitchSub(s.key)} className="flex-shrink-0 px-3 py-1.5 rounded-full text-[13px] font-semibold" style={subPill(pitchSub === s.key)}>{s.label}</button>))}
            </div>
          )}
          {section === "body" && (
            <div className="flex gap-2 mt-4">
              {BODY_SUBS.map(s => (<button key={s.key} onClick={() => setBodySub(s.key)} className="px-4 py-1.5 rounded-full text-[13px] font-semibold" style={subPill(bodySub === s.key)}>{s.label}</button>))}
            </div>
          )}
        </div>

        <div className="px-4 pt-5 ft-fade" key={section + pitchSub + bodySub}>
          {section === "team" && (
            <TeamScreen teams={teams} selectedId={selectedId} onSelect={setSelectedId} onAddTeam={addTeam} onDeleteTeam={deleteTeam}
              roster={roster} pitch={pitch} leaders={leaders}
              onAddPlayer={addPlayer} onToggleLineup={toggleLineup} onLogMetric={logMetric} onDeleteMetricEntry={deleteMetricEntry} onDeletePlayer={deletePlayer}
              onAddOuting={addOuting} onDeleteOuting={deleteOuting} onSetAge={setAge} onResetTourney={resetTourney}
              onSetLeaderTitle={setLeaderTitle} onAddLeader={addLeader} onDeleteLeader={deleteLeader} />
          )}
          {section === "hitting" && <TrainingSections pack={HITTING} checks={checks} onToggle={toggle} onClear={() => clearSection(HITTING)} accent={accent} />}
          {section === "fielding" && <TrainingSections pack={FIELDING} checks={checks} onToggle={toggle} onClear={() => clearSection(FIELDING)} accent={accent} />}
          {section === "pitching" && <TrainingSections pack={pitchData.data} checks={checks} onToggle={toggle} onClear={() => clearSection(pitchData.data)} accent={accent} />}
          {section === "body" && <TrainingSections pack={bodyData.data} checks={checks} onToggle={toggle} onClear={() => clearSection(bodyData.data)} accent={accent} />}
        </div>
      </div>

      <nav className="fixed bottom-0 inset-x-0 z-30" style={{ background: C.panel, borderTop: `1px solid ${C.border}` }}>
        <div className="max-w-md mx-auto grid grid-cols-5">
          {NAV.map(t => {
            const Icon = t.icon; const on = section === t.key; const a = ACC[t.key];
            return (
              <button key={t.key} onClick={() => { setSection(t.key); window.scrollTo({ top: 0 }); }} className="flex flex-col items-center gap-1 py-2.5 relative">
                {on && <span className="absolute top-0 h-0.5 w-10 rounded-full" style={{ background: a }} />}
                <Icon size={21} style={{ color: on ? a : C.muted }} strokeWidth={on ? 2.4 : 2} />
                <span className="ft-display text-[11px] font-semibold uppercase tracking-wide" style={{ color: on ? C.text : C.muted }}>{t.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
