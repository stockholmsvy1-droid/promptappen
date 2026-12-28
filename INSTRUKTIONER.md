# Instruktioner – Promptappen

En enkel guide för dig som använder och underhåller appen. Ingen programmering behövs
för det vanliga. Kommandona kör du i Terminalen (appen Terminal på din Mac).

---

## 1. Var ligger appen?

- **Live på webben:** https://stockholmsvy1-droid.github.io/promptappen/
- **På din dator:** `/Users/martinandersson/promptappen/`
- **På GitHub:** https://github.com/stockholmsvy1-droid/promptappen

---

## 2. Så använder du appen

Öppna live-länken ovan i en webbläsare. Du möts av tre ingångar:

1. **Skapa** – välj en mall, fyll i fälten, få en färdig prompt. Välj *Snabbt* läge
   eller *Fördjupning* (lägger till krav, underlag och "fråga mig först").
2. **Mallar** – bläddra och sök bland kursens mallar. Varje kort förklarar vad mallen
   är till för och vad du bör granska.
3. **Förbättra** – klistra in en prompt du redan har och få en granskningsprompt att köra.

Knapparna **↗ ChatGPT / Claude / Gemini** kopierar prompten och öppnar tjänsten i en ny
flik – du klistrar in själv. Appen skickar aldrig något automatiskt.

**Spara dina promptar:** klicka *Spara i bibliotek*. De hamnar under **Bibliotek**, där du
kan söka, öppna, redigera och återanvända dem.

---

## 3. Säkerhetskopiera (viktigt!)

Allt du sparar ligger **bara i din webbläsare**. Rensar du webbläsardata försvinner det.
Ta därför en kopia då och då:

1. Gå till **Bibliotek**.
2. Klicka **⬇ Säkerhetskopia** – en JSON-fil laddas ner.
3. Spara filen på ett tryggt ställe (t.ex. iCloud).

Återställa: **Bibliotek → ⬆ Återställ** och välj JSON-filen.

---

## 4. Ändra något i appen och publicera

Säg till Claude vad du vill ändra, eller redigera filerna själv. **Före varje publicering:** lägg till en ny rad överst i versionslistan (`VERSIONER` överst i `js/app.js`) med nytt versionsnummer, datum och kort beskrivning av ändringarna – då uppdateras både sidfoten och sidan *Om* automatiskt.

När ändringen är klar publicerar du den så här:

```bash
cd /Users/martinandersson/promptappen && git add -A && git commit -m "Beskriv ändringen" && git push
```

GitHub Pages bygger då om automatiskt. Den nya versionen är live på webben efter ungefär
1–2 minuter (ladda om sidan).

> Tips: byt ut texten `Beskriv ändringen` mot en kort beskrivning, t.ex.
> `"Lade till en ny mall"`.

---

## 5. Lägga till en egen mall (utan att röra kod)

1. Öppna appen och gå till **Mallar → ➕ Egen mall** (eller ingången *Lägg till egen mall*).
2. Fyll i namn, kategori och struktur. Skriv fält du vill fylla i senare inom
   klammerparenteser, t.ex. `{uppgift}` eller `{målgrupp}`.
3. Klicka **Spara mall**. Den visas med etiketten **Egen** och blandas aldrig ihop med
   kursens originalmallar.

Vill du kombinera flera mallar till en ny? Klicka på **⬇ Ladda ner alla mallar** på sidan
**Mallar** och ge filen till en AI. Filen innehåller mallförteckningen, skrivreglerna och alla mallar.

Egna mallar sparas i din webbläsare – de följer med i säkerhetskopian (punkt 3).

---

## 6. Testa appen lokalt (frivilligt)

Vill du prova en ändring innan du publicerar, starta en lokal server:

```bash
cd /Users/martinandersson/promptappen && python3 -m http.server 4321
```

Öppna sedan `http://localhost:4321` i webbläsaren. Avsluta servern med `Ctrl + C`.

---

## 7. Om något strular

- **gh: command not found** → använd hela sökvägen: `/Users/martinandersson/bin/gh …`
- **Inloggning till GitHub har gått ut** → kör `/Users/martinandersson/bin/gh auth login`
  och följ anvisningarna (GitHub.com → HTTPS → inloggning via webbläsare, plus din
  2FA-kod från autentiseringsappen).
- **Live-sidan visar 404 precis efter en push** → vänta 1–2 minuter och ladda om; bygget
  är inte klart än.
- **Mina sparade promptar är borta** → återställ från en säkerhetskopia (punkt 3).

---

## 8. Mappens innehåll

```
promptappen/
├── index.html         – appens skal och navigering
├── css/styles.css     – utseende (ljust/mörkt, responsivt)
├── js/templates.js    – kunskapsgrunden (alla mallar)
├── js/app.js          – all logik
├── README.md          – teknisk översikt (för utvecklare)
└── INSTRUKTIONER.md   – den här guiden
```

Kunskapsgrunden i `js/templates.js` innehåller 25 mallkort som täcker kursens 27 mallar
och metoder (Mall-1–3, Mall-101–115, zero-/one-/few-shot, Chain-of-Thought och
BILDMALL-1–5). Nya mallar kan läggas till där, eller enklast direkt i appen (punkt 5).
