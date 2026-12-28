/* Allmän malltolkare och renderare för Promptappen (AST i ett steg).
 * Hanterar {fält}, {fält: hjälptext}, {A | B} med nästlade fält,
 * {eventuellt: ...} på helrad/punkt/inline samt <tagg>…</tagg> och """…""".
 * Användarens inmatning tolkas aldrig som mallsyntax (JSON-klamrar bevaras exakt). */
(function (global) {
  "use strict";

  function splitTopLevelPipes(str) {
    const parts = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < str.length; i++) {
      if (str[i] === "{") depth++;
      else if (str[i] === "}") depth--;
      else if (str[i] === "|" && depth === 0) {
        parts.push(str.slice(start, i));
        start = i + 1;
      }
    }
    parts.push(str.slice(start));
    return parts;
  }

  function parseInline(str, counters) {
    const nodes = [];
    let i = 0;
    let buf = "";

    const flush = () => {
      if (buf) {
        nodes.push({ type: "text", value: buf });
        buf = "";
      }
    };

    while (i < str.length) {
      if (str[i] === "{") {
        let depth = 0;
        let j = i;
        for (; j < str.length; j++) {
          if (str[j] === "{") depth++;
          else if (str[j] === "}") {
            depth--;
            if (depth === 0) break;
          }
        }
        if (depth === 0) {
          flush();
          const inner = str.slice(i + 1, j);
          nodes.push(parseBraceExpr(inner, counters));
          i = j + 1;
          continue;
        }
      }
      buf += str[i];
      i++;
    }
    flush();
    return nodes;
  }

  function parseBraceExpr(inner, counters) {
    const optMatch = inner.match(/^eventuellt:\s*([\s\S]+)$/i);
    if (optMatch) {
      const id = counters.opt++;
      return {
        type: "optional",
        id,
        raw: "{" + inner + "}",
        children: parseInline(optMatch[1], counters),
      };
    }

    const pipes = splitTopLevelPipes(inner);
    if (pipes.length > 1) {
      const id = counters.choice++;
      return {
        type: "choice",
        id,
        raw: "{" + inner + "}",
        options: pipes.map((p) => {
          const trimmed = p.trim();
          return {
            raw: trimmed,
            children: parseInline(trimmed, counters),
          };
        }),
      };
    }

    const colonMatch = inner.match(/:\s+/);
    const key = (colonMatch ? inner.slice(0, colonMatch.index) : inner).trim();
    const hint = colonMatch ? inner.slice(colonMatch.index + colonMatch[0].length).trim() : "";
    return {
      type: "field",
      key,
      hint,
      raw: "{" + inner + "}",
    };
  }

  function parseTemplate(struktur) {
    const rawLines = String(struktur || "").split("\n");
    const counters = { opt: 0, choice: 0 };
    const lines = [];

    for (let idx = 0; idx < rawLines.length; idx++) {
      const line = rawLines[idx];
      const next = rawLines[idx + 1];
      const next2 = rawLines[idx + 2];

      if (
        next !== undefined &&
        next2 !== undefined &&
        /^\{[^{}|]+\}$/.test(next.trim())
      ) {
        const openTag = line.trim();
        const closeTag = next2.trim();
        const isXmlPair =
          /^<([a-zA-ZåäöÅÄÖ0-9_-]+)>$/.test(openTag) &&
          closeTag === "</" + openTag.slice(1);
        const isTripleQuote = openTag === '"""' && closeTag === '"""';

        if (isXmlPair || isTripleQuote) {
          const inner = next.trim().slice(1, -1);
          const colonIdx = inner.indexOf(":");
          const fieldKey = (colonIdx > -1 ? inner.slice(0, colonIdx) : inner).trim();
          const fieldHint = colonIdx > -1 ? inner.slice(colonIdx + 1).trim() : "";
          lines.push({
            kind: "tagged",
            openTag,
            closeTag,
            fieldKey,
            fieldHint,
            raw: next.trim(),
          });
          idx += 2;
          continue;
        }
      }

      const optLineMatch = line.match(
        /^([ \t]*(?:[-*•]|\d+\.)?\s*)\{(eventuellt:[\s\S]+)\}[ \t]*$/i
      );
      if (optLineMatch) {
        const exprText = "{" + optLineMatch[2] + "}";
        const parsed = parseInline(exprText, counters);
        if (parsed.length === 1 && parsed[0].type === "optional") {
          lines.push({
            kind: "optionalLine",
            prefix: optLineMatch[1],
            node: parsed[0],
          });
          continue;
        }
      }

      if (line.trim() === "") {
        lines.push({ kind: "blank" });
      } else {
        lines.push({
          kind: "normal",
          nodes: parseInline(line, counters),
        });
      }
    }

    // Om en egen mall råkar använda samma fältnamn både i löptext och i ett <tagg>-block,
    // separeras löptextsfältet automatiskt så källtexten inte klistras in mitt i en mening.
    const taggedKeys = new Set(
      lines.filter((l) => l.kind === "tagged").map((l) => l.fieldKey)
    );
    function renameCollidingInline(nodes) {
      for (const n of nodes) {
        if (n.type === "field" && taggedKeys.has(n.key)) {
          n.originalKey = n.key;
          n.key = n.key + " (benämning)";
        } else if (n.type === "optional") {
          renameCollidingInline(n.children);
        } else if (n.type === "choice") {
          n.options.forEach((o) => renameCollidingInline(o.children));
        }
      }
    }
    if (taggedKeys.size > 0) {
      for (const l of lines) {
        if (l.kind === "normal") renameCollidingInline(l.nodes);
        else if (l.kind === "optionalLine") renameCollidingInline(l.node.children);
      }
    }

    return { lines, taggedKeys: [...taggedKeys] };
  }

  function createDefaultState(ast, template) {
    const std = (template && template.standard) || {};
    const fields = {};
    const optionals = {};
    const choices = {};

    function walkNodes(nodes) {
      for (const n of nodes) {
        if (n.type === "field") {
          if (!(n.key in fields)) {
            if (n.key in std) fields[n.key] = String(std[n.key]);
            else if (n.originalKey) fields[n.key] = "underlaget";
            else fields[n.key] = "";
          }
        } else if (n.type === "optional") {
          optionals[n.id] = false;
          walkNodes(n.children);
        } else if (n.type === "choice") {
          choices[n.id] = 0;
          n.options.forEach((o) => walkNodes(o.children));
        }
      }
    }

    for (const ln of ast.lines) {
      if (ln.kind === "normal") walkNodes(ln.nodes);
      else if (ln.kind === "optionalLine") {
        optionals[ln.node.id] = false;
        walkNodes(ln.node.children);
      } else if (ln.kind === "tagged") {
        if (!(ln.fieldKey in fields)) {
          fields[ln.fieldKey] = ln.fieldKey in std ? String(std[ln.fieldKey]) : "";
        }
      }
    }

    return { fields, optionals, choices };
  }

  function leadTextFrom(nodes, idx) {
    const prev = nodes[idx - 1];
    if (!prev || prev.type !== "text") return "";
    const chunk = prev.value.split(/\n|[.!?]\s+/).pop().trim();
    return chunk.replace(/[:,\-–]+$/, "").trim();
  }

  function extractControls(ast) {
    const controls = [];
    const seenFields = new Set();

    function markChoiceFields(choiceNode) {
      choiceNode.options.forEach((o) =>
        o.children.forEach((c) => {
          if (c.type === "field") seenFields.add(c.key);
          else if (c.type === "choice") markChoiceFields(c);
          else if (c.type === "optional") {
            c.children.forEach((x) => {
              if (x.type === "field") seenFields.add(x.key);
            });
          }
        })
      );
    }

    function collectInline(nodes, target) {
      nodes.forEach((n, idx) => {
        if (n.type === "field") {
          if (!seenFields.has(n.key)) {
            seenFields.add(n.key);
            target.push({
              kind: "field",
              node: n,
              lead: leadTextFrom(nodes, idx),
            });
          }
        } else if (n.type === "choice") {
          target.push({
            kind: "choice",
            node: n,
            lead: leadTextFrom(nodes, idx),
          });
          markChoiceFields(n);
        } else if (n.type === "optional") {
          const nestedControls = [];
          collectInline(n.children, nestedControls);
          target.push({
            kind: "optional",
            node: n,
            nestedControls,
          });
        }
      });
    }

    for (const ln of ast.lines) {
      if (ln.kind === "normal") {
        collectInline(ln.nodes, controls);
      } else if (ln.kind === "optionalLine") {
        const nestedControls = [];
        collectInline(ln.node.children, nestedControls);
        controls.push({
          kind: "optional",
          node: ln.node,
          nestedControls,
        });
      } else if (ln.kind === "tagged") {
        if (!seenFields.has(ln.fieldKey)) {
          seenFields.add(ln.fieldKey);
          controls.push({
            kind: "tagged",
            fieldKey: ln.fieldKey,
            fieldHint: ln.fieldHint,
            openTag: ln.openTag,
            closeTag: ln.closeTag,
          });
        }
      }
    }
    return controls;
  }

  function isMultilineKey(key, taggedKeys) {
    if (taggedKeys && taggedKeys.includes(key)) return true;
    return /underlag|källtext|prompt|lista|krav|text|regler|app/i.test(key) &&
      !/benämning|typ av text|texttyp/i.test(key);
  }

  function renderTemplate(ast, state) {
    const missing = [];
    const addMissing = (key, label, raw) => {
      const r = raw || "";
      const existing = missing.find((m) => m.key === key);
      if (existing) {
        if (r && !existing.raws.includes(r)) existing.raws.push(r);
        if (!existing.raw && r) existing.raw = r;
      } else {
        missing.push({ key, label: label || key, raw: r, raws: r ? [r] : [] });
      }
    };

    function evalNodes(nodes, ownerTarget) {
      const segs = [];
      for (let idx = 0; idx < nodes.length; idx++) {
        const n = nodes[idx];
        const nextNode = nodes[idx + 1];

        if (n.type === "text") {
          let val = n.value;
          // Enkel grammatikputs: "1 frågor" -> "1 fråga" när föregående nod var fältet 1
          const prevNode = nodes[idx - 1];
          if (
            prevNode &&
            prevNode.type === "field" &&
            String(state.fields[prevNode.key] || "").trim() === "1" &&
            /^\s+frågor\b/.test(val)
          ) {
            val = val.replace(/^(\s+)frågor\b/, "$1fråga");
          }
          segs.push({ kind: ownerTarget ? "choice" : "static", text: val, target: ownerTarget || null });
        } else if (n.type === "field") {
          const rawVal = state.fields[n.key];
          const strVal = rawVal == null ? "" : String(rawVal);
          if (strVal.trim()) {
            let outVal = strVal;
            // Undvik dubbelpunkt ".." efter korta enradsfält, men rör aldrig flerrads- eller JSON-innehåll
            const looksStructured = /[\n{}]/.test(outVal);
            if (!looksStructured) {
              outVal = outVal.trim();
              if (
                nextNode &&
                nextNode.type === "text" &&
                nextNode.value.startsWith(".") &&
                /[^.]\.$/.test(outVal)
              ) {
                outVal = outVal.slice(0, -1);
              }
            }
            segs.push({ kind: "value", text: outVal, target: n.key });
          } else {
            addMissing(n.key, n.key, n.raw);
            segs.push({ kind: "missing", text: n.raw, target: n.key });
          }
        } else if (n.type === "choice") {
          const chosenIdx = state.choices[n.id] || 0;
          const opt = n.options[chosenIdx] || n.options[0];
          const sub = evalNodes(opt.children, "choice-" + n.id);
          segs.push(...sub);
        } else if (n.type === "optional") {
          if (state.optionals[n.id]) {
            segs.push(...evalNodes(n.children, ownerTarget));
          }
        }
      }
      return segs;
    }

    const keptLines = [];
    let skippedOptional = false;

    for (const line of ast.lines) {
      if (line.kind === "optionalLine") {
        if (!state.optionals[line.node.id]) {
          skippedOptional = true;
          continue;
        }
        const segs = [];
        if (line.prefix) segs.push({ kind: "static", text: line.prefix, target: null });
        segs.push(...evalNodes(line.node.children, null));
        keptLines.push({ kind: "segs", segs });
        skippedOptional = false;
        continue;
      }

      if (line.kind === "blank") {
        if (
          skippedOptional &&
          keptLines.length > 0 &&
          keptLines[keptLines.length - 1].kind === "blank"
        ) {
          skippedOptional = false;
          continue;
        }
        keptLines.push({ kind: "blank" });
        skippedOptional = false;
        continue;
      }

      skippedOptional = false;

      if (line.kind === "tagged") {
        const rawVal = state.fields[line.fieldKey];
        const hasContent = rawVal != null && String(rawVal).trim().length > 0;
        const segs = [
          { kind: "tag", text: line.openTag + "\n", target: null },
          hasContent
            ? { kind: "value", text: String(rawVal), target: line.fieldKey }
            : (addMissing(line.fieldKey, line.fieldKey, line.raw),
              { kind: "missing", text: line.raw, target: line.fieldKey }),
          { kind: "tag", text: "\n" + line.closeTag, target: null },
        ];
        keptLines.push({ kind: "segs", segs });
        continue;
      }

      if (line.kind === "normal") {
        keptLines.push({ kind: "segs", segs: evalNodes(line.nodes, null) });
      }
    }

    while (keptLines.length && keptLines[0].kind === "blank") keptLines.shift();
    while (keptLines.length && keptLines[keptLines.length - 1].kind === "blank") keptLines.pop();

    const segments = [];
    let plainText = "";
    keptLines.forEach((ln, idx) => {
      if (idx > 0) {
        segments.push({ kind: "static", text: "\n", target: null });
        plainText += "\n";
      }
      if (ln.kind === "segs") {
        for (const s of ln.segs) {
          segments.push(s);
          plainText += s.text;
        }
      }
    });

    return { plainText, segments, missing };
  }

  global.TemplateEngine = {
    parseTemplate,
    createDefaultState,
    extractControls,
    renderTemplate,
    isMultilineKey,
  };
})(typeof window !== "undefined" ? window : globalThis);
