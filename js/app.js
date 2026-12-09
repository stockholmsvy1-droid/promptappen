/* Promptappen – SPA-logik (vanilla JS, inget bygg­steg, allt lokalt). */
(function () {
  "use strict";

  /* ---------------- Hjälpfunktioner ---------------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const main = $("#main");

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg; t.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove("show"), 2200);
  }
  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      toast("Kopierat ✓");
    } catch (e) {
      // Reservlösning
      const ta = document.createElement("textarea");
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); toast("Kopierat ✓"); }
      catch (_) { toast("Kunde inte kopiera – markera och kopiera manuellt."); }
      document.body.removeChild(ta);
    }
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function today() { return new Date().toISOString().slice(0, 10); }

  /* ---------------- Lagring (localStorage) ---------------- */
  const LS = {
    LIB: "promptappen_bibliotek",
    EGNA: "promptappen_egna_mallar",
  };
  function load(key, fallback) {
    try { const v = JSON.parse(localStorage.getItem(key)); return Array.isArray(v) ? v : fallback; }
    catch (e) { return fallback; }
  }
  function save(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return true; }
    catch (e) { toast("Kunde inte spara (lagringen kan vara full)."); return false; }
  }
  const getLibrary = () => load(LS.LIB, []);
  const setLibrary = (a) => save(LS.LIB, a);
  const getCustom = () => load(LS.EGNA, []);
  const setCustom = (a) => save(LS.EGNA, a);

  /* ---------------- Mallar ---------------- */
  const COURSE = Array.isArray(window.PROMPT_TEMPLATES) ? window.PROMPT_TEMPLATES : [];
  function allTemplates() { return COURSE.concat(getCustom()); }
  function getTemplate(id) { return allTemplates().find((t) => t.id === id) || null; }
  function categories() {
    const order = ["Grundmall", "Granskning & bearbetning", "Interaktion & lärande",
      "Planering & struktur", "Planering & beslut", "Metod", "Bildgenerering", "Egen mall"];
    const present = new Set(allTemplates().map((t) => t.ursprung === "Egen" ? "Egen mall" : t.kategori));
    return order.filter((c) => present.has(c));
  }

  /* Plockar ut unika {parametrar} ur en mallstruktur. */
  function placeholders(struktur) {
    const seen = [];
    const re = /\{[^{}]+\}/g; let m;
    while ((m = re.exec(struktur)) !== null) if (!seen.includes(m[0])) seen.push(m[0]);
    return seen;
  }
  /* Ersätter ifyllda parametrar; tomma lämnas kvar så man ser vad som återstår. */
  function fillStructure(struktur, values) {
    let out = struktur;
    Object.keys(values).forEach((ph) => {
      const v = (values[ph] || "").trim();
      if (v) out = out.split(ph).join(v);
    });
    return out;
  }

  /* ---------------- Router ---------------- */
  function parseHash() {
    const raw = (location.hash || "#/").replace(/^#/, "");
    const [path, qs] = raw.split("?");
    const parts = path.split("/").filter(Boolean); // t.ex. ["mall","mall-101"]
    const params = {};
    if (qs) qs.split("&").forEach((p) => { const [k, v] = p.split("="); params[decodeURIComponent(k)] = decodeURIComponent(v || ""); });
    return { parts, params };
  }
  function navTo(hash) { location.hash = hash; }

  function render() {
    const { parts, params } = parseHash();
    const view = parts[0] || "";
    window.scrollTo(0, 0);
    closeMenu();
    let navKey = view || "start";
    switch (view) {
      case "": viewStart(); break;
      case "mallar": viewMallar(params); navKey = "mallar"; break;
      case "mall": viewMallDetail(parts[1]); navKey = "mallar"; break;
      case "skapa": viewSkapa(params); navKey = "skapa"; break;
      case "forbattra": viewForbattra(); navKey = "forbattra"; break;
      case "bibliotek": viewBibliotek(params); navKey = "bibliotek"; break;
      case "oppna": viewOppna(parts[1]); navKey = "bibliotek"; break;
      case "egna": viewEgna(); navKey = "mallar"; break;
      case "om": viewOm(); navKey = "om"; break;
      default: viewStart();
    }
    document.querySelectorAll(".mainnav a").forEach((a) =>
      a.classList.toggle("active", a.getAttribute("data-nav") === navKey));
  }

  /* ---------------- Vy: Start ---------------- */
  function viewStart() {
    const lib = getLibrary();
    main.innerHTML = `
      <section class="hero">
        <h1>Skapa bättre promptar</h1>
        <p class="lead">Ett enkelt verktyg som hjälper dig att skapa, utforska och förbättra promptar –
        byggt på kursens promptmallar. Inga förkunskaper behövs, och allt du sparar stannar i din webbläsare.</p>
      </section>
      <div class="entry-grid">
        <a class="entry-card" href="#/skapa">
          <span class="ec-icon" aria-hidden="true">✏️</span>
          <h3>Skapa en prompt</h3>
          <p>Välj en mall, fyll i fälten och få en färdig prompt – i snabbt eller fördjupat läge.</p>
        </a>
        <a class="entry-card" href="#/mallar">
          <span class="ec-icon" aria-hidden="true">📚</span>
          <h3>Utforska mallar</h3>
          <p>Bläddra bland kursens mallkort, läs vad de är till för och när de passar.</p>
        </a>
        <a class="entry-card" href="#/forbattra">
          <span class="ec-icon" aria-hidden="true">🔧</span>
          <h3>Förbättra en prompt</h3>
          <p>Klistra in en prompt du redan har och få en granskning och konkreta förbättringsförslag.</p>
        </a>
      </div>
      <div class="quicklinks">
        <a class="btn btn-ghost" href="#/bibliotek">📁 Mitt bibliotek (${lib.length})</a>
        <a class="btn btn-ghost" href="#/egna">➕ Lägg till egen mall</a>
        <a class="btn btn-ghost" href="#/om">ℹ️ Om appen &amp; hjälp</a>
      </div>`;
  }

  /* ---------------- Vy: Utforska mallar ---------------- */
  function viewMallar(params) {
    const q = (params.q || "").toLowerCase();
    const cat = params.cat || "";
    const cats = categories();
    const chipHtml = ['<button class="chip ' + (!cat ? "active" : "") + '" data-cat="">Alla</button>']
      .concat(cats.map((c) => `<button class="chip ${cat === c ? "active" : ""}" data-cat="${esc(c)}">${esc(c)}</button>`))
      .join("");

    let list = allTemplates();
    if (cat) list = list.filter((t) => (t.ursprung === "Egen" ? "Egen mall" : t.kategori) === cat);
    if (q) list = list.filter((t) =>
      (t.namn + " " + t.anvandsNar + " " + (t.beskrivning || "") + " " + t.kategori).toLowerCase().includes(q));

    const cards = list.map((t) => `
      <a class="tcard" href="#/mall/${encodeURIComponent(t.id)}">
        <div class="tcard-top">
          <span class="badge ${t.ursprung === "Egen" ? "badge-egen" : "badge-kurs"}">${t.ursprung === "Egen" ? "Egen" : "Kurs"}</span>
          <span class="badge">${esc(t.kategori)}</span>
        </div>
        <h3>${esc(t.namn)}</h3>
        <p>Används när du vill ${esc(t.anvandsNar)}.</p>
      </a>`).join("");

    main.innerHTML = `
      <div class="page-head">
        <h1>Mallar &amp; metoder</h1>
        <p class="muted">${COURSE.filter((t) => t.ursprung !== "Egen").length} mallkort från kursen (de täcker 27 mallar och metoder – zero-, one- och few-shot delar en struktur). Egna mallar visas med etiketten <b>Egen</b>.</p>
      </div>
      <div class="toolbar">
        <input class="search" type="search" id="mall-search" placeholder="Sök mall eller behov…" value="${esc(params.q || "")}" />
        <a class="btn" href="#/egna">➕ Egen mall</a>
      </div>
      <div class="chips" id="cat-chips">${chipHtml}</div>
      ${list.length ? `<div class="card-grid">${cards}</div>`
        : `<div class="empty"><span class="big">🔍</span>Inga mallar matchar din sökning.</div>`}`;

    const search = $("#mall-search");
    search.addEventListener("input", () => {
      const v = search.value.trim();
      const base = "#/mallar";
      const p = [];
      if (v) p.push("q=" + encodeURIComponent(v));
      if (cat) p.push("cat=" + encodeURIComponent(cat));
      history.replaceState(null, "", base + (p.length ? "?" + p.join("&") : ""));
      // filtrera om direkt utan att tappa fokus
      viewMallarFilter(v.toLowerCase(), cat);
    });
    $("#cat-chips").addEventListener("click", (e) => {
      const b = e.target.closest(".chip"); if (!b) return;
      const c = b.getAttribute("data-cat");
      const p = []; if (q) p.push("q=" + encodeURIComponent(params.q));
      if (c) p.push("cat=" + encodeURIComponent(c));
      navTo("#/mallar" + (p.length ? "?" + p.join("&") : ""));
    });
    // behåll fokus-position
    search.focus();
    search.setSelectionRange(search.value.length, search.value.length);
  }
  function viewMallarFilter(q, cat) {
    let list = allTemplates();
    if (cat) list = list.filter((t) => (t.ursprung === "Egen" ? "Egen mall" : t.kategori) === cat);
    if (q) list = list.filter((t) =>
      (t.namn + " " + t.anvandsNar + " " + (t.beskrivning || "") + " " + t.kategori).toLowerCase().includes(q));
    const grid = main.querySelector(".card-grid");
    const html = list.map((t) => `
      <a class="tcard" href="#/mall/${encodeURIComponent(t.id)}">
        <div class="tcard-top">
          <span class="badge ${t.ursprung === "Egen" ? "badge-egen" : "badge-kurs"}">${t.ursprung === "Egen" ? "Egen" : "Kurs"}</span>
          <span class="badge">${esc(t.kategori)}</span>
        </div>
        <h3>${esc(t.namn)}</h3>
        <p>Används när du vill ${esc(t.anvandsNar)}.</p>
      </a>`).join("");
    if (grid) grid.innerHTML = html || "";
    let empty = main.querySelector(".empty");
    if (!list.length && !empty && grid) {
      grid.outerHTML = `<div class="empty"><span class="big">🔍</span>Inga mallar matchar din sökning.</div>`;
    } else if (list.length && empty) {
      empty.outerHTML = `<div class="card-grid">${html}</div>`;
    }
  }

  /* ---------------- Vy: Malldetalj ---------------- */
  function viewMallDetail(id) {
    const t = getTemplate(id);
    if (!t) { main.innerHTML = notFound("Mallen hittades inte."); return; }
    const custom = t.ursprung === "Egen";
    main.innerHTML = `
      <a class="back-link" href="#/mallar">← Alla mallar</a>
      <div class="panel">
        <div class="tcard-top" style="margin-bottom:10px">
          <span class="badge ${custom ? "badge-egen" : "badge-kurs"}">${custom ? "Egen mall" : "Kursens originalmall"}</span>
          <span class="badge">${esc(t.kategori)}</span>
        </div>
        <h1>${esc(t.namn)}</h1>
        <div class="meta-row">
          <span><b>Används när du vill:</b> ${esc(t.anvandsNar)}</span>
          <span><b>Bygger på:</b> ${esc(t.byggerPa || "—")}</span>
        </div>
        ${t.beskrivning ? `<p class="muted">${esc(t.beskrivning)}</p>` : ""}
        <h3 style="margin-top:18px">Mallens struktur</h3>
        <pre class="struktur">${esc(t.struktur)}</pre>
        ${t.tips ? `<div class="callout tip"><b>Att tänka på:</b> ${esc(t.tips)}</div>` : ""}
        <div class="btn-row">
          <a class="btn btn-primary" href="#/skapa?mall=${encodeURIComponent(t.id)}">✏️ Använd i Skapa</a>
          <button class="btn" data-copy>⧉ Kopiera struktur</button>
          ${custom ? `<a class="btn btn-ghost" href="#/egna">Redigera egna mallar</a>` : ""}
        </div>
      </div>`;
    $("[data-copy]").addEventListener("click", () => copyText(t.struktur));
  }

  /* ---------------- Vy: Skapa prompt ---------------- */
  function viewSkapa(params) {
    const selId = params.mall || "";
    const opts = allTemplates().map((t) =>
      `<option value="${esc(t.id)}" ${t.id === selId ? "selected" : ""}>${esc(t.namn)}${t.ursprung === "Egen" ? " (egen)" : ""}</option>`).join("");

    main.innerHTML = `
      <div class="page-head">
        <h1>Skapa en prompt</h1>
        <p class="muted">Välj en mall och fyll i fälten. Prompten byggs ihop åt dig och du har hela tiden kontroll över texten.</p>
      </div>
      <div class="field">
        <label for="skapa-mall">1. Välj mall</label>
        <select id="skapa-mall"><option value="">— välj en mall —</option>${opts}</select>
      </div>
      <div class="field">
        <label>2. Arbetsläge</label>
        <p class="hint">Snabbt läge: bara mallens fält. Fördjupning: lägg till krav, underlag och frågor-först.</p>
        <div class="segment" id="mode-seg" role="tablist">
          <button class="active" data-mode="snabb">Snabbt</button>
          <button data-mode="fordjup">Fördjupning</button>
        </div>
      </div>
      <div id="skapa-body"></div>`;

    const sel = $("#skapa-mall");
    let mode = "snabb";
    sel.addEventListener("change", () => {
      const p = sel.value ? "?mall=" + encodeURIComponent(sel.value) : "";
      history.replaceState(null, "", "#/skapa" + p);
      renderBody();
    });
    $("#mode-seg").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-mode]"); if (!b) return;
      mode = b.getAttribute("data-mode");
      $("#mode-seg").querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
      renderBody();
    });

    function renderBody() {
      const t = getTemplate(sel.value);
      const body = $("#skapa-body");
      if (!t) { body.innerHTML = `<div class="empty"><span class="big">✏️</span>Välj en mall ovan för att börja.</div>`; return; }
      const phs = placeholders(t.struktur);
      const fields = phs.map((ph, i) => {
        const inner = ph.slice(1, -1);
        const big = inner.length > 28 || /underlag|text|källtext|prompt|lista|krav/i.test(inner);
        return `<div class="field">
          <label for="ph-${i}">${esc(inner)}</label>
          ${big
            ? `<textarea id="ph-${i}" data-ph="${esc(ph)}" placeholder="${esc(inner)}"></textarea>`
            : `<input type="text" id="ph-${i}" data-ph="${esc(ph)}" placeholder="${esc(inner)}" />`}
        </div>`;
      }).join("");

      const fordjup = mode === "fordjup" ? `
        <div class="panel" style="background:var(--surface-2)">
          <h3>Fördjupning – lägg till (valfritt)</h3>
          <p class="hint">Dessa tillägg kombinerar flera av kursens mallar. Kryssa i det du vill ha med.</p>
          <div class="field"><label><input type="checkbox" id="add-fraga" style="width:auto;margin-right:7px"> Be AI:n ställa frågor först om något är oklart (Mall-104)</label></div>
          <div class="field"><label for="add-krav">Krav som ska gå att kontrollera (Mall-2)</label>
            <textarea id="add-krav" placeholder="T.ex. Högst 120 ord. Innehåller datum och plats."></textarea></div>
          <div class="field"><label for="add-underlag">Svara bara utifrån detta underlag (Mall-3)</label>
            <textarea id="add-underlag" placeholder="Klistra in underlaget som svaret ska bygga på."></textarea></div>
          <div class="field"><label><input type="checkbox" id="add-cot" style="width:auto;margin-right:7px"> Be om en kort, kontrollerbar motivering (CoT)</label></div>
        </div>` : "";

      body.innerHTML = `
        <div class="two-col">
          <div>
            <div class="panel">
              <h3>3. Fyll i mallens fält</h3>
              ${fields || '<p class="muted">Den här mallen har inga fält att fylla i – den används som den är.</p>'}
            </div>
            ${fordjup}
          </div>
          <div class="preview-wrap">
            <div class="panel">
              <h3>Din prompt</h3>
              <pre class="struktur" id="preview"></pre>
              <div class="btn-row">
                <button class="btn btn-primary" id="s-copy">⧉ Kopiera</button>
                <button class="btn" id="s-copy-md">⧉ Som Markdown</button>
                <button class="btn" id="s-save">💾 Spara i bibliotek</button>
              </div>
              <div class="btn-row">
                <button class="btn btn-sm btn-ghost" data-ai="https://chatgpt.com">↗ ChatGPT</button>
                <button class="btn btn-sm btn-ghost" data-ai="https://claude.ai">↗ Claude</button>
                <button class="btn btn-sm btn-ghost" data-ai="https://gemini.google.com">↗ Gemini</button>
              </div>
              <p class="faint" style="margin-top:10px">Appen skickar aldrig något automatiskt. Knapparna kopierar prompten och öppnar tjänsten i en ny flik – du klistrar in själv.</p>
            </div>
            <div class="panel" id="quality-panel"></div>
          </div>
        </div>`;

      const build = () => {
        const values = {};
        body.querySelectorAll("[data-ph]").forEach((f) => { values[f.getAttribute("data-ph")] = f.value; });
        let out = fillStructure(t.struktur, values);
        if (mode === "fordjup") {
          const extras = [];
          if ($("#add-fraga") && $("#add-fraga").checked)
            extras.push("Om något är oklart: ställ högst tre frågor till mig innan du svarar, och vänta på mina svar.");
          const krav = $("#add-krav") && $("#add-krav").value.trim();
          if (krav) extras.push("Krav som ska gå att kontrollera:\n" + krav);
          const u = $("#add-underlag") && $("#add-underlag").value.trim();
          if (u) extras.push("Svara endast utifrån underlaget mellan taggarna.\n<underlag>\n" + u + "\n</underlag>");
          if ($("#add-cot") && $("#add-cot").checked)
            extras.push("Ge också en kort, kontrollerbar motivering till ditt svar.");
          if (extras.length) out += "\n\n" + extras.join("\n\n");
        }
        return out;
      };
      const refresh = () => {
        const out = build();
        $("#preview").textContent = out;
        renderQuality(out, $("#quality-panel"));
      };
      body.addEventListener("input", refresh);
      body.addEventListener("change", refresh);
      refresh();

      $("#s-copy").addEventListener("click", () => copyText(build()));
      $("#s-copy-md").addEventListener("click", () => copyText(toMarkdown(t, build())));
      $("#s-save").addEventListener("click", () => openSaveDialog(t, build()));
      body.querySelectorAll("[data-ai]").forEach((b) => b.addEventListener("click", () => {
        copyText(build());
        window.open(b.getAttribute("data-ai"), "_blank", "noopener");
      }));
    }
    renderBody();
  }

  function toMarkdown(t, prompt) {
    return `## Prompt (${t ? t.namn : "egen"})\n\n\`\`\`\n${prompt}\n\`\`\`\n`;
  }

  /* ---------------- Kvalitetskoll (stödcheck, lokal) ---------------- */
  function qualityChecks(text) {
    const lc = text.toLowerCase();
    const vaga = ["bra", "bättre", "lämplig", "fin", "snygg", "proffsig", "intressant"]
      .filter((w) => new RegExp("\\b" + w + "\\b", "i").test(text));
    return [
      { ok: text.trim().length > 25, t: "Prompten har ett konkret innehåll." },
      { ok: /\d|ord|rader|meningar|punkter|format|tabell|json|csv|högst|minst|max/i.test(text),
        t: "Längd eller format verkar angivet (gör svaret testbart)." },
      { ok: vaga.length === 0,
        t: vaga.length ? "Undvik vaga ord som går att tolka: " + vaga.join(", ") + "." : "Inga tydligt vaga värdeord hittades." },
      { ok: /\{[^{}]+\}/.test(text) === false,
        t: /\{[^{}]+\}/.test(text) ? "Det finns ofyllda fält kvar ({…})." : "Alla fält är ifyllda." },
    ];
  }
  function renderQuality(text, panel) {
    if (!panel) return;
    const checks = qualityChecks(text);
    panel.innerHTML = `<h3>Snabb kvalitetskoll</h3>
      <p class="hint">En enkel stödcheck i din webbläsare – ingen AI-bedömning. För en djupare granskning, använd <a href="#/forbattra">Förbättra en prompt</a>.</p>
      <ul class="checklist">${checks.map((c) =>
        `<li><span class="mark ${c.ok ? "ok" : "warn"}">${c.ok ? "✓" : "!"}</span><span>${esc(c.t)}</span></li>`).join("")}</ul>`;
  }

  /* ---------------- Vy: Förbättra ---------------- */
  function viewForbattra() {
    main.innerHTML = `
      <div class="page-head">
        <h1>Förbättra en prompt</h1>
        <p class="muted">Klistra in en prompt du redan använder. Appen bygger en granskningsprompt (Mall-106, metaprompt)
        som du kör i valfritt AI-verktyg, och visar en snabb lokal kvalitetskoll.</p>
      </div>
      <div class="two-col">
        <div class="panel">
          <div class="field"><label for="f-prompt">Din prompt</label>
            <textarea id="f-prompt" style="min-height:150px" placeholder="Klistra in prompten du vill förbättra…"></textarea></div>
          <div class="field"><label for="f-syfte">Syfte med prompten</label>
            <input type="text" id="f-syfte" placeholder="Vad ska prompten åstadkomma?" /></div>
          <div class="field"><label for="f-anvands">Används av</label>
            <input type="text" id="f-anvands" placeholder="Vem kör den, och hur ofta?" /></div>
          <div class="field"><label for="f-problem">Problem du har sett</label>
            <input type="text" id="f-problem" placeholder="Beskriv, eller lämna tomt för ”Inga ännu”." /></div>
          <div class="field"><label for="f-mall">Förbättra enligt</label>
            <select id="f-mall">
              <option value="Mall-2">Mall-2 (testbar uppgift)</option>
              <option value="Mall-3">Mall-3 (förankrad i underlag)</option>
              <option value="Mall-1">Mall-1 (roll, målgrupp, ton)</option>
              <option value="Mall-101">Mall-101 (kritik och revidering)</option>
            </select></div>
        </div>
        <div class="preview-wrap">
          <div class="panel">
            <h3>Granskningsprompt att köra</h3>
            <pre class="struktur" id="f-preview"></pre>
            <div class="btn-row">
              <button class="btn btn-primary" id="f-copy">⧉ Kopiera</button>
              <button class="btn" id="f-save">💾 Spara i bibliotek</button>
            </div>
            <div class="btn-row">
              <button class="btn btn-sm btn-ghost" data-ai="https://chatgpt.com">↗ ChatGPT</button>
              <button class="btn btn-sm btn-ghost" data-ai="https://claude.ai">↗ Claude</button>
              <button class="btn btn-sm btn-ghost" data-ai="https://gemini.google.com">↗ Gemini</button>
            </div>
          </div>
          <div class="panel" id="f-quality"></div>
        </div>
      </div>`;

    const build = () => {
      const prompt = $("#f-prompt").value.trim();
      const syfte = $("#f-syfte").value.trim() || "(ej angivet)";
      const anvands = $("#f-anvands").value.trim() || "(ej angivet)";
      const problem = $("#f-problem").value.trim() || "Inga ännu";
      const mall = $("#f-mall").value;
      return (
        "Du är expert på promptdesign. Nedan finns en prompt som jag tänker använda.\n\n" +
        "Syfte med prompten: " + syfte + "\n" +
        "Används av: " + anvands + "\n" +
        "Problem jag har sett: " + problem + "\n\n" +
        "Granska prompten. Om du behöver svar för att förbättra den, redovisa bristerna, ställ högst tre frågor och vänta på mina svar. " +
        "När tillräcklig information finns, svara i fyra delar:\n" +
        "brister: oklarheter, saknade delar och motsägelser, var och en med citat ur prompten\n" +
        "frågor: det du behöver veta av mig\n" +
        "förbättrad prompt: enligt strukturen i " + mall + "\n" +
        "testfall: tre indata att jämföra gammal och ny prompt med, varav ett svårt gränsfall\n\n" +
        "Prompt att granska:\n\"\"\"\n" + (prompt || "{din prompt}") + "\n\"\"\""
      );
    };
    const refresh = () => {
      $("#f-preview").textContent = build();
      renderQuality($("#f-prompt").value, $("#f-quality"));
    };
    main.addEventListener("input", refresh);
    main.addEventListener("change", refresh);
    refresh();
    $("#f-copy").addEventListener("click", () => copyText(build()));
    $("#f-save").addEventListener("click", () => openSaveDialog(getTemplate("mall-106"), build()));
    main.querySelectorAll("[data-ai]").forEach((b) => b.addEventListener("click", () => {
      copyText(build()); window.open(b.getAttribute("data-ai"), "_blank", "noopener");
    }));
  }

  /* ---------------- Spara-dialog ---------------- */
  function openSaveDialog(tpl, text, existing) {
    const def = existing || {};
    const name = prompt("Namn på prompten:", def.namn || (tpl ? tpl.namn.split(":")[0] + " – " + today() : "Prompt " + today()));
    if (name === null) return;
    const kat = prompt("Kategori (för att hitta den igen):", def.kategori || (tpl ? tpl.kategori : "Allmänt"));
    if (kat === null) return;
    const lib = getLibrary();
    if (existing) {
      const it = lib.find((x) => x.id === existing.id);
      if (it) { it.namn = name.trim() || it.namn; it.kategori = kat.trim() || it.kategori; it.text = text; it.uppdaterad = today(); }
    } else {
      lib.unshift({
        id: uid(), namn: name.trim() || ("Prompt " + today()), kategori: kat.trim() || "Allmänt",
        text: text, mall: tpl ? tpl.namn : "", mallId: tpl ? tpl.id : "",
        skapad: today(), uppdaterad: today(),
      });
    }
    setLibrary(lib);
    toast("Sparat i biblioteket ✓");
  }

  /* ---------------- Vy: Bibliotek ---------------- */
  function viewBibliotek(params) {
    const q = (params.q || "").toLowerCase();
    let lib = getLibrary();
    const shown = q ? lib.filter((x) => (x.namn + " " + x.kategori + " " + x.text).toLowerCase().includes(q)) : lib;

    const items = shown.map((x) => `
      <div class="lib-item" data-id="${x.id}">
        <div class="li-top">
          <h3>${esc(x.namn)}</h3>
          <span class="badge">${esc(x.kategori)}</span>
          <span class="faint" style="margin-left:auto">${esc(x.uppdaterad || x.skapad || "")}</span>
        </div>
        ${x.mall ? `<p class="faint">Mall: ${esc(x.mall)}</p>` : ""}
        <div class="li-snippet">${esc(x.text)}</div>
        <div class="btn-row">
          <button class="btn btn-sm" data-act="copy">⧉ Kopiera</button>
          <button class="btn btn-sm btn-ghost" data-act="open">Öppna</button>
          <button class="btn btn-sm btn-ghost" data-act="dup">Kopiera som ny</button>
          <button class="btn btn-sm btn-danger btn-ghost" data-act="del">Ta bort</button>
        </div>
      </div>`).join("");

    main.innerHTML = `
      <div class="page-head">
        <h1>Mitt promptbibliotek</h1>
        <p class="muted">Dina sparade promptar. Allt lagras lokalt i din webbläsare – ta regelbundet en säkerhetskopia nedan.</p>
      </div>
      <div class="toolbar">
        <input class="search" type="search" id="lib-search" placeholder="Sök bland sparade promptar…" value="${esc(params.q || "")}" />
        <button class="btn" id="lib-export">⬇ Säkerhetskopia</button>
        <button class="btn" id="lib-import">⬆ Återställ</button>
        <input type="file" id="lib-file" accept="application/json" hidden />
      </div>
      ${lib.length === 0
        ? `<div class="empty"><span class="big">📁</span>Biblioteket är tomt. Skapa en prompt och spara den, så dyker den upp här.<br><br><a class="btn btn-primary" href="#/skapa">✏️ Skapa en prompt</a></div>`
        : (shown.length ? items : `<div class="empty"><span class="big">🔍</span>Inga sparade promptar matchar sökningen.</div>`)}`;

    const search = $("#lib-search");
    search.addEventListener("input", () => {
      const v = search.value.trim();
      navTo("#/bibliotek" + (v ? "?q=" + encodeURIComponent(v) : ""));
    });
    if (params.q) { search.focus(); search.setSelectionRange(search.value.length, search.value.length); }

    main.querySelectorAll(".lib-item").forEach((row) => {
      const id = row.getAttribute("data-id");
      row.addEventListener("click", (e) => {
        const b = e.target.closest("button[data-act]"); if (!b) return;
        const act = b.getAttribute("data-act");
        const lib2 = getLibrary(); const item = lib2.find((x) => x.id === id); if (!item) return;
        if (act === "copy") copyText(item.text);
        else if (act === "open") navTo("#/oppna/" + id);
        else if (act === "dup") {
          lib2.unshift(Object.assign({}, item, { id: uid(), namn: item.namn + " (kopia)", skapad: today(), uppdaterad: today() }));
          setLibrary(lib2); toast("Kopia skapad ✓"); render();
        } else if (act === "del") {
          if (confirm("Ta bort ”" + item.namn + "”? Det går inte att ångra.")) {
            setLibrary(lib2.filter((x) => x.id !== id)); toast("Borttagen"); render();
          }
        }
      });
    });

    $("#lib-export").addEventListener("click", exportLibrary);
    $("#lib-import").addEventListener("click", () => $("#lib-file").click());
    $("#lib-file").addEventListener("change", importLibrary);
  }

  function viewOppna(id) {
    const item = getLibrary().find((x) => x.id === id);
    if (!item) { main.innerHTML = notFound("Prompten hittades inte."); return; }
    main.innerHTML = `
      <a class="back-link" href="#/bibliotek">← Biblioteket</a>
      <div class="panel">
        <div class="tcard-top" style="margin-bottom:8px"><span class="badge">${esc(item.kategori)}</span>
          ${item.mall ? `<span class="badge badge-kurs">${esc(item.mall)}</span>` : ""}
          <span class="faint" style="margin-left:auto">Uppdaterad ${esc(item.uppdaterad || item.skapad || "")}</span></div>
        <h1>${esc(item.namn)}</h1>
        <div class="field"><label for="o-text">Prompttext</label>
          <textarea id="o-text" style="min-height:220px">${esc(item.text)}</textarea></div>
        <div class="btn-row">
          <button class="btn btn-primary" id="o-copy">⧉ Kopiera</button>
          <button class="btn" id="o-copy-md">⧉ Som Markdown</button>
          <button class="btn" id="o-save">💾 Spara ändringar</button>
          <button class="btn btn-ghost" id="o-rename">Byt namn/kategori</button>
        </div>
        <div class="btn-row">
          <button class="btn btn-sm btn-ghost" data-ai="https://chatgpt.com">↗ ChatGPT</button>
          <button class="btn btn-sm btn-ghost" data-ai="https://claude.ai">↗ Claude</button>
          <button class="btn btn-sm btn-ghost" data-ai="https://gemini.google.com">↗ Gemini</button>
        </div>
      </div>`;
    const txt = $("#o-text");
    $("#o-copy").addEventListener("click", () => copyText(txt.value));
    $("#o-copy-md").addEventListener("click", () => copyText(toMarkdown({ namn: item.namn }, txt.value)));
    $("#o-save").addEventListener("click", () => {
      const lib = getLibrary(); const it = lib.find((x) => x.id === id);
      if (it) { it.text = txt.value; it.uppdaterad = today(); setLibrary(lib); toast("Ändringar sparade ✓"); }
    });
    $("#o-rename").addEventListener("click", () => {
      const lib = getLibrary(); const it = lib.find((x) => x.id === id); if (!it) return;
      const n = prompt("Namn:", it.namn); if (n === null) return;
      const k = prompt("Kategori:", it.kategori); if (k === null) return;
      it.namn = n.trim() || it.namn; it.kategori = k.trim() || it.kategori; it.uppdaterad = today();
      setLibrary(lib); render();
    });
    main.querySelectorAll("[data-ai]").forEach((b) => b.addEventListener("click", () => {
      copyText(txt.value); window.open(b.getAttribute("data-ai"), "_blank", "noopener");
    }));
  }

  function exportLibrary() {
    const data = { app: "Promptappen", typ: "bibliotek", datum: new Date().toISOString(), promptar: getLibrary(), egnaMallar: getCustom() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "promptappen-sakerhetskopia-" + today() + ".json";
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(a.href);
    toast("Säkerhetskopia nedladdad ✓");
  }
  function importLibrary(e) {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        const promptar = Array.isArray(data.promptar) ? data.promptar : (Array.isArray(data) ? data : null);
        if (!promptar) throw new Error("fel format");
        if (!confirm("Återställ " + promptar.length + " promptar" + (data.egnaMallar ? " och " + data.egnaMallar.length + " egna mallar" : "") + "? Detta ersätter ditt nuvarande bibliotek.")) return;
        setLibrary(promptar);
        if (Array.isArray(data.egnaMallar)) setCustom(data.egnaMallar);
        toast("Återställt ✓"); render();
      } catch (err) { toast("Kunde inte läsa filen – fel format."); }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  /* ---------------- Vy: Egna mallar ---------------- */
  function viewEgna() {
    const custom = getCustom();
    const list = custom.map((t) => `
      <div class="lib-item" data-id="${esc(t.id)}">
        <div class="li-top"><h3>${esc(t.namn)}</h3><span class="badge badge-egen">Egen</span>
          <span class="badge">${esc(t.kategori)}</span></div>
        <div class="li-snippet">${esc(t.struktur)}</div>
        <div class="btn-row">
          <a class="btn btn-sm" href="#/mall/${encodeURIComponent(t.id)}">Visa</a>
          <button class="btn btn-sm btn-danger btn-ghost" data-del="${esc(t.id)}">Ta bort</button>
        </div>
      </div>`).join("");

    const catOpts = ["Grundmall", "Granskning & bearbetning", "Interaktion & lärande",
      "Planering & struktur", "Planering & beslut", "Metod", "Bildgenerering", "Allmänt"]
      .map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("");

    main.innerHTML = `
      <div class="page-head">
        <h1>Egna mallar</h1>
        <p class="muted">Lägg till dina egna mallar utan att programmera. De sparas lokalt, visas med etiketten
        <b>Egen</b> och blandas aldrig ihop med kursens originalmallar.</p>
      </div>
      <div class="panel">
        <h3>Lägg till en mall</h3>
        <div class="field"><label for="e-namn">Namn</label><input type="text" id="e-namn" placeholder="T.ex. Min mötesmall" /></div>
        <div class="field"><label for="e-kat">Kategori</label><select id="e-kat">${catOpts}</select></div>
        <div class="field"><label for="e-nar">Används när du vill…</label><input type="text" id="e-nar" placeholder="kort behov i vardagsord" /></div>
        <div class="field"><label for="e-bygg">Bygger på (valfritt)</label><input type="text" id="e-bygg" placeholder="T.ex. Mall-2, Mall-3" /></div>
        <div class="field"><label for="e-struktur">Mallens struktur</label>
          <p class="hint">Skriv fält du vill fylla i senare inom klammerparenteser, t.ex. {uppgift} eller {målgrupp}.</p>
          <textarea id="e-struktur" style="min-height:130px" placeholder="Agera som {roll}. Gör {uppgift} för {målgrupp}…"></textarea></div>
        <div class="field"><label for="e-tips">Att tänka på (valfritt)</label><input type="text" id="e-tips" placeholder="Vad du bör granska i resultatet" /></div>
        <div class="btn-row"><button class="btn btn-primary" id="e-save">➕ Spara mall</button></div>
      </div>
      <h2 style="margin-top:26px">Dina mallar (${custom.length})</h2>
      ${custom.length ? list : `<div class="empty"><span class="big">➕</span>Du har inga egna mallar än.</div>`}`;

    $("#e-save").addEventListener("click", () => {
      const namn = $("#e-namn").value.trim();
      const struktur = $("#e-struktur").value.trim();
      if (!namn || !struktur) { toast("Fyll i namn och struktur."); return; }
      const arr = getCustom();
      arr.push({
        id: "egen-" + uid(), namn: namn, kategori: $("#e-kat").value, anvandsNar: $("#e-nar").value.trim() || "använda din egen mall",
        byggerPa: $("#e-bygg").value.trim() || "—", ursprung: "Egen",
        beskrivning: "Egen mall som du har lagt till.", struktur: struktur, tips: $("#e-tips").value.trim() || "",
      });
      setCustom(arr); toast("Mall sparad ✓"); render();
    });
    main.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", () => {
      const id = b.getAttribute("data-del"); const arr = getCustom(); const it = arr.find((x) => x.id === id);
      if (it && confirm("Ta bort mallen ”" + it.namn + "”?")) { setCustom(arr.filter((x) => x.id !== id)); toast("Borttagen"); render(); }
    }));
  }

  /* ---------------- Vy: Om ---------------- */
  function viewOm() {
    main.innerHTML = `
      <div class="page-head"><h1>Om appen &amp; hjälp</h1></div>
      <div class="panel">
        <h3>Vad appen gör</h3>
        <p>Promptappen hjälper dig att skapa, utforska och förbättra promptar med stöd av kursens promptmallar
        (ETE417). Den vänder sig till dig som vill komma igång utan förkunskaper, och till dig som vill lära dig
        promptdesign medan du arbetar.</p>
        <ul>
          <li><b>Skapa</b> – välj en mall, fyll i fälten och få en färdig prompt. Snabbt läge eller fördjupning.</li>
          <li><b>Mallar</b> – bläddra, sök och läs om varje mall: vad den är till för och vad du bör granska.</li>
          <li><b>Förbättra</b> – klistra in en prompt och få en granskningsprompt (Mall-106) att köra, plus en lokal kvalitetskoll.</li>
          <li><b>Bibliotek</b> – spara, sök, öppna, redigera och återanvänd dina promptar. Kopiera och exportera som text eller Markdown.</li>
          <li><b>Egna mallar</b> – lägg till och ta bort egna mallar utan att programmera.</li>
        </ul>
      </div>
      <div class="panel">
        <h3>Din information stannar hos dig</h3>
        <p>Appen är helt lokal. Den har ingen server och skickar aldrig något automatiskt till någon AI-tjänst.
        När du klickar ↗ ChatGPT/Claude/Gemini kopieras prompten och tjänsten öppnas i en ny flik – du klistrar in
        och väljer själv vad som skickas. Allt du sparar lagras i din webbläsares <i>localStorage</i>.</p>
        <p><b>Säkerhetskopiera:</b> gå till Bibliotek → Säkerhetskopia och spara JSON-filen. Rensar du webbläsarens
        data försvinner annars dina promptar. Återställ med knappen Återställ.</p>
      </div>
      <div class="panel">
        <h3>Vad som inte ingår (ännu)</h3>
        <p>Den här första versionen är medvetet enkel. Eftersom appen saknar server kör den inte promptar åt dig och
        bedömer inte AI-svar automatiskt – i stället förbereder den prompten och hjälper dig att granska själv.
        Live-testning mot AI-modeller och automatisk svarsbedömning är möjliga nästa steg.</p>
      </div>
      <div class="panel">
        <h3>Underhåll och vidareutveckling</h3>
        <p>Kunskapsgrunden ligger i <code>js/templates.js</code> som en lista med fält (namn, kategori, struktur, m.m.).
        Nya mallar kan antingen läggas till i den filen, eller direkt i appen under <a href="#/egna">Egna mallar</a>.
        Mer finns i <code>README.md</code>. Appen är ren HTML/CSS/JavaScript utan byggsteg och kan publiceras via GitHub Pages.</p>
        <p class="faint">Kursmaterialet (mallarnas innehåll) har tagits fram av Jalâl Maleki & AI, ETE417, reviderat 2026-10-19.</p>
      </div>`;
  }

  /* ---------------- Gemensamt ---------------- */
  function notFound(msg) {
    return `<div class="empty"><span class="big">🤔</span>${esc(msg)}<br><br><a class="btn btn-primary" href="#/">Till startsidan</a></div>`;
  }

  /* Mobilmeny */
  function closeMenu() {
    const nav = $(".mainnav"); const btn = $("#menu-toggle");
    if (nav) nav.classList.remove("open");
    if (btn) btn.setAttribute("aria-expanded", "false");
  }
  $("#menu-toggle").addEventListener("click", () => {
    const nav = $(".mainnav"); const btn = $("#menu-toggle");
    const open = nav.classList.toggle("open");
    btn.setAttribute("aria-expanded", open ? "true" : "false");
  });

  window.addEventListener("hashchange", render);
  render();
})();
