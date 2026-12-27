import sharp from "sharp";

const BASE = process.env.BASE_URL ?? "http://192.168.0.115:3100";
const EMAIL = process.env.OWNER_EMAIL ?? "owner@travelhub.local";
const PASSWORD = process.env.OWNER_PASSWORD;
if (!PASSWORD) {
  console.error("Set OWNER_PASSWORD voordat je dit script uitvoert.");
  process.exit(1);
}

let cookies = {};
const cookieHeader = () => Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join("; ");
function storeCookies(res) {
  for (const c of res.headers.getSetCookie?.() ?? []) {
    const [pair] = c.split(";");
    const i = pair.indexOf("=");
    if (i > 0) cookies[pair.slice(0, i)] = pair.slice(i + 1);
  }
}

async function main() {
  const csrfRes = await fetch(BASE + "/api/auth/csrf");
  storeCookies(csrfRes);
  const csrf = await csrfRes.json();
  const loginRes = await fetch(BASE + "/api/auth/callback/credentials", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Cookie: cookieHeader() },
    body: new URLSearchParams({ csrfToken: csrf.csrfToken, email: EMAIL, password: PASSWORD, callbackUrl: BASE + "/admin" }),
    redirect: "manual",
  });
  storeCookies(loginRes);

  const tripsRes = await fetch(BASE + "/api/trips", { headers: { Cookie: cookieHeader() } });
  const { trips } = await tripsRes.json();
  const trip = trips.find((t) => t.slug === "demo-alpen");
  if (!trip) throw new Error("demo trip not found");

  const svg = `
  <svg width="2400" height="1350" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#1b2a41"/>
        <stop offset="55%" stop-color="#3d5a80"/>
        <stop offset="100%" stop-color="#98c1d9"/>
      </linearGradient>
    </defs>
    <rect width="2400" height="1350" fill="url(#sky)"/>
    <circle cx="1850" cy="330" r="120" fill="#f4d58d" opacity="0.9"/>
    <path d="M0 1050 L420 640 L760 900 L1180 520 L1600 880 L2000 600 L2400 900 L2400 1350 L0 1350 Z" fill="#14213d"/>
    <path d="M0 1150 L520 820 L900 1040 L1400 760 L1900 1020 L2400 800 L2400 1350 L0 1350 Z" fill="#0b132b"/>
  </svg>`;
  const buf = await sharp(Buffer.from(svg)).jpeg({ quality: 90 }).toBuffer();

  const form = new FormData();
  form.append("file", new Blob([buf], { type: "image/jpeg" }), "cover.jpg");
  const res = await fetch(`${BASE}/api/trips/${trip.id}/cover`, {
    method: "POST",
    headers: { Cookie: cookieHeader() },
    body: form,
  });
  console.log("cover upload:", res.status);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
