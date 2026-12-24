# Travel Hub — Concept- en architectuurontwerp

**Documentstatus:** Vastgelegd basisontwerp  
**Project:** Travel Hub  
**Eerste reis:** VIVES China Tech Trip 2027  
**Doel:** Een herbruikbaar, zelfgehost platform voor het beheren, documenteren en delen van meerdere reizen.

> Dit is het oorspronkelijke ontwerpdocument. De actuele implementatie staat in de
> overige hoofdstukken; waar dit document afwijkt (bijvoorbeeld de aparte
> gallery-/journalpagina's) geldt de implementatie: alles staat in één tijdlijn.

---

## 1. Visie en doel

De Travel Hub is een centrale applicatie waarin meerdere reizen beheerd en gedocumenteerd kunnen worden. De eerste toepassing is de VIVES China Tech Trip 2027, maar de architectuur mag niet specifiek rond China gebouwd worden.

Reizen, personen, gebruikersaccounts en locaties zijn centrale, herbruikbare gegevens. Iedere reis heeft eigen deelnemers, beheerders, inhoud, instellingen en publicatieregels.

### Kernprincipes

- Eén centrale Travel Hub voor alle reizen.
- Eén globale gebruikersaccount per gebruiker.
- Personenprofielen bestaan onafhankelijk van accounts.
- Rechten en rollen worden per reis toegekend.
- Iedere reis kan eigen privacy- en publicatie-instellingen hebben.
- Publieke bezoekers kunnen gepubliceerde inhoud zonder account bekijken.
- Bijdragen worden standaard eerst ter goedkeuring ingediend.
- De applicatie is mobielvriendelijk en geschikt voor gebruik tijdens reizen.
- De applicatie wordt zelf gehost via Docker en is lokaal op het netwerk bereikbaar.
- Externe toegang verloopt via de bestaande Cloudflare-infrastructuur.
- Technische en gebruikersdocumentatie wordt bijgehouden in KnowledgeHub (BookStack).

---

## 2. Vastgelegde architectuurkeuzes

| Onderwerp | Beslissing | Betekenis |
|---|---|---|
| Personenprofielen | **Mixed** | Publieke basisprofielen; privé- en gevoelige informatie blijft afgeschermd. |
| Accounts | **Global** | Eén account voor de volledige Travel Hub. |
| Eigenaarschap | **Both** | Centrale hubbeheerder beheert het platform; andere gebruikers kunnen eigen reizen beheren. |
| Publicatiebeleid | **Approval required** als standaard | Bijdragen worden pas publiek na goedkeuring. |
| Accountregistratie | **Invite-only** als standaard | Accounts worden via uitnodigingen aangemaakt. |
| Rechten | Globaal en per reis | Een gebruiker kan per reis een andere rol hebben. |
| Bestandsopslag | Persistente opslag buiten de database | Originele media worden als bestanden bewaard; PostgreSQL bevat metadata en verwijzingen. |
| Hosting | Docker Compose | Containers worden beheerd binnen de bestaande homelabomgeving. |
| Externe toegang | Cloudflare Tunnel | De gebruiker koppelt zelf een DNS-hostname aan de applicatie in Cloudflare. |

Instellingen zoals zichtbaarheid, registratie en goedkeuringsbeleid moeten waar relevant per reis configureerbaar zijn. De bovenstaande waarden zijn de standaardinstellingen, niet noodzakelijk harde globale beperkingen.

---

## 3. Publieke website

De publieke omgeving is toegankelijk zonder account, maar toont uitsluitend inhoud die gepubliceerd en publiek toegankelijk is.

### Pagina's

- **Home:** overzicht van de Travel Hub, uitgelichte en recente reizen.
- **Travels:** overzicht van publiek beschikbare reizen.
- **Travel detail:** informatie en navigatie voor één reis.
- **Timeline:** chronologisch overzicht van de reis per dag.
- **Gallery:** foto's en video's.
- **Map:** interactieve kaart met bezochte locaties en gekoppelde media.
- **Journal:** dagelijkse reisverslagen.
- **People:** publieke personenprofielen.
- **Person detail:** publiek profiel en toegestane reisgeschiedenis.

Voorbeeld-URL's:

- `/travels/china-2027`
- `/people/gebruikersnaam`

De exacte domeinnaam en hostname worden tijdens deployment afgestemd. De applicatie moet lokaal via het LAN-IP en de gekozen poort bereikbaar zijn.

---

## 4. Beheeromgeving

Een afzonderlijke, beveiligde beheeromgeving is beschikbaar voor ingelogde gebruikers.

### Centrale hubbeheerfuncties

- Reizen en reisbeheerders beheren.
- Globale gebruikersaccounts beheren.
- Personenprofielen beheren.
- Globale instellingen beheren.
- Overzicht van activiteiten en auditlogs.
- Ingrijpen in reizen wanneer nodig.

### Reisbeheerfuncties

- Reis aanmaken, bewerken, archiveren en beheren.
- Deelnemers en publishers uitnodigen.
- Rollen en rechten toewijzen.
- Reisprogramma en dagen beheren.
- Locaties beheren.
- Foto's en video's beheren.
- Reisverslagen beheren.
- Bijdragen goedkeuren of afwijzen.
- Privacy- en publicatie-instellingen beheren.

---

## 5. Personen en accounts

Een **persoon** en een **gebruikersaccount** zijn aparte entiteiten.

Een persoon kan deelnemen aan reizen en op foto's of in verslagen voorkomen zonder ooit in te loggen. Een account kan optioneel aan een personenprofiel gekoppeld worden.

### Personenprofiel

Mogelijke velden:

- Naam/weergavenaam.
- Profielfoto.
- Korte bio.
- Publieke profielinstelling.
- Reisgeschiedenis.
- Gepubliceerde bijdragen.
- Optionele koppeling naar een gebruikersaccount.

### Mixed zichtbaarheid

Publieke profielen mogen enkel expliciet toegestane basisinformatie tonen, bijvoorbeeld naam, profielfoto, bio en toegestane reisgeschiedenis.

E-mailadressen, authenticatiegegevens, interne notities en andere privégegevens zijn nooit publiek.

### Globale accounts

Een gebruiker heeft één account voor alle reizen. De rollen van die gebruiker kunnen per reis verschillen.

---

## 6. Rollen en autorisatie

Het platform ondersteunt globale rollen en rollen per reis.

| Rol | Rechten |
|---|---|
| Hub Owner | Volledig beheer over het volledige platform. |
| Hub Admin | Globaal gebruikers- en platformbeheer volgens toegewezen rechten. |
| Trip Owner | Volledig beheer over de eigen reis. |
| Trip Admin | Beheer van een toegewezen reis. |
| Publisher | Inhoud uploaden, bewerken en ter goedkeuring indienen. |
| Participant | Deelname aan een reis en eventuele beperkte interacties. |
| Visitor | Publieke gepubliceerde inhoud bekijken. |

De centrale Hub Owner kan reizen beheren, reisbeheerders toewijzen en indien nodig ingrijpen. Een Trip Owner krijgt niet automatisch rechten over andere reizen.

Autorisatie moet server-side worden afgedwongen. Alleen UI-knoppen verbergen is onvoldoende.

---

## 7. Reizen

Iedere reis is een zelfstandige entiteit binnen de Travel Hub.

Een reis bevat:

- Titel, slug en beschrijving.
- Coverfoto en eventueel eigen thema.
- Begin- en einddatum.
- Landen, steden en regio's.
- Deelnemers (personen).
- Reisbeheerders en publishers (accounts).
- Dagen en activiteiten.
- Locaties.
- Foto's en video's.
- Reisverslagen.
- Privacy-, registratie- en publicatie-instellingen.

### China 2027

VIVES China Tech Trip 2027 wordt de eerste ingerichte reis. De bestaande reisplanning kan worden omgezet naar dagen, activiteiten, steden, bedrijfsbezoeken en locaties. De structuur moet ook geschikt zijn voor reizen met een volledig andere planning.

---

## 8. Foto's en video's

### Foto's

Iedere foto kan onder meer bevatten:

- Bestandsnaam en opslagreferentie.
- Titel en beschrijving.
- Uploader.
- Fotograaf/credit.
- Opnamedatum en -tijd.
- GPS-coördinaten.
- Gekoppelde reis en reisdag.
- Gekoppelde locatie.
- Publicatiestatus.
- Revisiegegevens.

EXIF-metadata wordt uit ondersteunde afbeeldingen gelezen wanneer beschikbaar. Datum, tijd en GPS kunnen worden gebruikt om een voorstel te doen voor de juiste reisdag en locatie. Gebruikers kunnen metadata handmatig corrigeren.

### Video's

Ondersteun gangbare formaten zoals MP4 en MOV. Genereer waar mogelijk thumbnails en bied video's op een efficiënte manier aan.

### Opslag

- Originele foto's en video's blijven behouden.
- Thumbnails en geoptimaliseerde varianten worden apart gegenereerd.
- Bestanden worden niet als grote blobs in PostgreSQL opgeslagen.
- Bestandsopslag is persistent en onafhankelijk van de levensduur van containers.
- Bestanden die niet gepubliceerd zijn, mogen niet via publieke URL's toegankelijk zijn.

### Mobiele en bulk uploads

- Meerdere bestanden tegelijk uploaden vanaf smartphone en desktop.
- Duidelijke uploadvoortgang.
- Grote uploads kunnen hervatten na verbindingsverlies (resumable/chunked uploads).
- Uploadvalidatie op bestandstype, bestandsgrootte en inhoud.
- Bulkselectie en bulkbewerking van foto's.
- Geschikte ondersteuning voor JPEG, PNG, WebP en HEIC waar technisch haalbaar; conversie naar webvriendelijke formaten zonder de originelen te verliezen.
- Ondersteuning voor MP4 en MOV.

---

## 9. Reisverslagen

Een reisverslag kan bevatten:

- Titel.
- Tekst.
- Foto's en video's.
- Datum en tijd.
- Locatie.
- Auteur.
- Gekoppelde reisdag.

Verslagen kunnen in de juiste context aan een dag, locatie en reis worden gekoppeld.

---

## 10. Goedkeurings- en revisieworkflow

Standaard workflow:

1. Publisher maakt inhoud aan.
2. Inhoud wordt als draft opgeslagen.
3. Publisher dient de bijdrage in.
4. Trip Owner of Trip Admin beoordeelt de bijdrage.
5. De bijdrage wordt goedgekeurd of afgewezen met feedback.
6. Goedgekeurde inhoud wordt publiek zichtbaar indien de reis publiek is.

Statussen:

- `draft`
- `pending`
- `published`
- `rejected`

Bij een wijziging aan reeds gepubliceerde inhoud blijft de laatst goedgekeurde versie publiek zichtbaar totdat de nieuwe revisie is goedgekeurd. Revisies moeten aan de juiste auteur, bijdrage en reis gekoppeld zijn.

---

## 11. Tijdlijn, locaties en interactieve kaart

### Tijdlijn

- Chronologische weergave per reisdag.
- Foto's, video's en verslagen op de juiste datum.
- Navigatie tussen dagen.
- Filters op dag, locatie en mediatype.

### Locaties

Locaties worden als herbruikbare entiteiten beheerd. Een locatie kan in meerdere reizen voorkomen. De relatie tussen een reis en een locatie kan extra reisgebonden informatie bevatten.

### Kaart

Gebruik Leaflet met OpenStreetMap als basis voor de interactieve kaart.

Functionaliteiten:

- Locaties op een kaart tonen.
- Foto's koppelen aan GPS-coördinaten.
- Foto's per locatie groeperen.
- Locaties koppelen aan reisactiviteiten.
- Filteren per dag of categorie.
- Vanuit een kaartlocatie naar bijbehorende foto's en verslagen navigeren.

---

## 12. Extra functionaliteiten

Deze functionaliteiten maken deel uit van het ontwerp en de roadmap:

| Functionaliteit | Gewenste werking |
|---|---|
| Mobiele uploads | Eenvoudig meerdere foto's en video's vanaf smartphone uploaden. |
| Resumable uploads | Grote uploads hervatten na verbindingsverlies. |
| EXIF-verwerking | Datum, tijd en GPS automatisch uitlezen. |
| Automatische suggesties | Reisdag en locatie voorstellen op basis van metadata. |
| Handmatige correcties | Metadata en koppelingen kunnen aanpassen. |
| Beeldverwerking | Thumbnails en geoptimaliseerde beelden genereren. |
| Videoverwerking | Videothumbnails genereren en video's geschikt aanbieden. |
| Tijdzones | Tijdstippen intern in UTC bewaren en lokaal weergeven volgens reis/locatie. |
| Revisiebeheer | Eerdere versies van bijdragen bewaren. |
| Activiteitenlogboek | Belangrijke acties en wijzigingen registreren. |
| Bulkbeheer | Meerdere bestanden tegelijk selecteren en beheren. |
| Toestemmingsbeheer | Rekening houden met toestemming voor publicatie van herkenbare personen. |
| PDF-export | Later een reis als fotoboek of document exporteren. |
| AI-functies | Later foto's beschrijven, groeperen of metadata voorstellen. |
| Meertaligheid | Architectuur voorbereiden op meerdere talen. |
| Reacties en favorieten | Optionele interactie bij gepubliceerde inhoud. |
| Statistieken | Reizen, landen, steden en locaties samenvatten. |
| Reis-sjablonen | Nieuwe reizen starten op basis van een bestaande structuur. |
| Notificaties | Meldingen bij bijdragen, feedback en goedkeuringen. |
| Offline/PWA | Later geselecteerde inhoud offline beschikbaar maken. |

Niet alle uitbreidingen moeten in de eerste release volledig gerealiseerd worden. Het datamodel en de architectuur moeten latere toevoeging mogelijk maken zonder een volledige herbouw.

---

## 13. Technische architectuur

Voorgestelde basisstack:

| Onderdeel | Technologie |
|---|---|
| Frontend en applicatiebackend | Next.js + React |
| Programmeertaal | TypeScript |
| Styling | Tailwind CSS |
| Database | PostgreSQL |
| ORM en migraties | Prisma |
| Authenticatie | Auth.js of een aantoonbaar geschikte, onderhouden oplossing |
| Autorisatie | Eigen server-side RBAC per reis |
| Beeldverwerking | Sharp |
| EXIF/GPS | ExifTool of een geschikte bibliotheek |
| Kaarten | Leaflet + OpenStreetMap |
| Reverse proxy | Nginx, indien nodig binnen de bestaande netwerkarchitectuur |
| Containers | Docker Compose |
| Externe toegang | Bestaande Cloudflare Tunnel |

De implementerende agent mag technologiekeuzes verfijnen wanneer daar een concrete technische reden voor is. Afwijkingen moeten worden gedocumenteerd en mogen de vastgelegde functionele eisen niet stilzwijgend schrappen.

### Logische componenten

- Webapplicatie met publieke pagina's en beheeromgeving.
- API/server-side applicatielogica.
- PostgreSQL-database.
- Persistente mediaopslag.
- Achtergrondverwerking voor uploads, EXIF en thumbnails.
- Optionele queue/cache (bijvoorbeeld Redis) als de gekozen implementatie die nodig heeft.
- Reverse proxy wanneer die niet al centraal in de omgeving aanwezig is.
- Cloudflare Tunnel via de bestaande infrastructuur, indien mogelijk.

---

## 14. Beveiliging en privacy

- Invite-only accountregistratie als standaard.
- Server-side autorisatie voor iedere beschermde actie.
- Publieke API's geven uitsluitend gepubliceerde en publiek toegankelijke inhoud terug.
- Drafts, pending en rejected bijdragen blijven afgeschermd.
- Originele bestanden worden beschermd tegen ongeautoriseerde toegang.
- Uploads worden gevalideerd op type, grootte en inhoud.
- Login- en uploadpogingen worden begrensd.
- E-mailadressen, wachtwoordgegevens en interne notities zijn nooit publiek.
- Belangrijke acties worden gelogd.
- Secrets staan in environment variables en niet in de repository.
- Database en mediaopslag zijn niet rechtstreeks aan het internet blootgesteld.
- Backups en herstelprocedures worden voorzien.
- Publicatie van herkenbare personen houdt rekening met toestemming en privacy.

---

## 15. Hosting, netwerk en backups

De applicatie wordt gehost in de bestaande homelabomgeving via Docker Compose en beheerd via de bestaande beheerworkflow (bijvoorbeeld Portainer indien dat de huidige standaard is).

Vereisten:

- Lokaal bereikbaar via LAN-IP en een vaste gekozen poort.
- Luistert op de juiste netwerkinterface, niet uitsluitend op `127.0.0.1`.
- PostgreSQL en interne services blijven op een intern Docker-netwerk.
- Alleen de noodzakelijke webpoort wordt op het LAN gepubliceerd.
- De gebruiker maakt zelf een Cloudflare DNS-record/hostname aan en koppelt die aan de bestaande Cloudflare Tunnel.
- Documenteer exact welke lokale origin/poort Cloudflare moet bereiken.
- Stel geen nieuwe publieke DNS-records of tunnelconfiguratie in zonder expliciete toestemming.
- Database en media worden afzonderlijk geback-upt.
- Voorzie een tweede kopie op een andere machine/NAS.
- Documenteer en test herstel.

---

## 16. KnowledgeHub (BookStack)

KnowledgeHub/BookStack wordt de centrale documentatieplaats voor het project.

Maak een passende BookStack-structuur met minstens:

1. **Travel Hub — Overzicht**
   - Doel, scope, architectuurkeuzes en begrippen.
2. **Architectuur**
   - Componenten, datamodel, relaties, autorisatie en mediaflow.
3. **Installatie en deployment**
   - Docker Compose, volumes, netwerken, environment variables en updates.
4. **Netwerk en Cloudflare**
   - LAN-adres, poorten, reverse proxy/origin en DNS/Tunnel-koppeling.
5. **Beheerhandleiding**
   - Hubbeheer, reizen, personen, accounts, rollen en uitnodigingen.
6. **Gebruikershandleiding**
   - Uploads, verslagen, kaart, tijdlijn en goedkeuringen.
7. **Back-up en herstel**
   - Database, media, retentie en herstelstappen.
8. **Troubleshooting**
   - Veelvoorkomende fouten, logs en diagnose.
9. **Ontwikkeling**
   - Repositorystructuur, lokale development, migraties, tests en releaseproces.
10. **Beslissingen en changelog**
    - Technische beslissingen, afwijkingen en wijzigingen.

Documentatie moet overeenkomen met de werkelijk gedeployde configuratie. Gebruik geen fictieve IP-adressen, poorten, credentials of paden. Noteer onbekende waarden als nog in te vullen en vraag ze op wanneer ze nodig zijn.

---

## 17. Ontwikkelingsfasen

### Fase 1 — Fundament
- Projectstructuur en repository.
- Docker Compose en persistente volumes.
- PostgreSQL en Prisma.
- Authenticatie en globale accounts.
- Globale en reisgebonden autorisatie.
- Basislogging en configuratie.

### Fase 2 — Travel Hub
- Reizen aanmaken en beheren.
- Personenprofielen.
- Accounts koppelen aan personen.
- Deelnemers en reisbeheerders.
- Mixed profielzichtbaarheid.
- Uitnodigingen.

### Fase 3 — Reisinhoud
- Reisprogramma en dagen.
- Foto- en videouploads.
- Bulk uploads en hervatbare uploads.
- EXIF-verwerking en tijdzones.
- Media pipeline en opslag.
- Reisverslagen.

### Fase 4 — Publicatie
- Drafts en goedkeuringsworkflow.
- Revisiebeheer.
- Publieke reiswebsite.
- Publieke galerij en tijdlijn.
- Server-side privacy- en toegangscontrole.

### Fase 5 — Kaart en afwerking
- Locatiebeheer.
- Interactieve kaart.
- Smartphone-ervaring.
- Zoeken en filteren.
- Auditlogs, backups en hersteltest.
- Performance- en beveiligingstesten.

### Fase 6 — China 2027
- Chinareis configureren.
- Reisprogramma en locaties invoeren.
- Personen en deelnemers toevoegen.
- Uitnodigingen versturen.
- Testen met meerdere gebruikers.
- Productiepublicatie.

---

## 18. Acceptatiecriteria voor de eerste bruikbare release

De eerste release is pas bruikbaar wanneer:

1. De applicatie betrouwbaar draait in Docker.
2. De website vanaf een ander toestel op het lokale netwerk bereikbaar is.
3. Een globale gebruiker kan inloggen.
4. De Hub Owner een reis kan aanmaken.
5. Een Trip Owner een eigen reis kan beheren zonder andere reizen te beheren.
6. Personen zonder account aan reizen kunnen deelnemen.
7. Een gebruiker aan meerdere reizen gekoppeld kan zijn.
8. Rollen en rechten server-side gecontroleerd worden.
9. Foto's en video's persistent opgeslagen worden.
10. Een publisher een bijdrage kan indienen.
11. Een bevoegde reisbeheerder een bijdrage kan goedkeuren of afwijzen.
12. Niet-goedgekeurde inhoud niet publiek bereikbaar is.
13. Gepubliceerde inhoud publiek zichtbaar is wanneer de reis openbaar is.
14. Revisies van gepubliceerde inhoud de bestaande publieke versie niet voortijdig overschrijven.
15. De documentatie in BookStack overeenkomt met de echte installatie.
16. Database- en mediabackups bestaan en een herstelprocedure is getest.

---

## 19. Architecturale hoofdregel

**De Travel Hub is het platform. Een reis is een afzonderlijke entiteit binnen dat platform. Personen, accounts en locaties zijn herbruikbaar tussen reizen. Rollen, privacy en publicatie worden waar nodig per reis beheerd.**

Deze regel moet leidend blijven bij alle implementatiebeslissingen.
