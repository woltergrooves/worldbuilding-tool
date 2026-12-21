# Worldbuilding-tool — ontwerp

2026-12-21 · Sam

*Werktitel. Status: ontwerp. Gemarkeerd met* **(Claude's keuze)** *= door Claude ingevuld, vrij om te wijzigen.*
Bron: https://claude.ai/artifact/7PjDdMWVFZHRQfbm39GmhG

## Waarom

Sam wil zich meer richten op lezen en lore ontdekken, en is gegrepen door lange boekenseries waarin lezers diep investeren in de lore. In plaats van nog een game wil hij een eigen plek om zelf werelden te bouwen en uitgebreide lore uit te werken, geïnspireerd op r/worldbuilding en verwante subreddits. Het moet twee dingen tegelijk zijn: een werkplaats om te **maken** én een bibliotheek om te **lezen en ontdekken**.

## Doelen

- Een wereld kunnen opbouwen tot de diepte van een grote boekenserie: volkeren, plekken, facties, religies, personages, gebeurtenissen, talen, artefacten.
- Alles met elkaar verbonden, doorklikbaar als een fan-wiki.
- Geschiedenis overzichtelijk over eeuwen heen (tijdlijn) en in de ruimte (kaart).
- AI die helpt verdiepen (vragen stellen), verrast (in-world teksten schrijven) en bewaakt (tegenstrijdigheden).
- Prettig te gebruiken én te lezen op iPhone en iPad.

## Niet-doelen

- Geen sociaal platform: geen andere gebruikers, geen delen of reacties (v1).
- Geen roman-schrijfprogramma met hoofdstukken en manuscripten.
- Geen game met score of winnen.

## Anti-doelen (dan is het mislukt, ook als het werkt)

- De AI neemt de wereld over: dingen worden canon zonder Sams akkoord.
- Het voelt als een database of formulierenapp in plaats van een archief om in te verdwalen.
- Lore raakt kwijt of is alleen op één apparaat beschikbaar.

## Kernregel: canon

Alles heeft een status: **canon**, **concept** of **apocrief**. Alleen Sam maakt iets canon. AI-voorstellen en AI-teksten komen altijd binnen als concept. De AI gebruikt alleen canon als bron voor nieuwe teksten en controles. Apocrief = bewust onbetrouwbaar in-world materiaal (geruchten, propaganda) dat wel gelezen kan worden maar niet als feit telt **(Claude's keuze)**.

## De onderdelen

**1. De Codex** — de encyclopedie van een wereld. Elke vermelding heeft een soort (volk, plek, factie, religie, personage, gebeurtenis, taal, artefact, concept), een titel, een rijke tekst, en links naar andere vermeldingen via [[dubbele haken]]. Elke pagina toont automatisch wat ernaar verwijst. Zoeken over de hele wereld.

**2. Tijdlijn** — gebeurtenissen met een datum in de eigen jaartelling van de wereld (eigen tijdperken, bv. "342 NV"). Filterbaar per factie of plek.

**3. Kaart** — Sam uploadt een kaartafbeelding (zelf getekend of gemaakt met een kaartmaker) en zet pinnen die naar Codex-vermeldingen linken **(Claude's keuze: uploaden in plaats van een ingebouwde kaartmaker; dat is een apart project)**.

**4. De Vragensteller** — de AI stelt verdiepende vragen in de stijl van r/worldbuilding, gericht op gaten in de canon ("wat eten ze in het noorden als de oogst mislukt?", "wie profiteert van deze religie?"). Sams antwoord wordt een conceptvermelding of een aanvulling.

**5. De Bibliotheek** — de AI schrijft op basis van de canon in-world teksten: kronieken, brieven, preken, volksverhalen, propagandapamfletten, reisverslagen, met een in-world auteur en datum. Sam leest, keurt af, of markeert als canon of apocrief. Feiten uit een goedgekeurde tekst kan hij met één tik als concept in de Codex zetten.

**6. De Bewaker** — controleert op verzoek een vermelding of concepttekst tegen de canon en meldt tegenstrijdigheden ("deze koning stierf 40 jaar vóór deze veldslag"), met verwijzing naar de bron.

## Randvoorwaarden

- Eén gebruiker: Sam. Inloggen nodig zodat niemand anders erbij kan.
- Meerdere werelden mogelijk, los van elkaar **(Claude's keuze)**.
- Werkt als webapp op iPhone en iPad (Safari), net als Sams games; zet je op het beginscherm.
- Gegevens staan online in een database, dus overal gelijk, met export naar Markdown/JSON als back-up.
- AI-kosten lopen via de API en zijn los van het Claude-abonnement. Goedkoop model voor Vragensteller en Bewaker, beter model voor Bibliotheek-teksten; per tekst een korte keuze "kort/lang" om kosten te beheersen **(Claude's keuze)**.
- Interface in het Engels, lore-taal per wereld instelbaar (Nederlands of Engels) **(Claude's keuze)**.

## Aanpakken

| Aanpak | Wat het is | Afweging |
| --- | --- | --- |
| **A. Webapp op Vercel met database (gekozen)** | Next.js, database (Neon Postgres via Vercel), AI via Vercel AI Gateway + AI SDK, GitHub-repo onder woltergrooves | Zelfde route als Sams andere projecten; sync tussen apparaten; AI veilig aan serverkant. Iets meer opzetwerk. |
| B. Alles lokaal in de browser | Opslag op het apparaat zelf | Simpel en gratis, maar iPhone en iPad lopen niet gelijk en Safari kan data wissen: botst met het anti-doel "lore raakt kwijt". |
| C. Bestaande tool + AI | Bv. Obsidian of World Anvil gebruiken | Geen bouwwerk, maar geen eigen Bibliotheek/Vragensteller zoals bedacht, en Sam wil het zelf maken. |

Gekozen: A. Sam koos de mix van functies; de techniek is Claude's keuze en volgt zijn bestaande werkwijze.

## Uiterlijk

Voelt als een archief: rustige, leesbare typografie, perkament- of inktsfeer, donkere modus voor 's avonds lezen. De Bibliotheek leest als een boek, niet als een chat. Uitwerken met de frontend-design-skill **(Claude's keuze)**.

## Volgorde van bouwen (fasen)

1. Fundament: inloggen, werelden, Codex met links en zoeken, opslag, export.
2. Tijdlijn en kaart.
3. Bibliotheek (AI-teksten + canonstatus).
4. Vragensteller en Bewaker.
5. Afwerking: uiterlijk, iPad-indeling, eventueel een plek op het Wolter Studios-portaal.

Na fase 1 is het al bruikbaar om lore in te schrijven.

## Aan de bouwer overgelaten

Database-indeling, editor-component, kaartweergave, precieze AI-modellen en prompts, inlogmethode (zolang alleen Sam erin kan).
