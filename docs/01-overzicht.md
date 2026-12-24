# Travel Hub — Overzicht

Travel Hub is een zelfgehost platform om meerdere reizen te beheren, documenteren en publiek te delen — een eigen versie van Polarsteps.

## Kernprincipes

- Eén centrale hub met meerdere reizen (o.a. de China-reis en een demo-reis).
- Eén globaal account per gebruiker.
- Personenprofielen bestaan onafhankelijk van accounts.
- Rollen en rechten worden per reis toegekend; de hubowner voegt per reis mensen toe die mogen bewerken.
- Iedere reis heeft eigen privacy- en publicatie-instellingen.
- Publieke bezoekers bekijken gepubliceerde inhoud zonder account.
- Bijdragen worden standaard eerst ter goedkeuring ingediend.
- Media staan als bestanden op persistente opslag; PostgreSQL bevat metadata.

## Reisbeleving

- Elke reis heeft een eigen pagina met **inleiding**, **praktische info** en één doorlopende **tijdlijn** met momenten (gebeurtenissen/activiteiten).
- Geen aparte tabbladen voor foto's, verslag of locaties: alles staat in de tijdlijn.
- Momenten bevatten titel, tekst, datum, locatie en foto's/video's.
- Foto's openen in een fullscreen lightbox en zijn groot te bekijken.
- Elke reis heeft een **hoofdafbeelding/cover** die op de hub, in het reizenoverzicht en als hero-banner op de reispagina verschijnt.
- Publishers bewerken de reis direct op de reispagina zelf.
- Licht en donker thema, met een eigen kleurenpalet per thema.

## Begrippen

| Begrip | Betekenis |
|---|---|
| Hub Owner | Volledig platformbeheer |
| Hub Admin | Globaal gebruikers- en platformbeheer |
| Trip Owner | Volledig beheer van de eigen reis |
| Trip Admin | Beheer van een toegewezen reis |
| Publisher | Inhoud uploaden, bewerken en indienen |
| Participant | Deelname aan een reis |
| Visitor | Publieke inhoud bekijken |
| Moment | Tijdlijngebeurtenis binnen een reis (met optionele media) |
