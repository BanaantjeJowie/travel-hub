import sharp from "sharp";

const BASE = process.env.BASE_URL ?? "http://192.168.0.115:3100";
const EMAIL = process.env.OWNER_EMAIL ?? "owner@travelhub.local";
const PASSWORD = process.env.OWNER_PASSWORD;
if (!PASSWORD) {
  console.error("Set OWNER_PASSWORD voordat je dit script uitvoert.");
  process.exit(1);
}
const AUTHOR_ID = process.env.AUTHOR_ID ?? "cmy0qish4002701qpfkcrc97h";

const SLUG = "vives-china-2027-itinerary";

/* ------------------------------------------------------------------ auth */

let cookies = {};
const cookieHeader = () => Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join("; ");
function storeCookies(res) {
  for (const c of res.headers.getSetCookie?.() ?? []) {
    const [pair] = c.split(";");
    const i = pair.indexOf("=");
    if (i > 0) cookies[pair.slice(0, i)] = pair.slice(i + 1);
  }
}

async function api(method, url, body, isForm = false) {
  const headers = { Cookie: cookieHeader() };
  if (body && !isForm) headers["Content-Type"] = "application/json";
  const res = await fetch(BASE + url, {
    method,
    headers,
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    redirect: "manual",
  });
  storeCookies(res);
  const text = await res.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text.slice(0, 300) };
  }
  if (!res.ok && res.status !== 302) {
    throw new Error(`${method} ${url} -> ${res.status} ${text.slice(0, 300)}`);
  }
  return data;
}

async function login() {
  const csrf = await api("GET", "/api/auth/csrf");
  const res = await fetch(BASE + "/api/auth/callback/credentials", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Cookie: cookieHeader() },
    body: new URLSearchParams({
      csrfToken: csrf.csrfToken,
      email: EMAIL,
      password: PASSWORD,
      callbackUrl: BASE + "/admin",
    }),
    redirect: "manual",
  });
  storeCookies(res);
  console.log("logged in");
}

/* ------------------------------------------------------------- svg scenes */

