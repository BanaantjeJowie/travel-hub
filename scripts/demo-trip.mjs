import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.BASE_URL ?? "http://192.168.0.115:3100";
const EMAIL = process.env.OWNER_EMAIL ?? "owner@travelhub.local";
const PASSWORD = process.env.OWNER_PASSWORD;
if (!PASSWORD) {
  console.error("Set OWNER_PASSWORD voordat je dit script uitvoert.");
  process.exit(1);
}

let cookies = {};

function cookieHeader() {
  return Object.entries(cookies)
    .map(([k, v]) => `${k}=${v}`)
    .join("; ");
}

function storeCookies(res) {
  const set = res.headers.getSetCookie?.() ?? [];
  for (const c of set) {
    const [pair] = c.split(";");
    const idx = pair.indexOf("=");
    if (idx > 0) cookies[pair.slice(0, idx)] = pair.slice(idx + 1);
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
    data = { raw: text.slice(0, 200) };
  }
  if (!res.ok && res.status !== 302) {
    throw new Error(`${method} ${url} -> ${res.status} ${text.slice(0, 200)}`);
  }
  return data;
}

async function login() {
  const csrf = await api("GET", "/api/auth/csrf");
  const form = new URLSearchParams({
    csrfToken: csrf.csrfToken,
    email: EMAIL,
    password: PASSWORD,
    callbackUrl: BASE + "/admin",
  });
  const res = await fetch(BASE + "/api/auth/callback/credentials", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Cookie: cookieHeader() },
    body: form,
    redirect: "manual",
  });
  storeCookies(res);
  console.log("logged in");
}

function makeImage(file, title, subtitle, c1, c2) {
  const svg = `
  <svg width="1600" height="1067" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
    </defs>
    <rect width="1600" height="1067" fill="url(#g)"/>
    <circle cx="1250" cy="220" r="140" fill="rgba(255,255,255,0.18)"/>
    <path d="M0 820 L420 560 L760 760 L1100 480 L1600 780 L1600 1067 L0 1067 Z" fill="rgba(0,0,0,0.22)"/>
    <text x="90" y="880" font-family="Georgia, serif" font-size="86" fill="#ffffff">${title}</text>
    <text x="94" y="950" font-family="Arial, sans-serif" font-size="34" fill="rgba(255,255,255,0.85)">${subtitle}</text>
  </svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 88 }).toBuffer();
}

const events = [
  {
    title: "Vertrek uit Brussel",
    body: "Vroeg op de luchthaven, koffers ingecheckt en de groep is compleet. De reis kan beginnen.",
    locationName: "Brussel",
    occurredAt: "2027-03-01T07:30",
    images: [
      ["Vertrek", "Brussel · 07:30", "#1e3a5f", "#0d1b2a"],
      ["Aan de gate", "Wachten op boarding", "#3d5a80", "#1b263b"],
    ],
  },
  {
    title: "Aankomst in Shenzhen",
    body: "Na een lange vlucht landen we in Shenzhen. De stad is groot, groen en vol licht. Eerste avondwandeling door het centrum.",
    locationName: "Shenzhen",
    occurredAt: "2027-03-02T18:00",
    images: [
      ["Shenzhen", "Eerste avond", "#0f4c5c", "#062c30"],
      ["Skyline", "Lichten van de stad", "#1b4332", "#081c15"],
      ["Straatbeeld", "Avondwandeling", "#2d6a4f", "#1b4332"],
    ],
  },
  {
    title: "Bezoek aan Tencent",
    body: "Rondleiding door het hoofdkantoor van Tencent. Veel geleerd over hun aanpak van AI en cloud.",
    locationName: "Shenzhen",
    occurredAt: "2027-03-03T10:00",
    images: [
      ["Tencent", "Hoofdkantoor", "#264653", "#14213d"],
      ["Presentatie", "Tech talk", "#2a9d8f", "#1d3557"],
    ],
  },
  {
    title: "Trein naar Xi'an",
    body: "Met de hogesnelheidstrein naar Xi'an. Onderweg veel landschap gezien: bergen, rivieren en kleine dorpen.",
    locationName: "Xi'an",
    occurredAt: "2027-03-05T09:00",
    images: [
      ["Hogesnelheidstrein", "Onderweg naar Xi'an", "#6d597a", "#355070"],
      ["Landschap", "Vanuit het raam", "#b56576", "#6d597a"],
    ],
  },
  {
    title: "Terracottaleger",
    body: "Indrukwekkend om het terracottaleger in het echt te zien. Duizenden beelden, elk met een eigen gezicht.",
    locationName: "Xi'an",
    occurredAt: "2027-03-06T11:00",
    images: [
      ["Terracottaleger", "Xi'an", "#9c6644", "#5e3023"],
      ["Opgraving", "Hal 1", "#a47148", "#6f4518"],
      ["Detail", "Beeldhouwwerk", "#bc6c25", "#7f4f24"],
    ],
  },
  {
    title: "Afscheid van China",
    body: "Laatste dag in Beijing. Nog even langs de muur en dan terug naar huis. Wat een reis.",
    locationName: "Beijing",
    occurredAt: "2027-03-12T16:00",
    images: [
      ["Grote Muur", "Beijing", "#386641", "#1b4332"],
      ["Zonsondergang", "Laatste avond", "#bc4749", "#6a040f"],
    ],
  },
];

async function main() {
  await login();

  const existing = await api("GET", "/api/trips");
  let trip = existing.trips?.find((t) => t.slug === "demo-alpen");
  if (!trip) {
    const created = await api("POST", "/api/trips", {
      title: "Demo: Roadtrip door de Alpen",
      slug: "demo-alpen",
      summary: "Een voorbeeldreis met momenten en foto's om de tijdlijn te testen.",
      intro:
        "Deze demo-reis laat zien hoe een reis eruitziet in Travel Hub: een doorlopende tijdlijn met momenten, foto's en locaties.",
      info: "Periode: maart 2027\nLanden: China\nSteden: Shenzhen, Xi'an, Beijing",
      startDate: "2027-03-01",
      endDate: "2027-03-14",
      countries: ["China"],
      cities: ["Shenzhen", "Xi'an", "Beijing"],
      isPublic: true,
      requireApproval: false,
    });
    trip = created.trip;
    console.log("trip created", trip.id);
  } else {
    console.log("trip exists", trip.id);
  }

  const existingEvents = await api("GET", `/api/trips/${trip.id}/events`);
  const existingTitles = new Set((existingEvents.events ?? []).map((e) => e.title));

  for (const ev of events) {
    if (existingTitles.has(ev.title)) {
      console.log("skip", ev.title);
      continue;
    }
    const created = await api("POST", `/api/trips/${trip.id}/events`, {
      title: ev.title,
      body: ev.body,
      locationName: ev.locationName,
      occurredAt: ev.occurredAt,
    });
    const eventId = created.event.id;
    console.log("event", ev.title);

    for (const [title, subtitle, c1, c2] of ev.images) {
      const buf = await makeImage(null, title, subtitle, c1, c2);
      const form = new FormData();
      form.append("files", new Blob([buf], { type: "image/jpeg" }), `${title.toLowerCase().replace(/\s+/g, "-")}.jpg`);
      await api("POST", `/api/events/${eventId}/media`, form, true);
    }

    await api("POST", `/api/events/${eventId}/submit`);
    await api("POST", `/api/events/${eventId}/review`, { decision: "approve" });
    console.log("published", ev.title);
  }

  await api("PATCH", `/api/trips/${trip.id}`, { isPublic: true });
  console.log("done");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
