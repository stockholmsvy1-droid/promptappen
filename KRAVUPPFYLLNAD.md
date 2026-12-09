# Kravuppfyllnad – Promptappen v0.1

Avstämning av appen mot kravlistan (K01–K55, "Test 1 – Kravlista från ChatGPT").
Intern anteckning för vidareutveckling – inte ett redovisningsdokument.

**Status:** ✅ Uppfyllt · 🟡 Delvis · ❌ Saknas

Sammanfattning: ~29 uppfyllda, ~19 delvis, ~7 saknas. Det som saknas kräver i stort sett
en server och riktiga AI-anrop, vilket medvetet lämnades utanför den enkla första versionen.

---

## 2. Användarkrav

| ID | Krav | Status | Kommentar |
|----|------|--------|-----------|
| K01 | Skapa promptar utan förkunskaper | ✅ | Guidad Skapa-vy med vardagsord och ifyllbara fält. |
| K02 | Promptar för olika situationer/ämnen | ✅ | 25 mallkort: text, analys, programmering, bild m.m. |
| K03 | Utveckla kunskap om promptdesign | ✅ | Varje mall förklaras med syfte, "bygger på" och "att tänka på". |
| K04 | Välja snabb eller fördjupad vägledning | ✅ | Lägena Snabbt / Fördjupning i Skapa. |
| K05 | Kontroll över promptens slutliga innehåll | ✅ | Förhandsvisning, redigerbar text, öppna/ändra i bibliotek. |
| K06 | Använda promptar i olika AI-tjänster | ✅ | Kopiera + öppna ChatGPT/Claude/Gemini. |
| K07 | Underhålla kunskapsgrund utan programmering | 🟡 | Lägga till/ta bort egna mallar i UI; redigera befintliga och ändra kursmallar kräver kod. |

## 3.1 Kunskapsgrund och promptmallar

| ID | Krav | Status | Kommentar |
|----|------|--------|-----------|
| K08 | Innehålla kursens samtliga mallar/metoder | ✅ | 25 kort täcker 27 mallar och metoder. |
| K09 | Presentera och förklara mallarna | ✅ | Malldetalj med struktur, syfte, användning. |
| K10 | Föreslå lämpliga mallar utifrån behov | 🟡 | Sök + kategori + "används när du vill…"; ingen aktiv rekommendationsmotor. |
| K11 | Malltroget arbete och kombinationer | ✅ | Skapa malltroget; Fördjupning kombinerar Mall-104/2/3/CoT. |
| K12 | Skilja kursoriginal från egna mallar | ✅ | Tydliga etiketter Kurs / Egen. |
| K13 | Tillägg/ändring/borttagning av mallar utan kod | 🟡 | Lägga till + ta bort egna funkar; ändra befintliga/kursmallar och exempeldatabas saknas. |
| K14 | Versionshantering och återställning av mallar | ❌ | Ingen mallversionering i appen (viss historik via git). |
| K15 | Importera/exportera mallar med dokumentation | 🟡 | Hela biblioteket + egna mallar via JSON; inte export av enskild mall. |

## 3.2 Skapa och förbättra promptar

| ID | Krav | Status | Kommentar |
|----|------|--------|-----------|
| K16 | Tre ingångar: skapa, utforska, förbättra | ✅ | Alla tre finns på startsidan. |
| K17 | Analysera behov, hitta oklarheter/motsägelser | 🟡 | Lokal kvalitetskoll + "fråga mig först" delegerar till AI; ingen egen analys. |
| K18 | Snabbläge med begränsad dialog | ✅ | Läget Snabbt. |
| K19 | Fördjupningsläge med anpassad dialog | 🟡 | Fler tillägg, men ingen verklig fram-och-tillbaka-dialog. |
| K20 | Generera, granska, redigera, förbättra | ✅ | Förhandsvisning, redigering, spara, Förbättra-vy. |
| K21 | Förklara vilka mallar som använts och varför | 🟡 | Mallval sparas och mallen förklaras; ingen automatisk motivering per prompt. |
| K22 | Anpassa promptar till olika AI-tjänster | 🟡 | Kopiera + öppna varje tjänst; ingen tjänstespecifik omskrivning. |
| K23 | Kopiera och exportera som text och Markdown | ✅ | Båda finns. |

## 3.3 Testning och kvalitetsbedömning

