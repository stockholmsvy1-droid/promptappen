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
  const TE = window.TemplateEngine;
  function allTemplates() { return COURSE.concat(getCustom()); }
  function getTemplate(id) { return allTemplates().find((t) => t.id === id) || null; }
  function categories() {
    const order = ["Grundmall", "Granskning & bearbetning", "Interaktion & lärande",
      "Planering & struktur", "Planering & beslut", "Metod", "Bildgenerering", "Egen mall"];
    const present = new Set(allTemplates().map((t) => t.ursprung === "Egen" ? "Egen mall" : t.kategori));
    return order.filter((c) => present.has(c));
  }

  /* ---------------- Router ---------------- */
  let activeCleanup = null;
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
    if (typeof activeCleanup === "function") { activeCleanup(); activeCleanup = null; }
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

  function originBadge(t, detailed) {
    if (t.ursprung === "Egen") {
      return `<span class="badge badge-egen">${detailed ? "Egen mall" : "Egen"}</span>`;
    }
    if (t.andrad) {
      return `<span class="badge badge-andrad">${detailed ? "Kursmall (ändrad)" : "Kurs · ändrad"}</span>`;
    }
    return `<span class="badge badge-kurs">${detailed ? "Kursens originalmall" : "Kurs"}</span>`;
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
          ${originBadge(t, false)}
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
          ${originBadge(t, false)}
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
          ${originBadge(t, true)}
          <span class="badge">${esc(t.kategori)}</span>
        </div>
        <h1>${esc(t.namn)}</h1>
        ${t.andrad ? `<div class="callout"><b>Ändrad kursmall:</b> ${esc(t.andrad)}</div>` : ""}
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

  /* ---------------- Vy: Skapa prompt (Snabb-vy i Codex-layout + Fördjupning) ---------------- */
  const QUICK_IDS = [
    { id: "egen-kravinsamling", label: "Kravinsamling" },
    { id: "mall-3", label: "Mall-3" },
    { id: "mall-104", label: "Mall-104" },
  ];

  function viewSkapa(params) {
    const templates = allTemplates();
    const defaultId = getTemplate("egen-kravinsamling") ? "egen-kravinsamling" : (templates[0] ? templates[0].id : "");
    let selId = params.mall && getTemplate(params.mall) ? params.mall : defaultId;
    let mode = "snabb";
    const isMac = /Mac|iPad|iPhone/i.test(navigator.platform || "");
    const keyHint = isMac ? "⌘ ↵" : "Ctrl ↵";

    const stateCache = {};
    function getStateFor(tpl, ast) {
      if (!stateCache[tpl.id]) {
        stateCache[tpl.id] = {
          data: TE.createDefaultState(ast, tpl),
          freeEdit: false,
          freeText: "",
          exIndex: 0,
          undoEx: null,
          customMode: {},
        };
      }
      return stateCache[tpl.id];
    }

    const optsHtml = templates.map((t) => {
      const suffix = t.ursprung === "Egen" ? " (egen)" : (t.andrad ? " (ändrad)" : "");
      return `<option value="${esc(t.id)}" ${t.id === selId ? "selected" : ""}>${esc(t.namn)}${suffix}</option>`;
    }).join("");

    const quickHtml = QUICK_IDS.filter((q) => getTemplate(q.id)).map((q) =>
      `<button type="button" class="tpl-pill ${q.id === selId ? "active" : ""}" data-quick="${esc(q.id)}">${esc(q.label)}</button>`
    ).join("");

    main.innerHTML = `
      <div class="skapa-topbar">
        <div class="skapa-switcher">
          <div class="tpl-pills" id="quick-pills" role="group" aria-label="Snabbval av mall">${quickHtml}</div>
          <label class="sr" for="skapa-mall">Välj valfri mall</label>
          <select id="skapa-mall" class="tpl-select">${optsHtml}</select>
        </div>
        <div class="segment" id="mode-seg" role="tablist" aria-label="Arbetsläge">
          <button type="button" class="active" data-mode="snabb">⚡ Snabb</button>
          <button type="button" data-mode="fordjup">Fördjupning</button>
        </div>
      </div>
      <div id="skapa-body"></div>`;

    const sel = $("#skapa-mall");
    const syncTemplateNav = () => {
      sel.value = selId;
      main.querySelectorAll("[data-quick]").forEach((b) =>
        b.classList.toggle("active", b.getAttribute("data-quick") === selId));
      history.replaceState(null, "", "#/skapa?mall=" + encodeURIComponent(selId));
    };

    $("#quick-pills").addEventListener("click", (e) => {
      const b = e.target.closest("[data-quick]");
      if (!b) return;
      selId = b.getAttribute("data-quick");
      syncTemplateNav();
      renderBody(true);
    });
    sel.addEventListener("change", () => {
      selId = sel.value;
      syncTemplateNav();
      renderBody(true);
    });
    $("#mode-seg").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-mode]");
      if (!b) return;
      mode = b.getAttribute("data-mode");
      $("#mode-seg").querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
      renderBody(false);
    });

    let currentCopyFn = null;
    const onGlobalKey = (e) => {
      if (e.isComposing) return;
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && currentCopyFn) {
        e.preventDefault();
        currentCopyFn(false);
      } else if (e.key === "Enter" && e.target && e.target.matches && e.target.matches('input[type="radio"], input[type="checkbox"]')) {
        e.preventDefault();
        e.target.click();
      }
    };
    document.addEventListener("keydown", onGlobalKey);
    activeCleanup = () => document.removeEventListener("keydown", onGlobalKey);

    function niceLabel(key) {
      if (key === "app") return "Jag vill skapa";
      if (key === "fråga") return "Din fråga";
      if (key === "underlag") return "Underlag";
      if (key === "n") return "Stegnummer (n)";
      return key.charAt(0).toUpperCase() + key.slice(1);
    }

    function choiceLegend(ctrl, embedded0) {
      if (embedded0 && embedded0.key === "antal") return "Antal frågor";
      const lead = (ctrl.lead || "").replace(/^[-*•]\s+/, "").trim();
      if (/^(roll:\s*)?du är$/i.test(lead)) return "Roll";
      if (/^ställ$/i.test(lead)) return "Hur frågorna ska ställas";
      if (/^agera som$/i.test(lead)) return "Roll";
      if (lead && /[a-zåäö]{3,}/i.test(lead) && lead.length <= 42) {
        return lead.charAt(0).toUpperCase() + lead.slice(1);
      }
      return "Välj alternativ";
    }

    function choiceOptionLabel(opt) {
      if (opt.children.length === 1 && opt.children[0].type === "field") {
        const k = opt.children[0].key;
        return k.charAt(0).toUpperCase() + k.slice(1);
      }
      const txt = opt.children
        .map((c) => (c.type === "text" ? c.value : "…"))
        .join("")
        .replace(/\s+/g, " ")
        .trim();
      const out = txt || opt.raw;
      return out.charAt(0).toUpperCase() + out.slice(1);
    }

    function optionalTitle(node) {
      const txt = node.children.map((c) => (c.type === "text" ? c.value : "")).join(" ").trim();
      if (/underlag/i.test(txt)) return "Ta med underlag";
      const clean = txt.replace(/[:.\s]+$/, "");
      return clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : "Valfri rad";
    }

    function renderBody(shouldFocus) {
      const t = getTemplate(selId);
      const body = $("#skapa-body");
      if (!t) {
        body.innerHTML = `<div class="empty"><span class="big">✏️</span>Välj en mall ovan för att börja.</div>`;
        return;
      }

      const ast = TE.parseTemplate(t.struktur);
      const st = getStateFor(t, ast);
      const controls = TE.extractControls(ast);
      let activeFieldTarget = null;
      let lastRender = { plainText: "", segments: [], missing: [] };

      const fordjupHtml = mode === "fordjup" ? `
        <div class="panel" style="margin-top:22px;background:var(--surface-2)">
          <h3>Fördjupning – kombinera fler mallar</h3>
          <p class="hint" style="margin-bottom:12px">Valfria tillägg ur kursens mallar som läggs till sist i prompten.</p>
          <div class="field"><label><input type="checkbox" id="add-fraga" style="width:auto;margin-right:7px"> Be AI:n ställa frågor först om något är oklart (Mall-104)</label></div>
          <div class="field"><label for="add-krav">Krav som ska gå att kontrollera (Mall-2)</label>
            <textarea id="add-krav" placeholder="T.ex. Högst 120 ord. Innehåller datum och plats."></textarea></div>
          <div class="field"><label for="add-underlag">Svara bara utifrån detta underlag (Mall-3)</label>
            <textarea id="add-underlag" spellcheck="false" placeholder="Klistra in underlaget – taggarna <underlag> läggs till automatiskt."></textarea></div>
          <div class="field"><label><input type="checkbox" id="add-cot" style="width:auto;margin-right:7px"> Be om en kort, kontrollerbar motivering (CoT)</label></div>
        </div>` : "";

      const hasExamples = Array.isArray(t.exempel) && t.exempel.length > 0;

      body.innerHTML = `
        <div class="snabb-grid">
          <div class="editor">
            <h1>${esc(t.namn)}</h1>
            <p class="lead">${esc(t.beskrivning || ("Används när du vill " + t.anvandsNar + "."))}</p>
            ${t.andrad ? `<div class="changed-note">${originBadge(t, true)}<span>${esc(t.andrad)}</span></div>` : ""}
            <div id="skapa-controls"></div>
            <p id="skapa-problem" class="problem-alert" role="alert" hidden></p>
            ${fordjupHtml}
            ${hasExamples ? `
              <aside class="example-aside" aria-label="Exempel">
                <div class="example-card">
                  <div class="example-top">
                    <strong id="ex-title"></strong>
                    <div class="example-browse" id="ex-browse">
                      <button type="button" class="example-arrow" id="ex-prev" aria-label="Föregående exempel">‹</button>
                      <span class="hint" id="ex-pos"></span>
                      <button type="button" class="example-arrow" id="ex-next" aria-label="Nästa exempel">›</button>
                    </div>
                  </div>
                  <p class="example-text" id="ex-text" aria-live="polite"></p>
                  <div class="example-actions">
                    <button type="button" class="link-btn" id="ex-apply"></button>
                    <button type="button" class="link-btn" id="ex-undo" hidden>Ångra val av exempel</button>
                  </div>
                </div>
              </aside>` : ""}
          </div>

          <section class="paper" aria-labelledby="out-title">
            <div class="paper-bar">
              <h2 id="out-title">Din prompt</h2>
              <button type="button" class="btn btn-primary" id="s-copy">⧉ <span id="s-copy-label">Kopiera prompt</span></button>
            </div>
            <div class="paper-status-row">
              <span class="status-text" id="s-status" role="status"></span>
              <span class="shortcut-hint">Kopiera med <kbd class="kbd">${keyHint}</kbd></span>
            </div>
            <pre class="paper-preview" id="preview" tabindex="0" aria-label="Förhandsvisning av prompten"></pre>
            <textarea class="paper-edit" id="free-edit" hidden aria-label="Redigera prompten fritt"></textarea>
            <button type="button" class="jump-btn" id="s-jump" hidden>Visa slutet ↓</button>
            <div class="paper-actions">
              <button type="button" class="btn btn-sm" id="s-copy-md">⧉ Markdown</button>
              <button type="button" class="btn btn-sm" id="s-save">💾 Spara</button>
              <button type="button" class="btn btn-sm btn-ghost" id="s-edit-toggle">✎ Redigera fritt</button>
              <div class="paper-actions-right">
                <button type="button" class="btn btn-sm btn-ghost" data-ai="https://chatgpt.com">↗ ChatGPT</button>
                <button type="button" class="btn btn-sm btn-ghost" data-ai="https://claude.ai">↗ Claude</button>
                <button type="button" class="btn btn-sm btn-ghost" data-ai="https://gemini.google.com">↗ Gemini</button>
              </div>
            </div>
          </section>
        </div>
        <details class="quality-details" id="quality-wrap">
          <summary>Snabb kvalitetskoll &amp; malltips</summary>
          <div id="quality-panel" style="margin-top:10px"></div>
          ${t.tips ? `<div class="callout tip" style="margin-bottom:0"><b>Att tänka på:</b> ${esc(t.tips)}</div>` : ""}
        </details>`;

      const ctrlHost = $("#skapa-controls");
      const previewEl = $("#preview");
      const freeEditEl = $("#free-edit");
      const statusEl = $("#s-status");
      const problemEl = $("#skapa-problem");
      const jumpBtn = $("#s-jump");

      let firstInputEl = null;

      function createFieldInput(key, hint, opts) {
        const o = opts || {};
        const wrap = document.createElement("div");
        wrap.className = o.nested ? "" : "editor-field";

        if (!o.hideLabel) {
          const head = document.createElement("div");
          head.className = "field-head";
          const lbl = document.createElement("label");
          lbl.setAttribute("for", "f-" + key);
          lbl.textContent = niceLabel(key);
          head.appendChild(lbl);
          if (hint) {
            const h = document.createElement("span");
            h.className = "hint";
            h.textContent = hint.charAt(0).toUpperCase() + hint.slice(1) + (hint.endsWith("?") ? "" : "");
            head.appendChild(h);
          }
          wrap.appendChild(head);
        }

        const multi = o.multiline !== undefined ? o.multiline : TE.isMultilineKey(key, ast.taggedKeys);
        const inp = document.createElement(multi ? "textarea" : "input");
        if (!multi) inp.type = "text";
        inp.id = "f-" + key;
        inp.dataset.target = key;
        inp.value = st.data.fields[key] || "";
        if (multi) inp.rows = o.rows || (key === "underlag" || key === "text" || key === "källtext" ? 4 : 3);
        if (o.spellcheck === false || key === "underlag" || key === "text") inp.spellcheck = false;
        inp.placeholder = o.placeholder || (key === "app" ? "en app som …" : (hint || key));

        inp.addEventListener("input", () => {
          st.data.fields[key] = inp.value;
          st.undoEx = null;
          syncExampleUndo();
          inp.removeAttribute("aria-invalid");
          problemEl.hidden = true;
          refresh(key);
        });
        inp.addEventListener("focus", () => {
          activeFieldTarget = key;
          highlightActiveMark();
        });

        wrap.appendChild(inp);
        if (o.helperNote) {
          const p = document.createElement("p");
          p.className = "hint";
          p.textContent = o.helperNote;
          wrap.appendChild(p);
        }
        if (!firstInputEl && !o.nested) firstInputEl = inp;
        return { wrap, inp };
      }

      function renderControlList(list, host, isNested) {
        list.forEach((ctrl) => {
          if (ctrl.kind === "field") {
            const { wrap } = createFieldInput(ctrl.node.key, ctrl.node.hint, { nested: isNested });
            if (isNested) wrap.style.marginTop = "10px";
            host.appendChild(wrap);
          } else if (ctrl.kind === "tagged") {
            const tagNote = ctrl.openTag === '"""'
              ? 'Avgränsarna """ läggs till automatiskt runt texten.'
              : `Taggarna ${ctrl.openTag} och ${ctrl.closeTag} läggs till automatiskt.`;
            const { wrap } = createFieldInput(ctrl.fieldKey, ctrl.fieldHint, {
              nested: isNested,
              multiline: true,
              rows: 5,
              spellcheck: false,
              placeholder: "Klistra in källtext eller JSON här.",
              helperNote: tagNote,
            });
            if (isNested) wrap.style.marginTop = "10px";
            host.appendChild(wrap);
          } else if (ctrl.kind === "optional") {
            const optId = ctrl.node.id;
            const isOn = Boolean(st.data.optionals[optId]);
            const block = document.createElement("div");
            block.className = "opt-block";

            const sw = document.createElement("label");
            sw.className = "opt-switch";
            const title = optionalTitle(ctrl.node);
            sw.innerHTML = `<span class="opt-switch-title"><span>${esc(title)}</span> <span class="hint">Valfritt</span></span>`;
            const chk = document.createElement("input");
            chk.type = "checkbox";
            chk.checked = isOn;
            chk.setAttribute("role", "switch");
            chk.dataset.target = "opt-" + optId;
            const track = document.createElement("span");
            track.className = "track";
            sw.appendChild(chk);
            sw.appendChild(track);
            block.appendChild(sw);

            const inner = document.createElement("div");
            inner.className = "opt-inner";
            inner.hidden = !isOn;

            const nested = ctrl.nestedControls || [];
            if (nested.length === 1 && nested[0].kind === "field") {
              const nf = nested[0].node;
              const note = nf.key === "underlag"
                ? "Om du nämner en bilaga behöver du bifoga den i AI-samtalet."
                : "";
              const { wrap } = createFieldInput(nf.key, nf.hint, {
                nested: true,
                hideLabel: true,
                multiline: true,
                rows: 4,
                spellcheck: false,
                placeholder: nf.key === "underlag"
                  ? "Klistra in underlag eller beskriv en bilaga."
                  : (nf.hint || nf.key),
                helperNote: note,
              });
              inner.appendChild(wrap);
            } else if (nested.length > 0) {
              renderControlList(nested, inner, true);
            }

            chk.addEventListener("change", () => {
              st.data.optionals[optId] = chk.checked;
              inner.hidden = !chk.checked;
              problemEl.hidden = true;
              const firstFocus = inner.querySelector("textarea, input[type='text'], input[type='number'], input[type='radio']");
              refresh(firstFocus ? firstFocus.dataset.target : "opt-" + optId);
              if (chk.checked && firstFocus) firstFocus.focus();
            });

            block.appendChild(inner);
            host.appendChild(block);
          } else if (ctrl.kind === "choice") {
            const cId = ctrl.node.id;
            const activeIdx = st.data.choices[cId] || 0;
            const wrap = document.createElement("div");
            wrap.className = isNested ? "" : "editor-field";
            if (isNested) wrap.style.marginTop = "8px";

            const fs = document.createElement("fieldset");
            fs.className = "choice-set";
            const leg = document.createElement("legend");
            const opt0 = ctrl.node.options[0];
            const embedded0 = opt0 ? opt0.children.find((c) => c.type === "field") : null;
            const presets = embedded0 && t.snabbval && t.snabbval[embedded0.key];

            leg.textContent = choiceLegend(ctrl, embedded0);
            fs.appendChild(leg);

            const grid = document.createElement("div");
            grid.className = "choice-grid";

            if (presets && presets.length && ctrl.node.options.length === 2) {
              // Codex-stil: Högst 5 | Högst 10 | Eget antal | Utan fast antal
              const curVal = String(st.data.fields[embedded0.key] || "").trim();
              const isCustom = activeIdx === 0 && (st.customMode[cId] || !presets.includes(curVal));
              const customRow = document.createElement("div");
              customRow.className = "custom-amount-row";
              customRow.hidden = !isCustom;

              const amtLbl = document.createElement("label");
              amtLbl.setAttribute("for", "f-" + embedded0.key);
              amtLbl.textContent = "Högst";
              const amtInp = document.createElement("input");
              amtInp.type = "number";
              amtInp.step = "1";
              amtInp.min = "1";
              amtInp.inputMode = "numeric";
              amtInp.id = "f-" + embedded0.key;
              amtInp.dataset.target = embedded0.key;
              amtInp.value = curVal;
              const unitSpan = document.createElement("span");
              unitSpan.textContent = curVal === "1" ? "fråga" : "frågor";

              amtInp.addEventListener("input", () => {
                st.data.fields[embedded0.key] = amtInp.value;
                unitSpan.textContent = amtInp.value.trim() === "1" ? "fråga" : "frågor";
                amtInp.removeAttribute("aria-invalid");
                problemEl.hidden = true;
                refresh(embedded0.key);
              });
              amtInp.addEventListener("focus", () => {
                activeFieldTarget = embedded0.key;
                highlightActiveMark();
              });
              customRow.append(amtLbl, amtInp, unitSpan);

              const makeRadio = (labelText, checked, onPick) => {
                const lab = document.createElement("label");
                lab.className = "choice-chip";
                const r = document.createElement("input");
                r.type = "radio";
                r.name = "choice-" + cId;
                r.checked = checked;
                r.dataset.target = "choice-" + cId;
                r.addEventListener("change", () => {
                  if (r.checked) onPick();
                });
                lab.append(r, document.createTextNode(labelText));
                return { lab, r };
              };

              presets.forEach((p) => {
                const { lab } = makeRadio("Högst " + p, activeIdx === 0 && !isCustom && curVal === p, () => {
                  st.data.choices[cId] = 0;
                  st.customMode[cId] = false;
                  st.data.fields[embedded0.key] = p;
                  amtInp.value = p;
                  unitSpan.textContent = p === "1" ? "fråga" : "frågor";
                  customRow.hidden = true;
                  problemEl.hidden = true;
                  refresh(embedded0.key);
                });
                grid.appendChild(lab);
              });

              const { lab: customLab } = makeRadio("Eget antal", isCustom, () => {
                st.data.choices[cId] = 0;
                st.customMode[cId] = true;
                customRow.hidden = false;
                problemEl.hidden = true;
                refresh(embedded0.key);
                setTimeout(() => { amtInp.focus(); amtInp.select(); }, 0);
              });
              grid.appendChild(customLab);

              const opt1Label = choiceOptionLabel(ctrl.node.options[1]);
              const { lab: altLab } = makeRadio(
                opt1Label,
                activeIdx === 1,
                () => {
                  st.data.choices[cId] = 1;
                  st.customMode[cId] = false;
                  customRow.hidden = true;
                  problemEl.hidden = true;
                  refresh("choice-" + cId);
                }
              );
              grid.appendChild(altLab);

              fs.appendChild(grid);
              fs.appendChild(customRow);
            } else {
              // Allmänna alternativ {A | B | C} i valfri kursmall eller egen mall
              const subHost = document.createElement("div");

              const renderSubFields = () => {
                subHost.innerHTML = "";
                const curOpt = ctrl.node.options[st.data.choices[cId] || 0];
                if (!curOpt) return;
                curOpt.children.filter((c) => c.type === "field").forEach((ef) => {
                  const { wrap: fw } = createFieldInput(ef.key, ef.hint, { nested: true });
                  fw.style.marginTop = "10px";
                  subHost.appendChild(fw);
                });
              };

              ctrl.node.options.forEach((opt, idx) => {
                const lab = document.createElement("label");
                lab.className = "choice-chip";
                const r = document.createElement("input");
                r.type = "radio";
                r.name = "choice-" + cId;
                r.checked = idx === activeIdx;
                r.dataset.target = "choice-" + cId;
                r.addEventListener("change", () => {
                  if (!r.checked) return;
                  st.data.choices[cId] = idx;
                  renderSubFields();
                  problemEl.hidden = true;
                  refresh("choice-" + cId);
                });
                lab.append(r, document.createTextNode(choiceOptionLabel(opt)));
                grid.appendChild(lab);
              });

              fs.appendChild(grid);
              renderSubFields();
              fs.appendChild(subHost);
            }

            wrap.appendChild(fs);
            host.appendChild(wrap);
          }
        });
      }

      function renderControls() {
        ctrlHost.innerHTML = "";
        firstInputEl = null;
        renderControlList(controls, ctrlHost, false);
      }

      function buildExtras() {
        if (mode !== "fordjup") return "";
        const extras = [];
        if ($("#add-fraga") && $("#add-fraga").checked)
          extras.push("Om något är oklart: ställ högst tre frågor till mig innan du svarar, och vänta på mina svar.");
        const krav = $("#add-krav") && $("#add-krav").value.trim();
        if (krav) extras.push("Krav som ska gå att kontrollera:\n" + krav);
        const u = $("#add-underlag") && $("#add-underlag").value;
        if (u && u.trim()) extras.push("Svara endast utifrån underlaget mellan taggarna.\n<underlag>\n" + u + "\n</underlag>");
        if ($("#add-cot") && $("#add-cot").checked)
          extras.push("Ge också en kort, kontrollerbar motivering till ditt svar.");
        return extras.length ? "\n\n" + extras.join("\n\n") : "";
      }

      function finalText() {
        if (st.freeEdit) return st.freeText;
        return lastRender.plainText + buildExtras();
      }

      function highlightActiveMark() {
        previewEl.querySelectorAll("mark").forEach((m) => {
          m.classList.toggle("nu", Boolean(activeFieldTarget && m.dataset.target === activeFieldTarget));
        });
      }

      function updateJump() {
        if (st.freeEdit) { jumpBtn.hidden = true; return; }
        const over = previewEl.scrollHeight > previewEl.clientHeight + 2;
        jumpBtn.hidden = !over;
        if (over) {
          const rem = previewEl.scrollHeight - previewEl.clientHeight - previewEl.scrollTop;
          jumpBtn.textContent = rem > 2 ? "Visa slutet ↓" : "Visa början ↑";
        }
      }

      function focusTarget(targetKey) {
        const el = ctrlHost.querySelector(`[data-target="${CSS.escape(targetKey)}"]`);
        if (el) {
          el.focus();
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }

      function setStatus(text, kind, extraBtn) {
        statusEl.className = "status-text" + (kind ? " " + kind : "");
        statusEl.textContent = "";
        statusEl.append(document.createTextNode(text));
        if (extraBtn) {
          statusEl.append(document.createTextNode(" "), extraBtn);
        }
      }

      function refresh(changedTarget) {
        lastRender = TE.renderTemplate(ast, st.data);
        const extras = buildExtras();
        const full = finalText();

        if (st.freeEdit) {
          previewEl.hidden = true;
          freeEditEl.hidden = false;
          if (freeEditEl.value !== st.freeText) freeEditEl.value = st.freeText;
          $("#s-edit-toggle").textContent = "← Återgå till mallen";
          setStatus("Fri redigering aktiv", "ready");
        } else {
          previewEl.hidden = false;
          freeEditEl.hidden = true;
          $("#s-edit-toggle").textContent = "✎ Redigera fritt";

          const frag = document.createDocumentFragment();
          lastRender.segments.forEach((s) => {
            if (s.kind === "static") {
              frag.append(document.createTextNode(s.text));
            } else if (s.kind === "tag") {
              const sp = document.createElement("span");
              sp.className = "tag-hl";
              sp.textContent = s.text;
              frag.append(sp);
            } else {
              const mk = document.createElement("mark");
              mk.textContent = s.text;
              if (s.target) mk.dataset.target = s.target;
              if (s.kind === "missing") mk.className = "blank";
              if (activeFieldTarget && s.target === activeFieldTarget) mk.classList.add("nu");
              frag.append(mk);
            }
          });
          if (extras) frag.append(document.createTextNode(extras));
          previewEl.replaceChildren(frag);

          if (changedTarget && previewEl.scrollHeight > previewEl.clientHeight) {
            const match = [...previewEl.querySelectorAll("mark")].find((m) => m.dataset.target === changedTarget);
            if (match) {
              const offset = match.getBoundingClientRect().top - previewEl.getBoundingClientRect().top;
              if (offset < 0 || offset > previewEl.clientHeight - 70) {
                previewEl.scrollTop = Math.max(0, previewEl.scrollTop + offset - 60);
              }
            }
          }

          if (lastRender.missing.length === 0) {
            setStatus("Klar att kopiera", "ready");
          } else {
            const names = lastRender.missing.map((m) => m.label).join(", ");
            setStatus(`Fyll i: ${names}`, "");
          }
        }

        updateJump();
        renderQuality(full, $("#quality-panel"), st.freeEdit ? [] : lastRender.missing);
      }

      // Klick på markerat fält i förhandsvisningen hoppar till motsvarande fält (Claudes idé)
      previewEl.addEventListener("click", (e) => {
        const mk = e.target.closest("mark");
        if (!mk || !mk.dataset.target || String(window.getSelection())) return;
        focusTarget(mk.dataset.target);
      });
      previewEl.addEventListener("scroll", updateJump);
      jumpBtn.addEventListener("click", () => {
        const end = previewEl.scrollHeight - previewEl.clientHeight;
        previewEl.scrollTop = end - previewEl.scrollTop > 2 ? end : 0;
        updateJump();
      });

      function runExport(kind, force, aiUrl) {
        const missing = st.freeEdit ? [] : lastRender.missing;
        if (missing.length > 0 && !force) {
          const first = missing[0];
          const names = missing.map((m) => m.label).join(", ");
          const el = ctrlHost.querySelector(`[data-target="${CSS.escape(first.key)}"]`);
          if (el) {
            el.setAttribute("aria-invalid", "true");
            el.focus();
          }
          const forceLabel = kind === "md"
            ? "Kopiera Markdown ändå"
            : (kind === "ai" ? "Kopiera och öppna ändå" : "Kopiera ändå");
          problemEl.textContent = `Saknas: ${names}. Fyll i först eller välj ”${forceLabel}”.`;
          problemEl.hidden = false;
          const forceBtn = document.createElement("button");
          forceBtn.type = "button";
          forceBtn.className = "link-btn";
          forceBtn.textContent = forceLabel;
          forceBtn.addEventListener("click", () => runExport(kind, true, aiUrl));
          setStatus(`Inte kopierat. Saknas: ${names}.`, "error", forceBtn);
          return;
        }
        problemEl.hidden = true;
        if (kind === "md") {
          copyText(toMarkdown(t, finalText()));
        } else if (kind === "ai") {
          copyText(finalText());
          if (aiUrl) window.open(aiUrl, "_blank", "noopener");
        } else {
          copyText(finalText());
          const lbl = $("#s-copy-label");
          lbl.textContent = "Kopierad ✓";
          setTimeout(() => { if (lbl) lbl.textContent = "Kopiera prompt"; }, 2200);
        }
      }
      currentCopyFn = (force) => runExport("copy", force);

      $("#s-copy").addEventListener("click", () => runExport("copy", false));
      $("#s-copy-md").addEventListener("click", () => runExport("md", false));
      $("#s-save").addEventListener("click", () => {
        const missing = st.freeEdit ? [] : lastRender.missing;
        const missingNames = missing.map((m) => m.label);
        if (missingNames.length > 0) {
          const list = missingNames.join(", ");
          problemEl.textContent = `Varning: prompten har tomma fält (${list}). Du kan ändå spara den.`;
          problemEl.hidden = false;
          setStatus(`Varning vid sparning – tomma fält: ${list}.`, "error");
        } else {
          problemEl.hidden = true;
        }
        openSaveDialog(t, finalText(), null, missingNames);
      });
      $("#s-edit-toggle").addEventListener("click", () => {
        if (!st.freeEdit) {
          st.freeText = finalText();
          st.freeEdit = true;
        } else {
          st.freeEdit = false;
        }
        refresh();
        if (st.freeEdit) freeEditEl.focus();
      });
      freeEditEl.addEventListener("input", () => {
        st.freeText = freeEditEl.value;
        renderQuality(st.freeText, $("#quality-panel"), []);
      });
      body.querySelectorAll("[data-ai]").forEach((b) => b.addEventListener("click", () => {
        runExport("ai", false, b.getAttribute("data-ai"));
      }));

      // Fördjupning lyssnar på input/change
      if (mode === "fordjup") {
        ["#add-fraga", "#add-krav", "#add-underlag", "#add-cot"].forEach((s) => {
          const el = $(s);
          if (el) {
            el.addEventListener("input", () => refresh());
            el.addEventListener("change", () => refresh());
          }
        });
      }

      // Exempelkort (Codex-layout: bläddra, välj frivilligt, ångra)
      function syncExampleUndo() {
        const uBtn = $("#ex-undo");
        if (uBtn) uBtn.hidden = !st.undoEx;
      }
      if (hasExamples) {
        const showEx = (step) => {
          const len = t.exempel.length;
          st.exIndex = (st.exIndex + (step || 0) + len) % len;
          const item = t.exempel[st.exIndex];
          $("#ex-browse").hidden = len <= 1;
          $("#ex-title").textContent = item.titel;
          $("#ex-pos").textContent = `${st.exIndex + 1} / ${len}`;
          $("#ex-text").textContent = item.text;
          $("#ex-apply").textContent = "↑ " + (item.knapp || "Använd exempel");
          syncExampleUndo();
        };
        $("#ex-prev").addEventListener("click", () => showEx(-1));
        $("#ex-next").addEventListener("click", () => showEx(1));
        $("#ex-apply").addEventListener("click", () => {
          const item = t.exempel[st.exIndex];
          const snap = JSON.parse(JSON.stringify({ data: st.data, customMode: st.customMode }));
          st.undoEx = () => {
            st.data = snap.data;
            st.customMode = snap.customMode;
            st.undoEx = null;
            renderControls();
            refresh();
          };
          st.freeEdit = false;
          if (item.varden) {
            Object.keys(item.varden).forEach((k) => { st.data.fields[k] = item.varden[k]; });
          }
          if (item.val) {
            Object.keys(item.val).forEach((k) => {
              st.data.choices[k] = item.val[k];
              st.customMode[k] = true;
            });
          }
          renderControls();
          refresh(item.varden ? Object.keys(item.varden)[0] : null);
          syncExampleUndo();
        });
        $("#ex-undo").addEventListener("click", () => {
          if (st.undoEx) st.undoEx();
          syncExampleUndo();
        });
        showEx(0);
      }

      renderControls();
      refresh();
      if (shouldFocus && firstInputEl) setTimeout(() => firstInputEl.focus(), 0);
    }

    syncTemplateNav();
    renderBody(true);
  }

  function toMarkdown(t, prompt) {
    return `## Prompt (${t ? t.namn : "egen"})\n\n\`\`\`\n${prompt}\n\`\`\`\n`;
  }

  /* ---------------- Kvalitetskoll (stödcheck, lokal – använder AST för saknade fält) ---------------- */
  function qualityChecks(text, missingFields) {
    const vaga = ["bra", "bättre", "lämplig", "fin", "snygg", "proffsig", "intressant"]
      .filter((w) => new RegExp("\\b" + w + "\\b", "i").test(text));
    const hasMissing = Array.isArray(missingFields)
      ? missingFields.length > 0
      : /\{[^{}]+\}/.test(text);
    const missingNames = Array.isArray(missingFields) && missingFields.length
      ? " (" + missingFields.map((m) => m.label).join(", ") + ")"
      : "";
    return [
      { ok: text.trim().length > 25, t: "Prompten har ett konkret innehåll." },
      { ok: /\d|ord|rader|meningar|punkter|format|tabell|json|csv|högst|minst|max/i.test(text),
        t: "Längd eller format verkar angivet (gör svaret testbart)." },
      { ok: vaga.length === 0,
        t: vaga.length ? "Undvik vaga ord som går att tolka: " + vaga.join(", ") + "." : "Inga tydligt vaga värdeord hittades." },
      { ok: !hasMissing,
        t: hasMissing ? "Det finns ofyllda fält kvar" + missingNames + "." : "Alla aktiva fält är ifyllda." },
    ];
  }
  function renderQuality(text, panel, missingFields) {
    if (!panel) return;
    const checks = qualityChecks(text, missingFields);
    panel.innerHTML = `<p class="hint" style="margin:0 0 6px">Enkel stödcheck i webbläsaren – ingen AI-bedömning. För djupare granskning, använd <a href="#/forbattra">Förbättra</a>.</p>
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
  function openSaveDialog(tpl, text, existing, missingNames) {
    const def = existing || {};
    const hasMissing = Array.isArray(missingNames) && missingNames.length > 0;
    const warnPrefix = hasMissing ? `Varning – tomma fält kvar: ${missingNames.join(", ")}.\n\n` : "";
    const name = prompt(warnPrefix + "Namn på prompten:", def.namn || (tpl ? tpl.namn.split(":")[0] + " – " + today() : "Prompt " + today()));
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
    toast(hasMissing ? `Sparat i biblioteket (obs: tomma fält: ${missingNames.join(", ")})` : "Sparat i biblioteket ✓");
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
          <p class="hint">Stödjer {fält}, valbara alternativ {A | B}, valfria rader {eventuellt: …} samt &lt;underlag&gt;-taggar.</p>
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
