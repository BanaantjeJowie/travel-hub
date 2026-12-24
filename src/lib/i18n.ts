export type Locale = "nl" | "en";

export const LOCALES: Locale[] = ["nl", "en"];

export const LOCALE_LABELS: Record<Locale, string> = {
  nl: "Nederlands",
  en: "English",
};

const nl = {
  "nav.travels": "Reizen",
  "nav.people": "Personen",
  "nav.admin": "Beheer",
  "nav.login": "Inloggen",
  "nav.account": "Mijn account",

  "footer.tagline": "Een zelfgehost platform voor het beheren, documenteren en delen van reizen.",
  "footer.madeBy": "Gemaakt door",
  "footer.onGithub": "op GitHub.",
  "footer.github": "GitHub",

  "home.eyebrow": "Reisarchief · zelfgehost",
  "home.title": "Reizen die je niet wilt vergeten.",
  "home.subtitle":
    "Travel Hub bundelt reisprogramma's, foto's, verslagen en locaties in één archief. Iedere reis is een eigen entiteit met eigen deelnemers, beheerders en publicatieregels.",
  "home.cta.travels": "Bekijk reizen",
  "home.cta.people": "Ontdek personen",
  "home.featured": "Uitgelicht",
  "home.openTrip": "Open reis",
  "home.recent": "Recente reizen",
  "home.allTrips": "Alle reizen",
  "home.empty.title": "Nog geen publieke reizen",
  "home.empty.body": "Zodra een reis is gepubliceerd, verschijnt ze hier.",
  "home.cta.title": "Documenteer je eigen reis.",
  "home.cta.body":
    "Publishers voegen momenten en foto's toe op één tijdlijn. Beheerders keuren goed en publiceren.",
  "home.cta.button": "Naar beheer",
  "home.media": "media",
  "home.entries": "verslagen",
  "home.by": "Door",

  "travels.eyebrow": "Overzicht",
  "travels.title": "Reizen",
  "travels.subtitle":
    "Alle reizen die publiek beschikbaar zijn. Iedere reis heeft een eigen tijdlijn met momenten en foto's.",
  "travels.empty.title": "Nog geen reizen",
  "travels.empty.body": "Er zijn momenteel geen gepubliceerde reizen.",
  "travels.dateTbd": "Datum volgt",

  "trip.route": "Route",
  "trip.places": "plekken",
  "trip.place": "plek",
  "trip.underway": "Onderweg",
  "trip.moments": "momenten",
  "trip.moment": "moment",
  "trip.intro": "Inleiding",
  "trip.info": "Info",
  "trip.editTripInfo": "Reisinfo bewerken",
  "trip.close": "Sluiten",
  "trip.cover.replace": "Omslagfoto vervangen",
  "trip.cover.add": "Omslagfoto toevoegen",
  "trip.cover.remove": "Omslag verwijderen",
  "trip.by": "Reis door",
  "trip.newMoment": "Nieuw moment",
  "trip.title": "Titel",
  "trip.datetime": "Datum en tijd",
  "trip.location": "Locatie",
  "trip.locationPlaceholder": "bv. Shenzhen",
  "trip.text": "Tekst",
  "trip.media": "Foto's of video's",
  "trip.addMoment": "Moment toevoegen",
  "trip.noMoments.title": "Nog geen momenten",
  "trip.noMoments.body": "Voeg het eerste moment toe om de tijdlijn te starten.",
  "trip.noMoments.bodyRead": "De tijdlijn wordt hier zichtbaar zodra er momenten zijn toegevoegd.",
  "trip.summary": "Samenvatting",
  "trip.introLabel": "Inleiding",
  "trip.infoLabel": "Praktische info",
  "trip.save": "Opslaan",
  "trip.saving": "Bezig…",
  "trip.edit": "Bewerken",
  "trip.delete": "Verwijderen",
  "trip.submit": "Indienen",
  "trip.cancel": "Annuleren",
  "trip.addPhotos": "+ Foto's toevoegen",
  "trip.uploading": "Uploaden…",
  "trip.selected": "bestand(en) geselecteerd",
  "trip.exifHint": "Automatisch ingevuld uit foto-metadata:",
  "trip.category": "Categorie",
  "trip.categoryNone": "Geen categorie",
  "trip.viewOnMap": "Toon op kaart",
  "trip.viewMoment": "Bekijk moment",
  "trip.backToTop": "Terug naar boven",
  "trip.progress": "Voortgang reisverslag",
  "trip.uploadFailed": "Upload mislukt",
  "trip.actionFailed": "Actie mislukt",
  "trip.coverFailed": "Omslagfoto uploaden mislukt",
  "trip.dateTbd": "Datum volgt",
  "trip.mapLoading": "Kaart wordt geladen",
  "trip.mapHint": "Klik op een pin om naar het moment te gaan.",
  "trip.and": "en",
  "trip.date": "datum",
  "trip.place2": "locatie",

  "cat.start": "Vertrek",
  "cat.transport": "Transport",
  "cat.hotel": "Overnachting",
  "cat.food": "Eten",
  "cat.sightseeing": "Bezienswaardigheid",
  "cat.activity": "Activiteit",
  "cat.business": "Bedrijfsbezoek",
  "cat.end": "Einde reis",

  "lightbox.close": "Sluiten",
  "lightbox.prev": "Vorige",
  "lightbox.next": "Volgende",

  "admin.overview": "Overzicht",
  "admin.trips": "Reizen",
  "admin.review": "Beoordelen",
  "admin.people": "Personen",
  "admin.locations": "Locaties",
  "admin.users": "Gebruikers",
  "admin.invites": "Uitnodigingen",
  "admin.audit": "Auditlog",
  "admin.site": "Site",
  "admin.hub": "Hubbeheer",
  "admin.publicSite": "Publieke site",
  "admin.logout": "Uitloggen",

  "site.title": "Site-instellingen",
  "site.language": "Taal",
  "site.languageHint": "Geldt voor de hele site, voor iedere bezoeker.",
  "site.homepage": "Homepage",
  "site.headline": "Kop",
  "site.headlineHint": "Laat leeg voor de standaardtekst.",
  "site.subheadline": "Ondertitel",
  "site.featuredTrip": "Uitgelichte reis",
  "site.featuredNone": "Geen uitgelichte reis",
  "site.featuredHint": "Deze reis krijgt de grote kaart bovenaan de homepage.",
  "site.save": "Opslaan",
  "site.saved": "Opgeslagen",
  "site.onlyOwners": "Alleen hubbeheerders kunnen de site-instellingen wijzigen.",
  "site.saving": "Bezig…",
  "site.defaultLanguage": "Standaardtaal",
  "site.defaultLanguageHint": "Bezoekers kunnen zelf wisselen in de header; dit is de taal waarmee ze starten.",

  "people.eyebrow": "Mensen",
  "people.title": "Personen",
  "people.subtitle": "Reizigers en medewerkers die aan reizen hebben bijgedragen.",
  "people.empty.title": "Nog geen personen",
  "people.empty.body": "Publieke profielen verschijnen hier.",
  "people.trip": "reis",
  "people.trips": "reizen",
  "people.history": "Reisgeschiedenis",
  "people.noTrips": "Nog geen publieke reizen.",

  "travelers.title": "Reizigers",
  "travelers.subtitle": "Wie ging mee op deze reis.",
  "travelers.add": "Reiziger toevoegen",
  "travelers.quickAdd": "Snel toevoegen",
  "travelers.quickAddPlaceholder": "Naam van nieuwe reiziger",
  "travelers.existing": "Bestaande persoon",
  "travelers.none": "Nog geen reizigers.",
  "travelers.remove": "Verwijderen",
  "travelers.added": "Reiziger toegevoegd",
  "travelers.removed": "Reiziger verwijderd",
  "travelers.onEvent": "Aanwezig",
  "travelers.addToEvent": "Reiziger toevoegen",
  "travelers.onlyFromList": "Alleen reizigers uit de reizigerslijst van deze reis.",
  "travelers.noCandidates": "Alle reizigers zijn al gekoppeld.",

  "help.button": "Help",
  "help.title": "Snelgids",
  "help.close": "Sluiten",
  "help.intro": "Korte uitleg over hoe deze site werkt.",
  "help.section.trip": "Een reis bekijken",
  "help.section.trip.body":
    "Elke reis heeft één tijdlijn met momenten. Bovenaan zie je de route op de kaart; klik op een pin om naar het bijbehorende moment te springen. Klik op de locatietekst bij een moment om terug naar de kaart te gaan.",
  "help.section.categories": "Categorieën",
  "help.section.categories.body":
    "Elk moment heeft een categorie met een eigen kleur en icoon: vertrek, transport, overnachting, eten, bezienswaardigheid, activiteit, bedrijfsbezoek of einde reis.",
  "help.section.edit": "Zelf bewerken",
  "help.section.edit.body":
    "Ben je publisher van een reis? Dan kun je op de reispagina momenten toevoegen, foto's uploaden en alles aanpassen. De knop 'Reisinfo bewerken' wijzigt de inleiding en praktische info.",
  "help.section.travelers": "Reizigers",
  "help.section.travelers.body":
    "Bij een reis hoort een reizigerslijst. Je kunt iemand toevoegen die al in het systeem zit, of direct een nieuwe naam intypen. Reizigers kun je daarna aan een moment koppelen.",
  "help.section.language": "Taal",
  "help.section.language.body":
    "Met de taalknop in de header wissel je tussen Nederlands en Engels. Je keuze wordt in je browser onthouden.",
  "help.section.theme": "Licht en donker",
  "help.section.theme.body":
    "De knop naast de taalknop wisselt tussen een licht en een donker thema.",
  "help.section.admin": "Beheer",
  "help.section.admin.body":
    "Ingelogde beheerders vinden achter 'Beheer' de reizen, beoordelingen, personen, gebruikers en site-instellingen.",

  "login.title": "Inloggen",
  "login.subtitle": "Toegang tot de beheeromgeving.",
  "login.email": "E-mailadres",
  "login.password": "Wachtwoord",
  "login.working": "Bezig…",
  "login.error": "E-mailadres of wachtwoord is onjuist.",
  "login.note": "Accounts worden aangemaakt via een uitnodiging. Neem contact op met de hubbeheerder.",
} as const;