| ID | Krav | Status | Kommentar |
|----|------|--------|-----------|
| K24 | Kvalitetsgranska själva prompten | 🟡 | Lokal stödcheck + Mall-106-granskningsprompt; ingen helautomatisk bedömning. |
| K25 | Testa promptar direkt i AI-modeller | ❌ | Kräver backend/API. |
| K26 | Bedöma AI-svar mot syftet | ❌ | Kräver backend/API. |
| K27 | Ange egna bedömningskriterier | ❌ | Ingen dedikerad funktion (kan uttryckas i prompten via Mall-101). |
| K28 | Jämföra promptversioner och resultat | ❌ | Kräver körning/lagring av resultat. |
| K29 | Föreslå förbättringar utifrån brister | 🟡 | Förbättra-vyn genererar granskningsprompt; lokal check ger tips. |
| K30 | Dokumentera egna kvalitetsbedömningar | ❌ | Ingen dedikerad bedömningslagring. |
| K31 | Spara och följa upp tester | ❌ | Kräver testlagring. |

## 3.4 Personligt promptbibliotek

| ID | Krav | Status | Kommentar |
|----|------|--------|-----------|
| K32 | Spara, namnge, kategorisera | ✅ | Finns i biblioteket. |
| K33 | Sökning bland sparade promptar | ✅ | Fritextsök. |
| K34 | Återanvändning och vidareutveckling | ✅ | Öppna, redigera, "kopiera som ny". |
| K35 | Versionshantering av användarens promptar | 🟡 | "Kopiera som ny" ger manuella versioner; ingen versionshistorik. |
| K36 | Dokumentera mallar/mallversioner/AI-modeller | 🟡 | Sparar vilken mall som använts; inte mallversion eller AI-modell. |

## 4.1 Användbarhet och design

| ID | Krav | Status | Kommentar |
|----|------|--------|-----------|
| K37 | Modernt, enhetligt, avskalat gränssnitt | ✅ | Enhetlig design, ljust/mörkt. |
| K38 | Tydlig startsida och navigering | ✅ | Tre ingångar + meny. |
| K39 | Avancerade funktioner visas vid behov | ✅ | Fördjupning döljer det avancerade. |
| K40 | Växla mellan enkel och avancerad vy | ✅ | Snabbt / Fördjupning (gäller Skapa). |
| K41 | Pedagogiska hjälptexter och exempel | 🟡 | Hjälptexter och tips finns; få inbyggda exempel. |
| K42 | Anpassa vägledning efter nivå/uppgift/ambition | 🟡 | Lägena ger viss anpassning; ingen verklig adaptivitet. |
| K43 | Anpassa arbetsmiljön (Önskemål) | 🟡 | Ljust/mörkt följer systemet; ingen inställningspanel. |

## 4.2 Prestanda och tillförlitlighet

| ID | Krav | Status | Kommentar |
|----|------|--------|-----------|
| K44 | Stabil vid normal användning | ✅ | Testad i webbläsaren utan fel. |
| K45 | Snabba svarstider | ✅ | Statisk app, allt sker direkt. |
| K46 | Återkoppling vid tidskrävande uppgifter | ✅ | Ej tillämpligt (inga serveranrop); toast finns. |
| K47 | Begripliga felmeddelanden | 🟡 | Toast vid t.ex. misslyckad import/kopiering/full lagring. |
| K48 | Skydda arbete mot förlust vid avbrott | 🟡 | Sparade promptar ligger kvar; pågående utkast i Skapa sparas inte automatiskt. |
| K49 | Säkerhetskopiering och återställning | ✅ | Export/import av JSON. |
| K50 | Kontroll över vad som skickas till externa AI | ✅ | Appen skickar inget automatiskt; användaren klistrar in själv. |

## 4.3 Dokumentation, underhåll och förvaltning

| ID | Krav | Status | Kommentar |
|----|------|--------|-----------|
| K51 | Tydlig och aktuell användardokumentation | ✅ | Om-sidan + INSTRUKTIONER.md. |
| K52 | Dokumentera förändringar mellan versioner | 🟡 | Git-historik och commit-meddelanden; ingen ändringslogg i appen. |
| K53 | Enkel att underhålla och vidareutveckla | ✅ | Ren HTML/CSS/JS, data skild från logik. |
| K54 | Dokumentation stödjer andra utvecklare/AI | ✅ | README beskriver struktur och datamodell. |
| K55 | Kontrolleras genom återkommande tester | 🟡 | Manuell webbläsartestning gjord; ingen automatisk testsvit. |

---

## Vad som främst saknas och varför

De sju ❌ (K14, K25, K26, K27, K28, K30, K31) handlar nästan alla om att **köra och bedöma
promptar mot riktiga AI-modeller och spara resultaten**. Det förutsätter en server eller
API-nycklar, vilket lämnades utanför den enkla, publicerbara första versionen. Detta stämmer
med kravlistans egen slutnot: eftersom nästan allt sattes till *Måste* på högsta ambitionsnivå
bör en första fungerande version avgränsas.

Rimliga nästa steg: live-testning mot AI (K25–K26), jämförelse av versioner/resultat (K28),
sparade bedömningar och tester (K27, K30, K31) samt versionshistorik för mallar och promptar
(K14, K35).
