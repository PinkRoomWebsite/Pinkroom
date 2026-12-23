/*
  Contact page: a postcard to write or draw on.
  Typed words and strokes share the card: words below, ink on top.
  Strokes are kept as points, so they can be undone and redrawn sharply at any size.
  Where the note goes is set in PR_NOTE in data.js.
*/
(() => {
  const PEN = { width: 2.8, thin: .55, thick: 1.35, fast: 2.2 }; // px; factors for fast and slow strokes; px per ms that counts as fast

  const $ = s => document.querySelector(s);
  const form = $("[data-note]"), canvas = $("canvas[data-pen]"), typed = form.elements.message;
  const status = $("[data-status]"), sendBtn = $("[data-send]"), undoBtn = $("[data-undo]"), clearBtn = $("[data-clear]"), modeBtn = $("[data-mode]");
  const inks = [...document.querySelectorAll("[data-ink]")];
  const ctx = canvas.getContext("2d");
  const colour = name => getComputedStyle(form).getPropertyValue(name).trim();

  let strokes = [], stroke = null, ink = colour("--ink");
  let base = null; // size of the pad when the first stroke was made; all points are measured in it
  const isTyping = () => form.classList.contains("is-typing");

  /* ---------- Drawing ---------- */
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

  // the piece of a stroke that ends at point i: curves from middle to middle, so no corners show
  const drawPiece = (c, { colour, points }, i) => {
    const p = points[i], a = points[i - 1];
    c.strokeStyle = colour; c.lineWidth = p.w; c.lineCap = "round";
    c.beginPath();
    if (!a) { c.moveTo(p.x, p.y); c.lineTo(p.x, p.y); } // a dot
    else {
      const from = i > 1 ? mid(points[i - 2], a) : a, to = mid(a, p);
      c.moveTo(from.x, from.y); c.quadraticCurveTo(a.x, a.y, to.x, to.y);
    }
    c.stroke();
  };
  const drawEnd = (c, { points }) => { // from the last middle to where the pen left the paper
    if (points.length < 2) return;
    const [a, p] = points.slice(-2), from = mid(a, p);
    c.beginPath(); c.moveTo(from.x, from.y); c.lineTo(p.x, p.y); c.stroke();
  };
  const drawAll = c => strokes.forEach(s => {
    s.points.forEach((_, i) => drawPiece(c, s, i));
    if (s !== stroke) drawEnd(c, s);
  });

  const scale = () => base ? Math.min(canvas.clientWidth / base.w, canvas.clientHeight / base.h) : 1;
  const redraw = () => {
    const dpr = window.devicePixelRatio || 1, k = scale() * dpr;
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    ctx.setTransform(k, 0, 0, k, 0, 0);
    drawAll(ctx);
  };
  new ResizeObserver(redraw).observe(canvas);

  const showState = () => {
    form.classList.toggle("has-ink", strokes.length > 0);
    undoBtn.disabled = clearBtn.disabled = !strokes.length;
  };

  /* ---------- Pen ---------- */
  const addPoint = e => {
    const r = canvas.getBoundingClientRect(), k = scale(), last = stroke.points.at(-1);
    const p = { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k, at: e.timeStamp };
    const moved = last ? Math.hypot(p.x - last.x, p.y - last.y) : 0;
    if (last && moved < .8) return;
    // ink: a stylus reports its pressure; mouse and finger get thinner the faster they move
    let factor = 1;
    if (e.pointerType === "pen" && e.pressure) factor = .4 + e.pressure * 1.3;
    else if (last) factor = PEN.thick - (PEN.thick - PEN.thin) * Math.min(1, moved / Math.max(1, p.at - last.at) / PEN.fast);
    const w = PEN.width * factor;
    p.w = last ? last.w + (w - last.w) * .3 : w;
    stroke.points.push(p);
    drawPiece(ctx, stroke, stroke.points.length - 1);
  };
  canvas.addEventListener("pointerdown", e => {
    if (e.button || !e.isPrimary) return;
    e.preventDefault();
    document.activeElement.blur(); // closes the keyboard on phones
    canvas.setPointerCapture(e.pointerId);
    if (!strokes.length) { base = { w: canvas.clientWidth, h: canvas.clientHeight }; redraw(); }
    stroke = { colour: ink, points: [] };
    strokes.push(stroke);
    addPoint(e);
    showState();
    status.textContent = "";
  });
  canvas.addEventListener("pointermove", e => {
    if (!stroke || !e.isPrimary) return;
    const all = e.getCoalescedEvents?.() || [];
    (all.length ? all : [e]).forEach(addPoint);
  });
  const lift = e => {
    if (!stroke || !e.isPrimary) return;
    drawEnd(ctx, stroke);
    stroke = null;
  };
  canvas.addEventListener("pointerup", lift);
  canvas.addEventListener("pointercancel", lift);

  /* ---------- Tools ---------- */
  inks.forEach(btn => btn.addEventListener("click", () => {
    ink = colour(btn.dataset.ink);
    document.documentElement.style.setProperty("--pen", ink); // the cursor takes the colour of the pen
    inks.forEach(b => b.setAttribute("aria-pressed", String(b === btn)));
  }));
  const undo = () => { strokes.pop(); redraw(); showState(); };
  undoBtn.addEventListener("click", undo);
  clearBtn.addEventListener("click", () => { strokes = []; redraw(); showState(); });
  addEventListener("keydown", e => {
    if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.key.toLowerCase() !== "z") return;
    if (stroke || !strokes.length || isTyping() || e.target.closest("input, textarea")) return;
    e.preventDefault();
    undo();
  });
  modeBtn.addEventListener("click", () => {
    const typing = form.classList.toggle("is-typing");
    typed.inert = !typing;                   // the pen then draws right over the words
    typed.hidden = !typing && !typed.value;  // no "Dear Pink Room," while drawing on an empty card
    modeBtn.textContent = typing ? "Draw" : "Type";
    if (typing) typed.focus();
    else typed.scrollTop = 0;
  });

  /* ---------- Sending ---------- */
  // the typed words, wrapped and placed as in the text field
  const drawWords = c => {
    const css = getComputedStyle(typed), pad = parseFloat(css.paddingLeft), line = parseFloat(css.lineHeight);
    c.font = `${css.fontSize} ${css.fontFamily}`;
    c.fillStyle = css.color;
    const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = c.measureText("x");
    const fits = text => c.measureText(text.trimEnd()).width <= canvas.clientWidth - 2 * pad;
    const lines = typed.value.split("\n").flatMap(paragraph => {
      const rows = [""];
      const add = part => fits(rows.at(-1) + part) ? rows.push(rows.pop() + part) : rows.push(part);
      paragraph.split(/(?<=\s)/).forEach(word => {
        if (fits(word)) return add(word);
        if (rows.at(-1)) rows.push(""); // a word longer than a line starts on its own line
        [...word].forEach(add);
      });
      return rows;
    });
    lines.forEach((text, i) => c.fillText(text, pad, pad + i * line + (line - up - down) / 2 + up));
  };
  const picture = () => { // the whole note as a PNG, on the colour of the card
    const c = document.createElement("canvas"), g = c.getContext("2d");
    const w = canvas.clientWidth, h = canvas.clientHeight, k = Math.max(2, 1600 / w);
    c.width = Math.round(w * k); c.height = Math.round(h * k);
    g.fillStyle = colour("--card"); g.fillRect(0, 0, c.width, c.height);
    g.scale(k, k);
    drawWords(g);
    g.scale(scale(), scale());
    drawAll(g);
    return new Promise(done => c.toBlob(done, "image/png"));
  };

  // one problem at a time, in words, with the cursor already in the right field
  const problem = () => {
    const { name, email } = form.elements;
    [name, email].forEach(f => f.setAttribute("aria-invalid", String(!f.validity.valid || !f.value.trim())));
    if (!strokes.length && !typed.value.trim()) return ["The card is still empty. Write or draw something first.", isTyping() ? typed : null];
    if (!name.value.trim()) return ["Who is the note from? Please add your name.", name];
    if (!email.value.trim() || !email.validity.valid) return ["Please add an email address, so we can answer you.", email];
    return null;
  };

  const { endpoint, email: address } = window.PR_NOTE;
  const post = async data => {
    const res = await fetch(endpoint, { method: "POST", body: data, headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(`note not accepted: ${res.status}`);
    form.classList.add("is-sent");
    form.inert = true;
    status.textContent = "Thank you. Your note is on its way to us.";
    setTimeout(() => status.scrollIntoView({ block: "nearest", behavior: "smooth" }), 1800); // when the card has left, see style.css
  };
  // no endpoint yet: the picture is saved and the visitor's mail program opens
  const byMail = data => {
    const note = data.get("note");
    if (note) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(note); a.download = note.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    }
    const from = [data.get("name"), data.get("company")].filter(Boolean).join(", ");
    const body = `${data.get("message")}${note ? `\n\n(Please attach ${note.name} from your downloads.)` : ""}\n\n${from}\n${data.get("email")}`;
    location.href = `mailto:${address}?subject=${encodeURIComponent(`A note from ${from}`)}&body=${encodeURIComponent(body)}`;
    status.textContent = note
      ? `Almost there: your note was saved as ${note.name}. Please attach it to the email that just opened and send it to ${address}.`
      : `Almost there: please send the email that just opened to ${address}.`;
  };

  form.addEventListener("submit", async e => {
    e.preventDefault();
    const wrong = problem();
    if (wrong) { status.textContent = wrong[0]; wrong[1]?.focus(); return; }
    sendBtn.disabled = true;
    status.textContent = "";
    try {
      const data = new FormData(form);
      if (strokes.length) data.append("note", await picture(), "pink-room-note.png"); // typed words also go along as text
      await (endpoint ? post(data) : byMail(data));
    } catch (err) {
      console.warn(err);
      status.textContent = `That did not work. Please try again, or write to ${address}.`;
    }
    sendBtn.disabled = false;
  });
  form.addEventListener("input", e => e.target.removeAttribute("aria-invalid"));

  $("[data-today]").textContent = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Vienna" }).format(new Date()).replaceAll("/", ".");
})();