const W = 1600;
const H = 1067;

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const grad = (id, stops) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops
    .map(([o, c]) => `<stop offset="${o}%" stop-color="${c}"/>`)
    .join("")}</linearGradient>`;

const skyDef = (p) => grad("sky", [[0, p.sky[0]], [58, p.sky[1]], [100, p.sky[2]]]);
const base = () => `<rect width="${W}" height="${H}" fill="url(#sky)"/>`;

const rng = (seed) => () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);

// Chinese hip roof: trapezoid with upturned eave tips.
function hipRoof(cx, yBase, halfW, height, inset, color, opacity = 1) {
  const bl = [cx - halfW, yBase];
  const tl = [cx - halfW + inset, yBase - height];
  const tr = [cx + halfW - inset, yBase - height];
  const br = [cx + halfW, yBase];
  const tip = halfW * 0.1;
  const rise = height * 0.3;
  return `<g opacity="${opacity}">
    <path d="M ${bl[0]} ${bl[1]} L ${tl[0]} ${tl[1]} L ${tr[0]} ${tr[1]} L ${br[0]} ${br[1]} Z" fill="${color}"/>
    <path d="M ${bl[0]} ${bl[1]} L ${bl[0] - tip} ${bl[1] - rise} L ${bl[0] + tip * 0.6} ${bl[1] - rise * 0.3} L ${bl[0] + tip} ${bl[1]} Z" fill="${color}"/>
    <path d="M ${br[0]} ${br[1]} L ${br[0] + tip} ${br[1] - rise} L ${br[0] - tip * 0.6} ${br[1] - rise * 0.3} L ${br[0] - tip} ${br[1]} Z" fill="${color}"/>
    <rect x="${cx - halfW + inset}" y="${yBase - height - 14}" width="${(halfW - inset) * 2}" height="16" fill="${color}"/>
  </g>`;
}

const scenes = {
  plane: (p) => ({
    defs: skyDef(p),
    body: `${base()}
      <circle cx="1230" cy="290" r="105" fill="${p.sun}" opacity="0.9"/>
      <ellipse cx="360" cy="300" rx="230" ry="54" fill="rgba(255,255,255,0.15)"/>
      <ellipse cx="600" cy="345" rx="170" ry="42" fill="rgba(255,255,255,0.11)"/>
      <ellipse cx="1150" cy="640" rx="280" ry="62" fill="rgba(255,255,255,0.09)"/>
      <g transform="translate(760 520) rotate(-8)">
        <path d="M -250 0 Q -250 -26 -190 -30 L 150 -34 Q 250 -30 268 0 Q 250 30 150 34 L -190 30 Q -250 26 -250 0 Z" fill="${p.ink}"/>
        <path d="M -40 -30 L 40 -30 L 118 -186 L 44 -186 Z" fill="${p.ink}"/>
        <path d="M -40 30 L 40 30 L 118 186 L 44 186 Z" fill="${p.ink}"/>
        <path d="M -196 -26 L -150 -26 L -196 -128 L -238 -128 Z" fill="${p.ink}"/>
        <path d="M -196 26 L -150 26 L -196 128 L -238 128 Z" fill="${p.ink}"/>
        <circle cx="196" cy="-8" r="8" fill="rgba(255,255,255,0.6)"/>
        <circle cx="150" cy="-8" r="6" fill="rgba(255,255,255,0.4)"/>
      </g>
      <rect y="${H - 190}" width="${W}" height="190" fill="rgba(255,255,255,0.10)"/>`,
  }),

  city: (p) => {
    const rnd = rng(p.seed ?? 7);
    const parts = [];
    let x = -60;
    while (x < W + 60) {
      const w = 70 + rnd() * 120;
      const h = 200 + rnd() * 430;
      const y = H - 130 - h;
      parts.push(
        `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" fill="${p.ink}" opacity="${(0.5 + rnd() * 0.45).toFixed(2)}"/>`,
      );
      for (let wy = y + 26; wy < H - 160; wy += 36) {
        for (let wx = x + 14; wx < x + w - 20; wx += 28) {
          if (rnd() > 0.5)
            parts.push(
              `<rect x="${wx.toFixed(0)}" y="${wy.toFixed(0)}" width="13" height="17" fill="${p.light}" opacity="${(0.2 + rnd() * 0.65).toFixed(2)}"/>`,
            );
        }
      }
      x += w + 6 + rnd() * 30;
    }
    return {
      defs: skyDef(p),
      body: `${base()}${parts.join("")}<rect y="${H - 130}" width="${W}" height="130" fill="${p.ground}"/>`,
    };
  },

  wall: (p) => {
    const pts = [];
    for (let x = -60; x <= W + 60; x += 40) {
      pts.push([x, 640 - Math.sin(x / 300) * 110 - Math.sin(x / 95) * 16]);
    }
    const top = pts.map(([x, y]) => `${x.toFixed(0)} ${y.toFixed(0)}`).join(" L ");
    const bot = pts
      .slice()
      .reverse()
      .map(([x, y]) => `${x.toFixed(0)} ${(y + 130).toFixed(0)}`)
      .join(" L ");
    const cren = pts
      .map(([x, y]) => `<rect x="${(x - 11).toFixed(0)}" y="${(y - 30).toFixed(0)}" width="22" height="32" fill="${p.wall}"/>`)
      .join("");
    const towers = [260, 780, 1300]
      .map((tx) => {
        const y = 640 - Math.sin(tx / 300) * 110 - Math.sin(tx / 95) * 16;
        return `<rect x="${tx - 46}" y="${(y - 120).toFixed(0)}" width="92" height="150" fill="${p.wall}"/>
                <rect x="${tx - 58}" y="${(y - 140).toFixed(0)}" width="116" height="26" fill="${p.wall}"/>
                <rect x="${tx - 16}" y="${(y - 96).toFixed(0)}" width="32" height="46" fill="${p.ink}" opacity="0.55"/>`;
      })
      .join("");
    return {
      defs: skyDef(p),
      body: `${base()}
        <circle cx="1180" cy="300" r="96" fill="${p.sun}" opacity="0.85"/>
        <path d="M -60 760 L 260 560 L 520 700 L 820 500 L 1120 690 L 1420 540 L ${W + 60} 720 L ${W + 60} ${H} L -60 ${H} Z" fill="${p.far}" opacity="0.85"/>
        <path d="M -60 860 L 320 700 L 640 820 L 980 660 L 1320 800 L ${W + 60} 700 L ${W + 60} ${H} L -60 ${H} Z" fill="${p.mid}"/>
        <path d="M ${top} L ${bot} Z" fill="${p.wall}"/>
        ${cren}${towers}
        <path d="M -60 980 L 400 880 L 900 960 L 1400 860 L ${W + 60} 940 L ${W + 60} ${H} L -60 ${H} Z" fill="${p.near}"/>`,
    };
  },

  palace: (p) => ({
    defs: skyDef(p),
    body: `${base()}
      <circle cx="300" cy="250" r="88" fill="${p.sun}" opacity="0.8"/>
      <rect y="${H - 300}" width="${W}" height="300" fill="${p.ground}"/>
      <rect x="380" y="660" width="840" height="200" fill="${p.ink}"/>
      ${hipRoof(800, 660, 520, 150, 190, p.roof)}
      <rect x="740" y="486" width="120" height="26" fill="${p.roof}"/>
      ${[440, 560, 680, 800, 920, 1040, 1160]
        .map((cx) => `<rect x="${cx}" y="690" width="26" height="170" fill="${p.light}" opacity="0.32"/>`)
        .join("")}
      <rect x="380" y="840" width="840" height="26" fill="${p.light}" opacity="0.22"/>
      <rect x="0" y="${H - 120}" width="${W}" height="120" fill="${p.near}"/>`,
  }),

  train: (p) => {
    const rnd = rng(p.seed ?? 31);
    const stars = Array.from(
      { length: 90 },
      () =>
        `<circle cx="${(rnd() * W).toFixed(0)}" cy="${(rnd() * 420).toFixed(0)}" r="${(rnd() * 2 + 0.6).toFixed(1)}" fill="#ffffff" opacity="${(0.2 + rnd() * 0.6).toFixed(2)}"/>`,
    ).join("");
    const yTop = 560;
    const yBot = 760;
    return {
      defs: skyDef(p),
      body: `${base()}${stars}
        <path d="M -60 640 L 380 560 L 860 630 L 1340 540 L ${W + 60} 620 L ${W + 60} ${H} L -60 ${H} Z" fill="${p.far}" opacity="0.55"/>
        <rect y="${yBot + 40}" width="${W}" height="${H - yBot - 40}" fill="${p.ground}"/>
        <rect y="${yBot + 96}" width="${W}" height="12" fill="${p.light}" opacity="0.3"/>
        <rect y="${yBot + 128}" width="${W}" height="8" fill="${p.light}" opacity="0.18"/>
        <path d="M 60 ${yTop} L 1180 ${yTop} L 1180 ${yBot} L 60 ${yBot} Z" fill="${p.ink}"/>
        <path d="M 1180 ${yTop} L 1330 ${yTop + 46} L 1420 ${yBot} L 1180 ${yBot} Z" fill="${p.ink}"/>
        <rect x="60" y="${yTop + 96}" width="1360" height="14" fill="${p.light}" opacity="0.42"/>
        ${Array.from({ length: 9 }, (_, i) => `<rect x="${110 + i * 122}" y="${yTop + 34}" width="92" height="50" rx="7" fill="${p.light}" opacity="0.5"/>`).join("")}
        <path d="M 1200 ${yTop + 16} L 1300 ${yTop + 52} L 1330 ${yTop + 96} L 1200 ${yTop + 96} Z" fill="${p.light}" opacity="0.3"/>
        <circle cx="1330" cy="${yBot - 34}" r="13" fill="${p.sun}" opacity="0.9"/>
        <rect x="0" y="${yBot}" width="${W}" height="40" fill="${p.near}"/>`,
    };
  },

  campus: (p) => ({
    defs: skyDef(p),
    body: `${base()}
      <rect y="${H - 260}" width="${W}" height="260" fill="${p.ground}"/>
      <rect x="120" y="560" width="420" height="300" fill="${p.ink}"/>
      <rect x="1060" y="600" width="420" height="260" fill="${p.ink}" opacity="0.9"/>
      <rect x="620" y="420" width="360" height="440" fill="${p.ink}"/>
      <rect x="740" y="300" width="120" height="130" fill="${p.ink}"/>
      <rect x="770" y="240" width="60" height="70" fill="${p.ink}"/>
      ${Array.from({ length: 5 }, (_, r) =>
        Array.from(
          { length: 4 },
          (_, c) =>
            `<rect x="${660 + c * 78}" y="${470 + r * 76}" width="52" height="46" fill="${p.light}" opacity="${(0.25 + ((r + c) % 3) * 0.18).toFixed(2)}"/>`,
        ).join(""),
      ).join("")}
      ${Array.from({ length: 3 }, (_, r) =>
        Array.from(
          { length: 5 },
          (_, c) => `<rect x="${160 + c * 76}" y="${610 + r * 76}" width="50" height="44" fill="${p.light}" opacity="0.3"/>`,
        ).join(""),
      ).join("")}
      ${Array.from({ length: 3 }, (_, r) =>
        Array.from(
          { length: 5 },
          (_, c) => `<rect x="${1100 + c * 76}" y="${650 + r * 70}" width="50" height="40" fill="${p.light}" opacity="0.28"/>`,
        ).join(""),
      ).join("")}
      <rect x="0" y="${H - 90}" width="${W}" height="90" fill="${p.near}"/>`,
  }),

  factory: (p) => ({
    defs: skyDef(p),
    body: `${base()}
      <rect y="${H - 240}" width="${W}" height="240" fill="${p.ground}"/>
      <rect x="240" y="300" width="70" height="520" fill="${p.ink}"/>
      <rect x="360" y="380" width="56" height="440" fill="${p.ink}" opacity="0.85"/>
      <ellipse cx="275" cy="270" rx="90" ry="46" fill="rgba(255,255,255,0.16)"/>
      <ellipse cx="330" cy="200" rx="120" ry="52" fill="rgba(255,255,255,0.11)"/>
      <path d="M 520 820 L 520 620 L 700 520 L 700 620 L 880 520 L 880 620 L 1060 520 L 1060 620 L 1240 520 L 1240 620 L 1420 520 L 1420 820 Z" fill="${p.ink}"/>
      <rect x="520" y="820" width="900" height="60" fill="${p.ink}" opacity="0.8"/>
      ${Array.from({ length: 6 }, (_, i) => `<rect x="${560 + i * 145}" y="700" width="90" height="70" fill="${p.light}" opacity="0.4"/>`).join("")}
      <rect x="0" y="${H - 120}" width="${W}" height="120" fill="${p.near}"/>`,
  }),

  river: (p) => {
    const rnd = rng(p.seed ?? 11);
    const horizon = 620;
    const parts = [];
    let x = -40;
    while (x < W + 40) {
      const w = 60 + rnd() * 110;
      const h = 120 + rnd() * 300;
      parts.push(
        `<rect x="${x.toFixed(0)}" y="${(horizon - h).toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" fill="${p.ink}" opacity="${(0.6 + rnd() * 0.35).toFixed(2)}"/>`,
      );
      for (let wy = horizon - h + 20; wy < horizon - 20; wy += 32) {
        for (let wx = x + 12; wx < x + w - 18; wx += 26) {
          if (rnd() > 0.5)
            parts.push(
              `<rect x="${wx.toFixed(0)}" y="${wy.toFixed(0)}" width="12" height="15" fill="${p.light}" opacity="${(0.25 + rnd() * 0.6).toFixed(2)}"/>`,
            );
        }
      }
      x += w + 6 + rnd() * 24;
    }
    const ripples = Array.from({ length: 26 }, (_, i) => {
      const y = horizon + 30 + i * 16;
      const w = 120 + rnd() * 420;
      const rx = rnd() * (W - w);
      return `<rect x="${rx.toFixed(0)}" y="${y}" width="${w.toFixed(0)}" height="5" rx="2.5" fill="${p.light}" opacity="${(0.05 + rnd() * 0.16).toFixed(2)}"/>`;
    }).join("");
    return {
      defs: skyDef(p),
      body: `${base()}
        <circle cx="1180" cy="240" r="86" fill="${p.sun}" opacity="0.8"/>
        ${parts.join("")}
        <rect y="${horizon}" width="${W}" height="${H - horizon}" fill="${p.water}"/>
        ${ripples}`,
    };
  },

  lake: (p) => ({
    defs: skyDef(p),
    body: `${base()}
      <circle cx="1180" cy="250" r="92" fill="${p.sun}" opacity="0.85"/>
      <path d="M -60 620 L 260 420 L 520 560 L 800 380 L 1100 560 L 1420 430 L ${W + 60} 600 L ${W + 60} 700 L -60 700 Z" fill="${p.far}" opacity="0.8"/>
      <path d="M -60 700 L 340 560 L 700 680 L 1060 540 L 1420 660 L ${W + 60} 620 L ${W + 60} 760 L -60 760 Z" fill="${p.mid}"/>
      <g transform="translate(1180 700)">
        <rect x="-16" y="-150" width="32" height="150" fill="${p.ink}"/>
        ${[0, 1, 2, 3]
          .map((i) => `<path d="M ${-70 + i * 8} ${-40 - i * 34} L 0 ${-78 - i * 34} L ${70 - i * 8} ${-40 - i * 34} Z" fill="${p.ink}"/>`)
          .join("")}
      </g>
      <rect y="760" width="${W}" height="${H - 760}" fill="${p.water}"/>
      ${Array.from({ length: 18 }, (_, i) => `<rect x="${(i * 97) % (W - 300)}" y="${790 + i * 15}" width="${180 + (i % 5) * 90}" height="5" rx="2.5" fill="${p.light}" opacity="0.12"/>`).join("")}`,
  }),

  garden: (p) => ({
    defs: skyDef(p),
    body: `${base()}
      <rect y="${H - 420}" width="${W}" height="420" fill="${p.ground}"/>
      <rect x="600" y="700" width="400" height="40" fill="${p.ink}"/>
      ${[-170, -60, 60, 170].map((cx) => `<rect x="${800 + cx - 12}" y="480" width="24" height="220" fill="${p.ink}"/>`).join("")}
      ${hipRoof(800, 480, 300, 120, 110, p.roof)}
      <ellipse cx="800" cy="960" rx="520" ry="90" fill="${p.water}"/>
      <ellipse cx="800" cy="950" rx="420" ry="60" fill="${p.light}" opacity="0.10"/>
      ${[180, 320, 1320, 1460]
        .map(
          (tx, i) =>
            `<g transform="translate(${tx} ${760 + (i % 2) * 40})"><rect x="-10" y="-120" width="20" height="120" fill="${p.ink}"/><ellipse cx="0" cy="-160" rx="90" ry="70" fill="${p.ink}" opacity="0.9"/></g>`,
        )
        .join("")}`,
  }),

  street: (p) => {
    const rnd = rng(p.seed ?? 41);
    const groundY = 830;
    const parts = [];
    let x = -40;
    while (x < W + 40) {
      const w = 150 + rnd() * 130;
      const h = 300 + rnd() * 240;
      const top = groundY - h;
      parts.push(`<rect x="${x.toFixed(0)}" y="${top.toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" fill="${p.ink}" opacity="${(0.82 + rnd() * 0.18).toFixed(2)}"/>`);
      parts.push(`<rect x="${(x - 8).toFixed(0)}" y="${(top - 16).toFixed(0)}" width="${(w + 16).toFixed(0)}" height="18" fill="${p.ink}"/>`);
      const cols = Math.max(2, Math.floor(w / 62));
      const rows = Math.max(2, Math.floor(h / 96));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (rnd() > 0.72) continue;
          const wx = x + 22 + c * ((w - 44) / cols);
          const wy = top + 34 + r * ((h - 150) / rows);
          parts.push(
            `<rect x="${wx.toFixed(0)}" y="${wy.toFixed(0)}" width="${((w - 44) / cols - 16).toFixed(0)}" height="${((h - 150) / rows - 26).toFixed(0)}" fill="${p.light}" opacity="${(0.16 + rnd() * 0.42).toFixed(2)}"/>`,
          );
        }
      }
      const aw = w - 30;
      parts.push(`<rect x="${(x + 15).toFixed(0)}" y="${(groundY - 96).toFixed(0)}" width="${aw.toFixed(0)}" height="26" fill="${p.roof}" opacity="0.9"/>`);
      parts.push(`<rect x="${(x + 26).toFixed(0)}" y="${(groundY - 66).toFixed(0)}" width="${(aw - 22).toFixed(0)}" height="66" fill="${p.light}" opacity="0.14"/>`);
      x += w + 10 + rnd() * 26;
    }
    return {
      defs: skyDef(p),
      body: `${base()}
        <circle cx="1240" cy="230" r="86" fill="${p.sun}" opacity="0.8"/>
        ${parts.join("")}
        <rect y="${groundY}" width="${W}" height="${H - groundY}" fill="${p.near}"/>
        <rect y="${groundY}" width="${W}" height="10" fill="${p.light}" opacity="0.16"/>
        ${Array.from({ length: 5 }, (_, i) => `<rect x="${120 + i * 320}" y="${groundY + 70 + (i % 2) * 40}" width="180" height="8" rx="4" fill="${p.light}" opacity="0.1"/>`).join("")}`,
    };
  },

  night: (p) => {
    const rnd = rng(p.seed ?? 23);
    const stars = Array.from(
      { length: 160 },
      () =>
        `<circle cx="${(rnd() * W).toFixed(0)}" cy="${(rnd() * 520).toFixed(0)}" r="${(rnd() * 2.2 + 0.6).toFixed(1)}" fill="#ffffff" opacity="${(0.25 + rnd() * 0.7).toFixed(2)}"/>`,
    ).join("");
    const parts = [];
    let x = -40;
    while (x < W + 40) {
      const w = 80 + rnd() * 130;
      const h = 180 + rnd() * 380;
      const y = H - 120 - h;
      parts.push(`<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" fill="${p.ink}"/>`);
      for (let wy = y + 24; wy < H - 150; wy += 34) {
        for (let wx = x + 14; wx < x + w - 20; wx += 26) {
          if (rnd() > 0.45)
            parts.push(
              `<rect x="${wx.toFixed(0)}" y="${wy.toFixed(0)}" width="12" height="16" fill="${p.light}" opacity="${(0.3 + rnd() * 0.7).toFixed(2)}"/>`,
            );
        }
      }
      x += w + 6 + rnd() * 26;
    }
    return {
      defs: skyDef(p),
      body: `${base()}${stars}${parts.join("")}<rect y="${H - 120}" width="${W}" height="120" fill="${p.ground}"/>`,
    };
  },

  museum: (p) => ({
    defs: skyDef(p),
    body: `${base()}
      <rect y="${H - 280}" width="${W}" height="280" fill="${p.ground}"/>
      <rect x="200" y="520" width="1200" height="320" fill="${p.ink}"/>
      <rect x="160" y="480" width="1280" height="60" fill="${p.ink}" opacity="0.9"/>
      ${Array.from({ length: 9 }, (_, i) => `<rect x="${260 + i * 130}" y="560" width="46" height="280" fill="${p.light}" opacity="0.28"/>`).join("")}
      <rect x="700" y="700" width="200" height="140" fill="${p.light}" opacity="0.2"/>
      <rect x="0" y="${H - 100}" width="${W}" height="100" fill="${p.near}"/>`,
  }),

  park: (p) => ({
    defs: skyDef(p),
    body: `${base()}
      <circle cx="1240" cy="240" r="88" fill="${p.sun}" opacity="0.85"/>
      <rect y="${H - 380}" width="${W}" height="380" fill="${p.ground}"/>
      <path d="M 760 ${H} L 880 ${H - 380} L 940 ${H - 380} L 1060 ${H} Z" fill="${p.light}" opacity="0.07"/>
      ${[140, 300, 460, 1180, 1340, 1500]
        .map(
          (tx, i) =>
            `<g transform="translate(${tx} ${820 + (i % 3) * 30})"><rect x="-12" y="-150" width="24" height="150" fill="${p.ink}"/><ellipse cx="0" cy="-200" rx="110" ry="86" fill="${p.ink}" opacity="0.92"/><ellipse cx="-50" cy="-160" rx="70" ry="56" fill="${p.ink}" opacity="0.8"/></g>`,
        )
        .join("")}
      <rect y="${H - 120}" width="${W}" height="120" fill="${p.near}" opacity="0.85"/>`,
  }),
};

