import json, os, urllib.request, urllib.error

BASE = os.environ.get("BOOKSTACK_URL", "http://localhost:6875")
TOKEN = os.environ.get("BOOKSTACK_TOKEN")
if not TOKEN:
    raise SystemExit("BOOKSTACK_TOKEN is niet ingesteld (zie .env.example).")

def api(method, url, body=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(BASE + url, data=data, method=method, headers={
        "Authorization": f"Token {TOKEN}",
        "Content-Type": "application/json",
        "Accept": "application/json",
    })
    try:
        with urllib.request.urlopen(req) as r:
            raw = r.read().decode()
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"{method} {url} -> {e.code} {e.read().decode()[:200]}")

chapters = [
    ("Ontwerp", "docs/00-ontwerp.md"),
    ("Projectoverzicht", "docs/01-overzicht.md"),
    ("Architectuur", "docs/02-architectuur.md"),
    ("Installatie", "docs/03-installatie.md"),
    ("Netwerk en Cloudflare", "docs/04-netwerk-cloudflare.md"),
    ("Beheerhandleiding", "docs/05-beheer.md"),
    ("Gebruikershandleiding", "docs/06-gebruikers.md"),
    ("Back-up en herstel", "docs/07-backup-herstel.md"),
    ("Beveiliging", "docs/08-beveiliging.md"),
    ("Troubleshooting", "docs/09-troubleshooting.md"),
    ("Ontwikkeling", "docs/10-ontwikkeling.md"),
    ("Beslissingen en changelog", "docs/11-beslissingen.md"),
    ("Styling en thema", "docs/12-styling-thema.md"),
    ("Architecture (EN)", "docs/ARCHITECTURE.md"),
    ("Decisions (EN)", "docs/DECISIONS.md"),
    ("TODO (EN)", "docs/TODO.md"),
    ("Development handoff (EN)", "HANDOFF.md"),
    ("Agent instructions (EN)", "AGENTS.md"),
]

existing = api("GET", "/api/books?count=100")
book = next((b for b in existing.get("data", []) if b["name"] == "Travel Hub"), None)
if not book:
    book = api("POST", "/api/books", {"name": "Travel Hub", "description": "Documentatie voor het Travel Hub platform."})
    print("Boek aangemaakt:", book["id"])
else:
    print("Boek bestaat al:", book["id"])

# Zet het boek in de shelf "Projecten" (alle projectdocumentatie op één plek).
shelves = api("GET", "/api/shelves?count=100")
shelf = next((s for s in shelves.get("data", []) if s["name"] == "Projecten"), None)
if not shelf:
    shelf = api("POST", "/api/shelves", {"name": "Projecten", "description": "Documentatie per project."})
    print("Shelf aangemaakt:", shelf["id"])
shelf_books = [b["id"] for b in api("GET", f"/api/shelves/{shelf['id']}").get("books", [])]
if book["id"] not in shelf_books:
    shelf_books.append(book["id"])
    api("PUT", f"/api/shelves/{shelf['id']}", {
        "name": "Projecten",
        "description": "Documentatie per project.",
        "books": shelf_books,
    })
    print("Boek in shelf Projecten gezet")

existing_chapters = api("GET", f"/api/chapters?count=100&filter[book_id]={book['id']}")
chapter_map = {c["name"]: c for c in existing_chapters.get("data", [])}

for name, fname in chapters:
    chapter = chapter_map.get(name)
    if not chapter:
        chapter = api("POST", "/api/chapters", {"book_id": book["id"], "name": name})
        print("Hoofdstuk:", name)

    md = open(fname, encoding="utf-8").read()
    pages = api("GET", f"/api/pages?count=100&filter[chapter_id]={chapter['id']}")
    existing_page = next((p for p in pages.get("data", []) if p["name"] == name), None)
    if existing_page:
        api("PUT", f"/api/pages/{existing_page['id']}", {"name": name, "markdown": md})
        print("Pagina bijgewerkt:", name)
    else:
        api("POST", "/api/pages", {"chapter_id": chapter["id"], "name": name, "markdown": md})
        print("Pagina aangemaakt:", name)

print("Klaar.")