const en: Record<keyof typeof nl, string> = {
  "nav.travels": "Trips",
  "nav.people": "People",
  "nav.admin": "Admin",
  "nav.login": "Sign in",
  "nav.account": "My account",

  "footer.tagline": "A self-hosted platform for managing, documenting and sharing trips.",
  "footer.madeBy": "Made by",
  "footer.onGithub": "on GitHub.",
  "footer.github": "GitHub",

  "home.eyebrow": "Travel archive · self-hosted",
  "home.title": "Trips you don't want to forget.",
  "home.subtitle":
    "Travel Hub brings itineraries, photos, stories and locations together in one archive. Every trip is its own entity with its own members, managers and publishing rules.",
  "home.cta.travels": "Browse trips",
  "home.cta.people": "Discover people",
  "home.featured": "Featured",
  "home.openTrip": "Open trip",
  "home.recent": "Recent trips",
  "home.allTrips": "All trips",
  "home.empty.title": "No public trips yet",
  "home.empty.body": "As soon as a trip is published, it shows up here.",
  "home.cta.title": "Document your own trip.",
  "home.cta.body":
    "Publishers add moments and photos to a single timeline. Managers review and publish.",
  "home.cta.button": "Go to admin",
  "home.media": "media",
  "home.entries": "stories",
  "home.by": "By",

  "travels.eyebrow": "Overview",
  "travels.title": "Trips",
  "travels.subtitle":
    "Every publicly available trip. Each trip has its own timeline with moments and photos.",
  "travels.empty.title": "No trips yet",
  "travels.empty.body": "There are currently no published trips.",
  "travels.dateTbd": "Date to be announced",

  "trip.route": "Route",
  "trip.places": "places",
  "trip.place": "place",
  "trip.underway": "On the road",
  "trip.moments": "moments",
  "trip.moment": "moment",
  "trip.intro": "Introduction",
  "trip.info": "Info",
  "trip.editTripInfo": "Edit trip info",
  "trip.close": "Close",
  "trip.cover.replace": "Replace cover photo",
  "trip.cover.add": "Add cover photo",
  "trip.cover.remove": "Remove cover",
  "trip.by": "Trip by",
  "trip.newMoment": "New moment",
  "trip.title": "Title",
  "trip.datetime": "Date and time",
  "trip.location": "Location",
  "trip.locationPlaceholder": "e.g. Shenzhen",
  "trip.text": "Text",
  "trip.media": "Photos or videos",
  "trip.addMoment": "Add moment",
  "trip.noMoments.title": "No moments yet",
  "trip.noMoments.body": "Add the first moment to start the timeline.",
  "trip.noMoments.bodyRead": "The timeline appears here as soon as moments are added.",
  "trip.summary": "Summary",
  "trip.introLabel": "Introduction",
  "trip.infoLabel": "Practical info",
  "trip.save": "Save",
  "trip.saving": "Working…",
  "trip.edit": "Edit",
  "trip.delete": "Delete",
  "trip.submit": "Submit",
  "trip.cancel": "Cancel",
  "trip.addPhotos": "+ Add photos",
  "trip.uploading": "Uploading…",
  "trip.selected": "file(s) selected",
  "trip.exifHint": "Filled in automatically from photo metadata:",
  "trip.category": "Category",
  "trip.categoryNone": "No category",
  "trip.viewOnMap": "Show on map",
  "trip.viewMoment": "View moment",
  "trip.backToTop": "Back to top",
  "trip.progress": "Trip log progress",
  "trip.uploadFailed": "Upload failed",
  "trip.actionFailed": "Action failed",
  "trip.coverFailed": "Cover photo upload failed",
  "trip.dateTbd": "Date to be announced",
  "trip.mapLoading": "Loading map",
  "trip.mapHint": "Click a pin to jump to the moment.",
  "trip.and": "and",
  "trip.date": "date",
  "trip.place2": "location",

  "cat.start": "Departure",
  "cat.transport": "Transport",
  "cat.hotel": "Overnight stay",
  "cat.food": "Food",
  "cat.sightseeing": "Sightseeing",
  "cat.activity": "Activity",
  "cat.business": "Company visit",
  "cat.end": "End of trip",

  "lightbox.close": "Close",
  "lightbox.prev": "Previous",
  "lightbox.next": "Next",

  "admin.overview": "Overview",
  "admin.trips": "Trips",
  "admin.review": "Review",
  "admin.people": "People",
  "admin.locations": "Locations",
  "admin.users": "Users",
  "admin.invites": "Invitations",
  "admin.audit": "Audit log",
  "admin.site": "Site",
  "admin.hub": "Hub management",
  "admin.publicSite": "Public site",
  "admin.logout": "Sign out",

  "site.title": "Site settings",
  "site.language": "Language",
  "site.languageHint": "Applies to the whole site, for every visitor.",
  "site.homepage": "Homepage",
  "site.headline": "Headline",
  "site.headlineHint": "Leave empty to use the default text.",
  "site.subheadline": "Subheadline",
  "site.featuredTrip": "Featured trip",
  "site.featuredNone": "No featured trip",
  "site.featuredHint": "This trip gets the large card at the top of the homepage.",
  "site.save": "Save",
  "site.saved": "Saved",
  "site.onlyOwners": "Only hub administrators can change the site settings.",
  "site.saving": "Working…",
  "site.defaultLanguage": "Default language",
  "site.defaultLanguageHint": "Visitors can switch in the header themselves; this is the language they start in.",

  "people.eyebrow": "People",
  "people.title": "People",
  "people.subtitle": "Travelers and contributors who took part in trips.",
  "people.empty.title": "No people yet",
  "people.empty.body": "Public profiles show up here.",
  "people.trip": "trip",
  "people.trips": "trips",
  "people.history": "Trip history",
  "people.noTrips": "No public trips yet.",

  "travelers.title": "Travelers",
  "travelers.subtitle": "Who came along on this trip.",
  "travelers.add": "Add traveler",
  "travelers.quickAdd": "Quick add",
  "travelers.quickAddPlaceholder": "Name of new traveler",
  "travelers.existing": "Existing person",
  "travelers.none": "No travelers yet.",
  "travelers.remove": "Remove",
  "travelers.added": "Traveler added",
  "travelers.removed": "Traveler removed",
  "travelers.onEvent": "Present",
  "travelers.addToEvent": "Add traveler",
  "travelers.onlyFromList": "Only travelers from this trip's traveler list.",
  "travelers.noCandidates": "All travelers are already linked.",

  "help.button": "Help",
  "help.title": "Quick guide",
  "help.close": "Close",
  "help.intro": "A short explanation of how this site works.",
  "help.section.trip": "Viewing a trip",
  "help.section.trip.body":
    "Every trip has one timeline of moments. At the top you see the route on the map; click a pin to jump to its moment. Click the location text on a moment to go back to the map.",
  "help.section.categories": "Categories",
  "help.section.categories.body":
    "Every moment has a category with its own colour and icon: departure, transport, overnight stay, food, sightseeing, activity, company visit or end of trip.",
  "help.section.edit": "Editing yourself",
  "help.section.edit.body":
    "Are you a publisher of a trip? Then you can add moments, upload photos and change everything on the trip page. The 'Edit trip info' button changes the introduction and practical info.",
  "help.section.travelers": "Travelers",
  "help.section.travelers.body":
    "Every trip has a traveler list. You can add someone who is already in the system, or type a new name directly. Travelers can then be linked to a moment.",
  "help.section.language": "Language",
  "help.section.language.body":
    "Use the language button in the header to switch between Dutch and English. Your choice is remembered in your browser.",
  "help.section.theme": "Light and dark",
  "help.section.theme.body": "The button next to the language button switches between a light and a dark theme.",
  "help.section.admin": "Admin",
  "help.section.admin.body":
    "Signed-in administrators find trips, reviews, people, users and site settings behind 'Admin'.",

  "login.title": "Sign in",
  "login.subtitle": "Access to the admin area.",
  "login.email": "Email address",
  "login.password": "Password",
  "login.working": "Working…",
  "login.error": "Email address or password is incorrect.",
  "login.note": "Accounts are created through an invitation. Contact the hub administrator.",
};

export type DictKey = keyof typeof nl;

const dictionaries: Record<Locale, Record<DictKey, string>> = { nl, en };

export function isLocale(value: unknown): value is Locale {
  return value === "nl" || value === "en";
}

export function translate(locale: Locale, key: DictKey, vars?: Record<string, string | number>): string {
  let out = dictionaries[locale][key] ?? dictionaries.nl[key] ?? key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      out = out.replaceAll(`{${name}}`, String(value));
    }
  }
  return out;
}

export function formatDate(value: string | Date | null, locale: Locale): string {
  if (!value) return "";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(locale === "nl" ? "nl-BE" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatTime(value: string | Date | null, locale: Locale): string {
  if (!value) return "";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString(locale === "nl" ? "nl-BE" : "en-GB", { hour: "2-digit", minute: "2-digit" });
}

export function formatMonthYear(value: string | Date | null, locale: Locale): string {
  if (!value) return "";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(locale === "nl" ? "nl-BE" : "en-GB", { year: "numeric", month: "long" });
}
