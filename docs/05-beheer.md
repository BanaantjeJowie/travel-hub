# Beheerhandleiding

## Inloggen

Ga naar `/login` met het Hub Owner-account. Accounts worden alleen aangemaakt via uitnodigingen.

## Hubbeheer

- **Reizen** (`/admin/trips`): nieuwe reis aanmaken, archiveren, publiek zetten.
- **Beoordelen** (`/admin/review`): pending momenten, media, verslagen en revisies goedkeuren of afwijzen.
- **Personen** (`/admin/people`): personen aanmaken zonder account.
- **Locaties** (`/admin/locations`): herbruikbare locaties met coördinaten.
- **Gebruikers** (`/admin/users`): globale rollen wijzigen (alleen Hub Owner).
- **Uitnodigingen** (`/admin/invites`): invite-only registratie, link kopiëren.
- **Auditlog** (`/admin/audit`): beheeracties.
- **Site** (`/admin/site`): standaardtaal (Nederlands/Engels), homepage-kop en -ondertitel, en de uitgelichte reis (alleen Hub Owner). Bezoekers kunnen zelf in de header wisselen; deze instelling bepaalt waar ze mee starten.

## Reisbeheer

Open een reis via `/admin/trips/[id]`:

- **Reisgegevens**: titel, slug, samenvatting, beschrijving, inleiding, praktische info, datums, tijdzone, landen/steden, auteur, publiek, goedkeuring vereist.
- **Cover**: hoofdafbeelding uploaden of verwijderen.
- **Reizigers**: wie ging mee. Snel toevoegen (nieuwe naam, geen account nodig) of een bestaande persoon kiezen.
- **Leden**: gebruikers, bestaande personen of een nieuwe persoon zonder account toevoegen met rol (Trip Owner, Trip Admin, Publisher, Participant). Rollen zijn achteraf aanpasbaar.

De inhoud van de reis (momenten, foto's, tijdlijn) bewerk je als publisher direct op de publieke reispagina `/travels/[slug]`.

## Tijdlijn op de reispagina

- **Categorieën**: elk moment krijgt een categorie (vertrek, transport, overnachting, eten, bezienswaardigheid, activiteit, bedrijfsbezoek, einde reis) met eigen kleur en icoon.
- **Kaart**: pins zijn klikbaar en scrollen naar het bijbehorende moment; de locatetekst bij een moment scrollt terug naar de kaart. De ghosttrail heeft richtingspijlen.
- **Reizigers**: per moment koppel je wie erbij was; alleen reizigers uit de reizigerslijst van de reis zijn kiesbaar.
- **Voortgang**: een voortgangsbalk bovenaan toont hoe ver je in het reisverslag zit; rechtsonder staat een knop "terug naar boven".

## Rollen

| Rol | Rechten |
|---|---|
| Hub Owner | Volledig platformbeheer |
| Hub Admin | Globaal beheer |
| Trip Owner | Volledig beheer eigen reis |
| Trip Admin | Beheer toegewezen reis |
| Publisher | Inhoud uploaden, bewerken en indienen |
| Participant | Deelname |
