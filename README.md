# Promptappen

Ett enkelt webbverktyg för att **skapa, utforska och förbättra promptar**, byggt på kursens
promptmallar (ETE417 Prompt Engineering). Appen är ren HTML/CSS/JavaScript utan byggsteg,
fungerar utan server och kan publiceras direkt via **GitHub Pages**.

## Vad appen gör

- **Skapa** – välj en mall, fyll i fälten och få en färdig prompt. Snabbt läge eller fördjupning
  (lägg till testbara krav, underlag och ”fråga mig först”).
- **Mallar** – bläddra och sök bland kursens mallkort. Varje kort visar vad mallen är till för,
  vad den bygger på, dess struktur och vad du bör granska.
- **Förbättra** – klistra in en prompt och få en granskningsprompt (Mall-106, metaprompt) att köra
  i valfritt AI-verktyg, plus en snabb lokal kvalitetskoll.
- **Bibliotek** – spara, sök, öppna, redigera, återanvänd och ta bort dina promptar.
  Kopiera eller exportera som text/Markdown. Säkerhetskopiera och återställ som JSON.
- **Egna mallar** – lägg till och ta bort egna mallar utan att programmera. De märks tydligt som
  *Egna* och blandas aldrig ihop med kursens originalmallar.

## Din information stannar hos dig

Appen har ingen server och skickar aldrig något automatiskt. Knapparna *↗ ChatGPT/Claude/Gemini*
kopierar prompten och öppnar tjänsten i en ny flik – du klistrar in och väljer själv vad som skickas.
Allt du sparar lagras i webbläsarens `localStorage`. **Ta regelbundna säkerhetskopior** (Bibliotek →
Säkerhetskopia), eftersom rensad webbläsardata annars tar bort dina promptar.

## Kunskapsgrund

Kunskapsgrunden ligger i [`js/templates.js`](js/templates.js) som en lista av objekt. Appen visar
**25 mallkort som täcker kursens 27 mallar och metoder** (zero-, one- och few-shot delar en struktur):

- Grundmallar: Mall-1, Mall-2, Mall-3
- Mall-101 till Mall-115
- Metoder: zero-/one-/few-shot, Chain-of-Thought
- Bildgenerering: BILDMALL-1 till BILDMALL-5

Varje objekt har fälten `id`, `namn`, `kategori`, `anvandsNar`, `byggerPa`, `ursprung`,
`beskrivning`, `struktur` och `tips`. Fält att fylla i skrivs inom klammerparenteser, t.ex. `{uppgift}`.

## Köra lokalt

Öppna `index.html` i en webbläsare, eller starta en lokal server:

```bash
python3 -m http.server 4321 --directory promptappen
```

Besök sedan `http://localhost:4321`.

## Publicera via GitHub Pages

1. Skapa ett repo på GitHub och lägg appens filer i roten (eller i en `docs/`-mapp).
2. Gå till **Settings → Pages** och välj branch (`main`) och mapp.
3. Appen blir tillgänglig på `https://<användarnamn>.github.io/<repo>/`.

## Struktur

```
promptappen/
├── index.html        – appens skal och navigering
├── css/styles.css    – gränssnitt (ljust/mörkt, responsivt)
├── js/templates.js   – kunskapsgrunden (mallarna)
├── js/app.js         – all logik (router och vyer)
└── README.md
```

## Vidareutveckling (ej i denna version)

Appen är medvetet enkel. Eftersom den saknar server kör den inte promptar åt dig och bedömer inte
AI-svar automatiskt. Möjliga nästa steg: live-testning mot AI-modeller, automatisk svarsbedömning,
versionshistorik för sparade promptar, och variabler/platshållare i sparade promptar.

---

Kursmaterialet (mallarnas innehåll) har tagits fram av Jalâl Maleki & AI, ETE417, reviderat 2026-10-19.