const P = {
  dawn: { sky: ["#2b1b3d", "#8e4a6b", "#f0a07c"], sun: "#ffd6a5", ink: "#1a1024", light: "#ffe8d6", ground: "#1a1024", near: "#0d0714", far: "#3b2a4a", mid: "#2a1c38", roof: "#1a1024", wall: "#2a1c38", water: "#241a33" },
  dusk: { sky: ["#1b2a41", "#3d5a80", "#98c1d9"], sun: "#f4d58d", ink: "#0b132b", light: "#e8f1f8", ground: "#0b132b", near: "#05070f", far: "#1b2a41", mid: "#14213d", roof: "#0b132b", wall: "#14213d", water: "#0b132b" },
  day: { sky: ["#1d4e89", "#5fa8d3", "#cfe8f7"], sun: "#fff3b0", ink: "#12324f", light: "#ffffff", ground: "#12324f", near: "#0a1f33", far: "#2a6f97", mid: "#1d4e89", roof: "#12324f", wall: "#1d4e89", water: "#1d4e89" },
  night: { sky: ["#05070f", "#0d1b2a", "#1b263b"], sun: "#e8eef7", ink: "#04060c", light: "#ffd166", ground: "#04060c", near: "#020306", far: "#0d1b2a", mid: "#0a1420", roof: "#04060c", wall: "#0a1420", water: "#04060c" },
  warm: { sky: ["#3a1c1c", "#8c3b2e", "#e0a458"], sun: "#ffe0a3", ink: "#2a1210", light: "#ffe9c9", ground: "#2a1210", near: "#160908", far: "#5c2a22", mid: "#3f1d18", roof: "#2a1210", wall: "#3f1d18", water: "#2a1210" },
  green: { sky: ["#0b2b26", "#1b4332", "#74c69d"], sun: "#f6f7d7", ink: "#08201c", light: "#e6fff2", ground: "#08201c", near: "#041210", far: "#14503c", mid: "#0f3a2c", roof: "#08201c", wall: "#0f3a2c", water: "#0b2b26" },
  steel: { sky: ["#1f2933", "#52606d", "#cbd2d9"], sun: "#ffe8a3", ink: "#101820", light: "#e4e7eb", ground: "#101820", near: "#080c11", far: "#3e4c59", mid: "#2b3641", roof: "#101820", wall: "#2b3641", water: "#101820" },
};

