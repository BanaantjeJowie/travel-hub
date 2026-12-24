import fs from "node:fs";
import path from "node:path";

const BASE = process.env.BOOKSTACK_URL ?? "http://localhost:6875";
const TOKEN = process.env.BOOKSTACK_TOKEN;
if (!TOKEN) {
  console.error("BOOKSTACK_TOKEN is niet ingesteld (zie .env.example).");
  process.exit(1);
}

const headers = {
  Authorization: `Token ${TOKEN}`,
  "Content-Type": "application/json",
  Accept: "application/json",
};

async function api(method, url, body) {
  const res = await fetch(BASE + url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${url} -> ${res.status} ${text.slice(0, 200)}`);
  return text ? JSON.parse(text) : {};
}

const chapters = [
  { name: "Projectoverzicht", file: "01-overzicht.md" },
  { name: "Architectuur", file: "02-architectuur.md" },
  { name: "Installatie", file: "03-installatie.md" },
  { name: "Netwerk en Cloudflare", file: "04-netwerk-cloudflare.md" },
  { name: "Beheerhandleiding", file: "05-beheer.md" },
  { name: "Gebruikershandleiding", file: "06-gebruikers.md" },
  { name: "Back-up en herstel", file: "07-backup-herstel.md" },
  { name: "Beveiliging", file: "08-beveiliging.md" },
  { name: "Troubleshooting", file: "09-troubleshooting.md" },
  { name: "Ontwikkeling", file: "10-ontwikkeling.md" },
  { name: "Beslissingen en changelog", file: "11-beslissingen.md" },
];

const existing = await api("GET", "/api/books?count=100");
let book = existing.data?.find((b) => b.name === "Travel Hub");
if (!book) {
  book = await api("POST", "/api/books", {
    name: "Travel Hub",
    description: "Documentatie voor het Travel Hub platform.",
  });
  console.log("Boek aangemaakt:", book.id);
} else {
  console.log("Boek bestaat al:", book.id);
}

const existingChapters = await api("GET", `/api/chapters?count=100&filter[book_id]=${book.id}`);
const chapterMap = new Map((existingChapters.data ?? []).map((c) => [c.name, c]));

for (const ch of chapters) {
  let chapter = chapterMap.get(ch.name);
  if (!chapter) {
    chapter = await api("POST", "/api/chapters", { book_id: book.id, name: ch.name });
    console.log("Hoofdstuk:", ch.name);
  }

  const md = fs.readFileSync(path.join("docs", ch.file), "utf8");
  const pages = await api("GET", `/api/pages?count=100&filter[chapter_id]=${chapter.id}`);
  const existingPage = pages.data?.find((p) => p.name === ch.name);
  if (existingPage) {
    await api("PUT", `/api/pages/${existingPage.id}`, { name: ch.name, markdown: md });
    console.log("Pagina bijgewerkt:", ch.name);
  } else {
    await api("POST", "/api/pages", { chapter_id: chapter.id, name: ch.name, markdown: md });
    console.log("Pagina aangemaakt:", ch.name);
  }
}

console.log("Klaar.");