function renderSvg(sceneName, palName, label, sub, seed) {
  const p = { ...P[palName], seed };
  const { defs, body } = scenes[sceneName](p);
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      ${defs}
      <linearGradient id="cap" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="rgba(0,0,0,0)"/>
        <stop offset="100%" stop-color="rgba(0,0,0,0.72)"/>
      </linearGradient>
      <radialGradient id="vig" cx="50%" cy="45%" r="78%">
        <stop offset="55%" stop-color="rgba(0,0,0,0)"/>
        <stop offset="100%" stop-color="rgba(0,0,0,0.42)"/>
      </radialGradient>
    </defs>
    ${body}
    <rect width="${W}" height="${H}" fill="url(#vig)"/>
    <rect x="0" y="${H - 250}" width="${W}" height="250" fill="url(#cap)"/>
    <text x="80" y="${H - 108}" font-family="Georgia, 'Times New Roman', serif" font-size="70" fill="#ffffff">${esc(label)}</text>
    <text x="84" y="${H - 60}" font-family="Helvetica, Arial, sans-serif" font-size="29" fill="rgba(255,255,255,0.78)">${esc(sub)}</text>
  </svg>`;
}

async function makeImage(sceneName, palName, label, sub, seed) {
  const svg = renderSvg(sceneName, palName, label, sub, seed);
  return sharp(Buffer.from(svg)).jpeg({ quality: 88 }).toBuffer();
}

function coverSvg() {
  const cw = 2400;
  const ch = 1350;
  return `<svg width="${cw}" height="${ch}" viewBox="0 0 ${cw} ${ch}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="s" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#150d28"/>
        <stop offset="38%" stop-color="#5c2f52"/>
        <stop offset="68%" stop-color="#c96a4e"/>
        <stop offset="100%" stop-color="#f2b877"/>
      </linearGradient>
    </defs>
    <rect width="${cw}" height="${ch}" fill="url(#s)"/>
    <circle cx="1760" cy="700" r="150" fill="#ffe3b0" opacity="0.92"/>
    <path d="M0 880 L420 690 L820 850 L1240 630 L1660 840 L2060 680 L2400 850 L2400 1350 L0 1350 Z" fill="#3a2340" opacity="0.85"/>
    <path d="M0 1010 L520 840 L980 980 L1460 800 L1940 970 L2400 830 L2400 1350 L0 1350 Z" fill="#241531"/>
    <path d="M0 1120 L400 1010 L800 1090 L1200 980 L1600 1070 L2000 970 L2400 1050 L2400 1350 L0 1350 Z" fill="#120a1c"/>
    <path d="M0 1240 L600 1150 L1200 1220 L1800 1130 L2400 1200 L2400 1350 L0 1350 Z" fill="#08040e"/>
  </svg>`;
}

/* ------------------------------------------------------------------ data */

const TRIP = {
  title: "VIVES China Tech Trip 2027",
  slug: SLUG,
  summary:
    "Negen dagen, vier regio's: Beijing, Shenyang, Shanghai, Suzhou en Hangzhou. Van de Grote Muur tot de fabrieksvloer van Alibaba.",
  intro:
    "Negen dagen, vier regio's en een programma dat van de Grote Muur tot de fabrieksvloer van Alibaba loopt. Dit is de volledige reis van de VIVES China Tech Trip 2027, dag per dag.\n\nWe vertrekken op 25 maart vanuit Brussel, landen op 26 maart in Beijing, trekken noordwaarts naar Shenyang, nemen de slaaptrein naar Shanghai en sluiten af met Suzhou, Hangzhou en een laatste dag in Shanghai.",
  info:
    "Periode: 25 maart – 3 april 2027\nRoute: Brussel · Beijing · Shenyang · Shanghai · Suzhou · Hangzhou\n\nHeenvlucht: 25 maart 12:00 · CA964 BRU → PEK, aankomst 26 maart 04:45\nTerugvlucht: 2 april 21:10 · CA8358 PVG → PEK, dan CA963 02:10 → BRU, aankomst 3 april 06:45\nStudenten die een week langer blijven vliegen terug op 9 april.\n\nSlaaptrein: Beijing → Shanghai in de nacht van 30 maart.\n\nPraktisch\n· Paspoort en visum: geldig paspoort en visum voor vertrek gecontroleerd\n· Verzekering: reis- en medische dekking voor iedereen\n· Vaccinaties: aanbevolen vaccinaties voor vertrek\n· Geld: Alipay of Wise ingesteld en getest in Beijing op 26 maart\n· Veiligheid: noodcontacten en groepsregels\n· Google Forms: formulieren die voor vertrek ingevuld moeten worden",
  startDate: "2027-03-25",
  endDate: "2027-04-03",
  countries: ["China", "België"],
  cities: ["Brussel", "Beijing", "Shenyang", "Shanghai", "Suzhou", "Hangzhou"],
  isPublic: true,
  requireApproval: false,
};

const EVENTS = [
  {
    title: "Vertrek uit Brussel",
    occurredAt: "2027-03-25T09:00",
    locationName: "Brussels Airport Zaventem, België",
    latitude: 50.9014,
    longitude: 4.4844,
    body: "De hele groep verzamelt op Brussels Airport Zaventem. Koffers wegen, paspoorten dubbelchecken en nog snel een koffie voor de gate. Om 12:00 stijgen we op met Air China CA964 richting Beijing Capital.",
    images: [
      ["plane", "dusk", "Klaar voor vertrek", "Brussels Airport Zaventem · 09:00"],
      ["city", "dawn", "Zaventem", "Inchecken en paspoortcontrole"],
    ],
  },
  {
    title: "Nachtvlucht CA964 naar Beijing",
    occurredAt: "2027-03-25T12:00",
    locationName: "Brussels Airport Zaventem, België",
    latitude: 50.9014,
    longitude: 4.4844,
    body: "CA964, Brussels → Beijing Capital. Een lange vlucht met een tijdsverschil van zeven uur erbovenop. Slapen, films kijken, en vooral wennen aan het idee dat we morgen in China wakker worden.",
    images: [["plane", "night", "CA964", "Brussel → Beijing Capital · 12:00"]],
  },
  {
    title: "Aankomst in Beijing",
    occurredAt: "2027-03-26T04:45",
    locationName: "Beijing Capital International Airport, China",
    latitude: 40.0799,
    longitude: 116.6031,
    body: "Om 04:45 lokale tijd landen we op Beijing Capital. De bus staat klaar en de koffers blijven aan boord — we gaan meteen door. Eerste stop: Ditan Park voor een klassiek Beijing-ontbijt.",
    images: [
      ["plane", "dawn", "Aankomst Beijing", "Beijing Capital · 04:45"],
      ["city", "dawn", "Eerste ochtend", "Beijing bij zonsopgang"],
    ],
  },
  {
    title: "Ditan Park en eerste kennismaking",
    occurredAt: "2027-03-26T07:30",
    locationName: "Ditan Park, Beijing, China",
    latitude: 39.9497,
    longitude: 116.4097,
    body: "In Ditan Park zien we voor het eerst hoe Beijing 's ochtends wakker wordt: tai chi, dansende groepen, vogels in kooien en veel ontbijtkraampjes. Daarna testen we Alipay en Wise, zodat iedereen kan betalen.",
    images: [
      ["park", "green", "Ditan Park", "Klassiek Beijing-ontbijt"],
      ["park", "day", "Ochtendgymnastiek", "Tai chi in het park"],
    ],
  },
  {
    title: "Xiaomi fabriek",
    occurredAt: "2027-03-26T14:00",
    locationName: "Xiaomi Campus, Beijing, China",
    latitude: 40.0403,
    longitude: 116.3376,
    body: "Bezoek aan de Xiaomi-fabriek. Een rondleiding door de productielijnen en een inkijk in hoe een van de grootste techbedrijven ter wereld zijn toestellen bouwt.",
    images: [
      ["factory", "steel", "Xiaomi", "Rondleiding door de fabriek"],
      ["city", "day", "Campus", "Xiaomi hoofdkwartier"],
    ],
  },
  {
    title: "Ambassade en inchecken Hoco Hotel",
    occurredAt: "2027-03-26T18:30",
    locationName: "Beijing, China",
    latitude: 39.9042,
    longitude: 116.4074,
    body: "Na het avondeten bezoeken we de ambassade. Daarna checken we in bij het Hoco Hotel — na een vlucht van tien uur is een bed meer dan welkom.",
    images: [["night", "night", "Hoco Hotel", "Inchecken in Beijing"]],
  },
  {
    title: "Mutianyu Great Wall",
    occurredAt: "2027-03-27T09:00",
    locationName: "Mutianyu Great Wall, Beijing, China",
    latitude: 40.4319,
    longitude: 116.5704,
    body: "Na het ontbijt rijden we met de bus naar de Mutianyu Grote Muur. Na een lokale buffetlunch klimmen we de muur op: torens, trappen en een uitzicht dat je alleen van foto's kent.",
    images: [
      ["wall", "dusk", "Mutianyu", "De Grote Muur · 27 maart"],
      ["wall", "day", "Klimmen", "Torens en trappen"],
      ["wall", "warm", "Uitzicht", "Over de bergen bij Mutianyu"],
    ],
  },
  {
    title: "Vlaggenceremonie op Tiananmen",
    occurredAt: "2027-03-27T18:30",
    locationName: "Tiananmen Square, Beijing, China",
    latitude: 39.9055,
    longitude: 116.3976,
    body: "Terug in de stad eten we traditioneel Chinees en wonen we de vlaggenceremonie bij op het Tiananmen-plein. Een indrukwekkend einde van een lange dag.",
    images: [
      ["palace", "warm", "Tiananmen", "Vlaggenceremonie"],
      ["street", "night", "Avondeten", "Traditioneel Chinees diner"],
    ],
  },
  {
    title: "Verboden Stad",
    occurredAt: "2027-03-28T09:00",
    locationName: "Forbidden City, Beijing, China",
    latitude: 39.9163,
    longitude: 116.3972,
    body: "Koffers in de bus en dan naar de Verboden Stad. Uren wandelen door poorten, binnenplaatsen en paleizen. Na een lunchpauze in de buurt eten we in een hutong.",
    images: [
      ["palace", "day", "Verboden Stad", "Beijing · 28 maart"],
      ["palace", "dusk", "Paleizen", "Binnenplaatsen en poorten"],
      ["street", "warm", "Hutong", "Lunch in de hutong"],
    ],
  },
  {
    title: "Trein naar Shenyang",
    occurredAt: "2027-03-28T18:00",
    locationName: "Beijing Railway Station, China",
    latitude: 39.9029,
    longitude: 116.427,
    body: "In de avond nemen we de trein van Beijing naar Shenyang. Bij aankomst wacht een diner en een welkomstreceptie, daarna checken de studenten in op de campus.",
    images: [["train", "night", "Naar Shenyang", "Beijing → Shenyang"]],
  },
  {
    title: "Shenyang Aerospace University",
    occurredAt: "2027-03-29T08:30",
    locationName: "Shenyang Aerospace University, China",
    latitude: 41.9214,
    longitude: 123.401,
    body: "Een volledige dag op de Shenyang Aerospace University. Ontbijt in de kantine, een rondleiding over de campus, en 's middags een dumplings-workshop als lunch.",
    images: [
      ["campus", "day", "Campus", "Shenyang Aerospace University"],
      ["campus", "dusk", "Rondleiding", "Over de campus"],
    ],
  },
  {
    title: "Workshops en bedrijfsbezoek",
    occurredAt: "2027-03-29T13:30",
    locationName: "Shenyang, China",
    latitude: 41.8057,
    longitude: 123.4315,
    body: "Papierknip-workshop en een bezoek aan SIASUN en/of Bekaert. 's Avonds een vriendschappelijke voetbalmatch, lokale BBQ en karaoke.",
    images: [
      ["factory", "steel", "SIASUN", "Bedrijfsbezoek in Shenyang"],
      ["street", "night", "BBQ en karaoke", "Avond in Shenyang"],
    ],
  },
  {
    title: "Shenyang Industrial Museum",
    occurredAt: "2027-03-30T09:00",
    locationName: "Shenyang Industrial Museum, China",
    latitude: 41.7957,
    longitude: 123.427,
    body: "Na het ontbijt in de kantine bezoeken we het Shenyang Industrial Museum. De koffers gaan weer in de bus — vanavond rijden we terug naar Beijing.",
    images: [
      ["museum", "steel", "Industrial Museum", "Shenyang · 30 maart"],
      ["train", "day", "Terug naar Beijing", "Namiddagtrein naar Beijing"],
    ],
  },
  {
    title: "Slaaptrein Beijing → Shanghai",
    occurredAt: "2027-03-30T20:00",
    locationName: "Beijing Railway Station, China",
    latitude: 39.9029,
    longitude: 116.427,
    body: "Eerst met de trein terug naar Beijing, diner onderweg, en dan de slaaptrein naar Shanghai. Rond 07:25 komen we aan.",
    images: [["train", "night", "Slaaptrein", "Beijing → Shanghai"]],
  },
  {
    title: "Aankomst Shanghai en Dawo Law Firm",
    occurredAt: "2027-03-31T07:25",
    locationName: "Former French Concession, Shanghai, China",
    latitude: 31.215,
    longitude: 121.45,
    body: "Om 07:25 arriveren we in Shanghai. De bus brengt ons naar de Former French Concession, waar om 09:00 de sessie van Philippe Snel bij Dawo Law Firm start. Lunch in het Dawo-kantoor.",
    images: [
      ["city", "dawn", "Shanghai", "Aankomst · 07:25"],
      ["street", "day", "French Concession", "Dawo Law Firm · 09:00"],
    ],
  },
  {
    title: "Melexis en ABB / AGIBOT",
    occurredAt: "2027-03-31T13:30",
    locationName: "Shanghai, China",
    latitude: 31.2304,
    longitude: 121.4737,
    body: "In de namiddag bezoeken we Melexis en daarna ABB of AGIBOT. Twee totaal verschillende gezichten van de Chinese industrie op één dag.",
    images: [
      ["factory", "day", "Melexis", "Bedrijfsbezoek in Shanghai"],
      ["factory", "steel", "ABB / AGIBOT", "Robotica en automatisering"],
    ],
  },
  {
    title: "Huangpu-riviercruise en avondeten",
    occurredAt: "2027-03-31T18:30",
    locationName: "Huangpu River, Shanghai, China",
    latitude: 31.2397,
    longitude: 121.49,
    body: "Avondcruise op de Huangpu-rivier met de skyline van Pudong aan de ene kant en de Bund aan de andere. Daarna groepsdiner bij Dishuidong en inchecken in het Lechao Hotel.",
    images: [
      ["river", "night", "Huangpu", "Avondcruise langs de Bund"],
      ["city", "night", "Pudong", "Skyline bij nacht"],
      ["night", "night", "Lechao Hotel", "Inchecken in Shanghai"],
    ],
  },
  {
    title: "Drie groepen: Suzhou en Hangzhou",
    occurredAt: "2027-04-01T07:30",
    locationName: "Shanghai Railway Station, China",
    latitude: 31.2497,
    longitude: 121.455,
    body: "Vandaag splitsen we in drie groepen. Groep 1 neemt de ochtendtrein naar Hangzhou voor een halve dag aan de Hangzhou Normal University. Groepen 2 en 3 gaan naar Suzhou voor een bedrijfsbezoek — een bouwwerf en een dronebedrijf.",
    images: [
      ["train", "dawn", "Drie groepen", "Shanghai → Suzhou / Hangzhou"],
      ["campus", "day", "Hangzhou Normal University", "Groep 1 · halve dag"],
    ],
  },
  {
    title: "Regroup in Hangzhou",
    occurredAt: "2027-04-01T14:00",
    locationName: "Hangzhou, China",
    latitude: 30.2741,
    longitude: 120.1551,
    body: "In de namiddag komen alle groepen samen in Hangzhou. Bedrijfsbezoeken bij Dahua, Brainco, Unitree en Alibaba staan op het programma.",
    images: [
      ["city", "day", "Hangzhou", "Alle groepen samen"],
      ["factory", "day", "Alibaba", "Bedrijfsbezoek in Hangzhou"],
    ],
  },
  {
    title: "West Lake en terug naar Shanghai",
    occurredAt: "2027-04-01T18:00",
    locationName: "West Lake, Hangzhou, China",
    latitude: 30.2431,
    longitude: 120.15,
    body: "Avondwandeling rond het West Lake, diner aan het water en dan de trein terug naar Shanghai.",
    images: [
      ["lake", "dusk", "West Lake", "Hangzhou · 1 april"],
      ["lake", "warm", "Avond aan het water", "Diner bij het meer"],
      ["train", "night", "Terug naar Shanghai", "Avondtrein vanuit Hangzhou"],
    ],
  },
  {
    title: "Laatste dag: pony.ai, Umicore of NIO",
    occurredAt: "2027-04-02T09:00",
    locationName: "Shanghai, China",
    latitude: 31.2304,
    longitude: 121.4737,
    body: "De laatste ochtend in Shanghai. Groep één bezoekt van 9 tot 11 uur pony.ai, Umicore of NIO, groep twee van 11 tot 13 uur.",
    images: [
      ["factory", "day", "pony.ai / NIO", "Laatste bedrijfsbezoeken"],
      ["city", "day", "Shanghai", "Ochtend in de stad"],
    ],
  },
  {
    title: "Yu Garden, Nanjing Road en de Bund",
    occurredAt: "2027-04-02T13:00",
    locationName: "Yu Garden, Shanghai, China",
    latitude: 31.2272,
    longitude: 121.4921,
    body: "Na de lunch vrije tijd in de Yu Garden, daarna wandelen over Nanjing Road naar de Bund. Afscheidsthee in de namiddag.",
    images: [
      ["garden", "green", "Yu Garden", "Klassieke tuin in Shanghai"],
      ["street", "day", "Nanjing Road", "Wandelen naar de Bund"],
      ["garden", "warm", "Afscheidsthee", "Farewell afternoon tea"],
    ],
  },
  {
    title: "Terug naar huis via Pudong",
    occurredAt: "2027-04-02T18:30",
    locationName: "Shanghai Pudong International Airport, China",
    latitude: 31.1443,
    longitude: 121.8083,
    body: "Koffers ophalen in het hotel en naar Shanghai Pudong. Om 21:30 vertrekt CA8358 naar Beijing, waar we om 23:30 aankomen. Na een tussenstop van 2u40 vertrekt CA963 om 02:10 en landen we op 3 april om 06:45 in Brussel.",
    images: [
      ["plane", "night", "Pudong", "CA8358 · 21:30 naar Beijing"],
      ["plane", "dawn", "Naar huis", "CA963 · Brussel 06:45"],
    ],
  },
];

/* ------------------------------------------------------------------ main */

async function main() {
  if (process.env.DRY === "1") {
    const fs = await import("node:fs");
    fs.mkdirSync("scripts/_preview", { recursive: true });
    let seed = 100;
    for (const ev of EVENTS) {
      for (const [scene, pal, label, sub] of ev.images) {
        const buf = await makeImage(scene, pal, label, sub, seed++);
        fs.writeFileSync(`scripts/_preview/${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.jpg`, buf);
      }
    }
    fs.writeFileSync("scripts/_preview/cover.jpg", await sharp(Buffer.from(coverSvg())).jpeg({ quality: 90 }).toBuffer());
    console.log("dry run written");
    return;
  }

  await login();

  const existing = await api("GET", "/api/trips");
  let trip = existing.trips?.find((t) => t.slug === SLUG);
  if (!trip) {
    const created = await api("POST", "/api/trips", TRIP);
    trip = created.trip;
    console.log("trip created", trip.id);
  } else {
    console.log("trip exists", trip.id);
  }

  const existingEvents = await api("GET", `/api/trips/${trip.id}/events`);
  const byTitle = new Map((existingEvents.events ?? []).map((e) => [e.title, e]));

  let seed = 100;
  for (const ev of EVENTS) {
    let eventId = byTitle.get(ev.title)?.id;
    if (!eventId) {
      const created = await api("POST", `/api/trips/${trip.id}/events`, {
        title: ev.title,
        body: ev.body,
        locationName: ev.locationName,
        latitude: ev.latitude,
        longitude: ev.longitude,
        occurredAt: ev.occurredAt,
      });
      eventId = created.event.id;
      console.log("event", ev.title);
    } else {
      console.log("skip", ev.title);
      continue;
    }

    for (const [scene, pal, label, sub] of ev.images) {
      const buf = await makeImage(scene, pal, label, sub, seed++);
      const form = new FormData();
      form.append(
        "files",
        new Blob([buf], { type: "image/jpeg" }),
        `${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.jpg`,
      );
      await api("POST", `/api/events/${eventId}/media`, form, true);
    }
  }

  // Cover
  const coverBuf = await sharp(Buffer.from(coverSvg())).jpeg({ quality: 90 }).toBuffer();
  const coverForm = new FormData();
  coverForm.append("file", new Blob([coverBuf], { type: "image/jpeg" }), "cover.jpg");
  await api("POST", `/api/trips/${trip.id}/cover`, coverForm, true);
  console.log("cover uploaded");

  await api("PATCH", `/api/trips/${trip.id}`, { isPublic: true, authorId: AUTHOR_ID });
  console.log("done");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
