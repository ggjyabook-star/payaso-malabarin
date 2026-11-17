(() => {
  const WA = "525539097332";
  const PAQ = {
    "1": { name: "Paquete 1", price: "$1,200", dep: "$360", detail: "50 min de show" },
    "2": { name: "Paquete 2", price: "$1,500", dep: "$450", detail: "60 min + audio" },
    "3": { name: "Paquete 3", price: "$2,000", dep: "$600", detail: "60 min + malabares + personaje" },
    "4": { name: "Paquete 4", price: "$2,800", dep: "$840", detail: "show de gala + magia + maquillaje" },
    bs1: { name: "Baby shower 1", price: "$2,100", dep: "$630", detail: "1 h 30 min + 10 regalos", event: "Baby shower" },
    bs2: { name: "Baby shower 2", price: "$2,800", dep: "$840", detail: "1 h 30 min + 15 regalos + bocina", event: "Baby shower" },
  };
  const withChar = (p) => p === "3" || p === "4";

  const form = document.getElementById("form");
  const charpick = document.getElementById("charpick");
  const summary = document.getElementById("summary");
  const price = document.getElementById("price");
  const fecha = document.getElementById("fecha");
  const dock = document.getElementById("dock");
  const deposit = document.getElementById("deposit");
  const comprobante = document.getElementById("comprobante");

  document.getElementById("year").textContent = new Date().getFullYear();

  // No fechas pasadas
  const t = new Date();
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  fecha.min = iso(t);

  const val = (n) => (form.elements[n]?.value || "").trim();
  const checked = (n) => form.querySelector(`input[name="${n}"]:checked`)?.value || "";

  const fmtFecha = (v) => {
    if (!v) return "";
    const [y, m, d] = v.split("-").map(Number);
    const s = new Date(y, m - 1, d).toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    return s.charAt(0).toUpperCase() + s.slice(1);
  };
  const fmtHora = (v) => {
    if (!v) return "";
    const [h, m] = v.split(":").map(Number);
    const ap = h >= 12 ? "pm" : "am";
    return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${ap}`;
  };

  function update() {
    const p = checked("paquete");
    charpick.hidden = !withChar(p);
    if (!p) { summary.textContent = "Elige un paquete para empezar."; price.textContent = "—"; deposit.textContent = ""; return; }
    const parts = [PAQ[p].name];
    if (withChar(p)) { const c = checked("personaje"); parts.push(c === "Lo decido después" ? "personaje por elegir" : `con ${c}`); }
    if (!PAQ[p].event) parts.push(val("evento").toLowerCase());
    const f = val("fecha");
    if (f) parts.push(fmtFecha(f).replace(/ de \d{4}$/, ""));
    summary.textContent = parts.join(" · ");
    price.textContent = PAQ[p].price;
    deposit.textContent = `Anticipo 30%: ${PAQ[p].dep}`;
  }

  function pickPackage(p, char) {
    const r = form.querySelector(`input[name="paquete"][value="${p}"]`);
    if (r) r.checked = true;
    if (PAQ[p]?.event) form.elements.evento.value = PAQ[p].event;
    else if (form.elements.evento.value === "Baby shower") form.elements.evento.value = "Cumpleaños";
    if (char) { const c = form.querySelector(`input[name="personaje"][value="${char}"]`); if (c) c.checked = true; }
    form.querySelector(".field--full").classList.remove("invalid");
    update();
    document.getElementById("agenda").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  document.querySelectorAll("[data-pick]").forEach((b) => b.addEventListener("click", () => pickPackage(b.dataset.pick)));
  // Si eligen un paquete de baby shower en el formulario, el evento se ajusta solo
  form.querySelectorAll('input[name="paquete"]').forEach((r) => r.addEventListener("change", () => {
    if (PAQ[r.value]?.event) form.elements.evento.value = PAQ[r.value].event;
    else if (form.elements.evento.value === "Baby shower") form.elements.evento.value = "Cumpleaños";
  }));

  form.addEventListener("input", (e) => {
    const f = e.target.closest(".field");
    if (f && f.classList.contains("invalid") && (e.target.value || e.target.checked)) f.classList.remove("invalid");
    update();
  });
  form.addEventListener("change", update);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const req = [
      ["paquete", () => !!checked("paquete"), form.querySelector('[data-err="paquete"]').closest(".field")],
      ["fecha", () => !!val("fecha"), fecha.closest(".field")],
      ["lugar", () => !!val("lugar"), form.elements.lugar.closest(".field")],
      ["nombre", () => !!val("nombre"), form.elements.nombre.closest(".field")],
    ];
    let first = null;
    req.forEach(([, ok, el]) => { const good = ok(); el.classList.toggle("invalid", !good); if (!good && !first) first = el; });
    if (first) { first.scrollIntoView({ block: "center", behavior: "smooth" }); (first.querySelector("input"))?.focus({ preventScroll: true }); return; }

    const p = checked("paquete");
    const lines = [
      "¡Hola Malabarín! 🤡 Quiero agendar un show:",
      "",
      `🎈 *${PAQ[p].name}* (${PAQ[p].price}) – ${PAQ[p].detail}`,
    ];
    if (withChar(p)) lines.push(`🦁 Personaje: ${checked("personaje")}`);
    lines.push(`🎉 Evento: ${val("evento")}`);
    if (val("festejado")) lines.push(`🎂 Festejado(a): ${val("festejado")}`);
    lines.push(`📅 Fecha: ${fmtFecha(val("fecha"))}`);
    if (val("hora")) lines.push(`⏰ Hora: ${fmtHora(val("hora"))}`);
    lines.push(`📍 Lugar: ${val("lugar")}`);
    if (val("ninos")) lines.push(`👧👦 Niños aprox.: ${val("ninos")}`);
    if (val("notas")) lines.push(`📝 Comentarios: ${val("notas")}`);
    lines.push("", `💳 Anticipo para apartar (30%): ${PAQ[p].dep}`);
    lines.push("", `Mi nombre es ${val("nombre")}. ¿Tienen disponible esa fecha? En cuanto me confirmen, deposito el anticipo y les mando mi comprobante.`);

    // El botón de comprobante ya lleva su paquete y fecha
    const comp = `Hola Malabarín, te envío el comprobante de mi anticipo de ${PAQ[p].dep} (${PAQ[p].name}) para el ${fmtFecha(val("fecha"))}. A nombre de ${val("nombre")}. 🧾`;
    comprobante.href = `https://wa.me/${WA}?text=${encodeURIComponent(comp)}`;

    const url = `https://wa.me/${WA}?text=${encodeURIComponent(lines.join("\n"))}`;
    const w = window.open(url, "_blank");
    if (w) w.opener = null; else location.href = url;
  });

  // Copiar la CLABE
  document.querySelectorAll("[data-copy]").forEach((b) => b.addEventListener("click", async () => {
    const txt = b.dataset.copy;
    let ok = false;
    try { await navigator.clipboard.writeText(txt); ok = true; } catch (e) {
      const ta = Object.assign(document.createElement("textarea"), { value: txt });
      document.body.append(ta); ta.select();
      try { ok = document.execCommand("copy"); } catch (e2) {}
      ta.remove();
    }
    b.textContent = ok ? "¡Copiada!" : "Cópiala a mano";
    b.classList.toggle("ok", ok);
    setTimeout(() => { b.textContent = "Copiar"; b.classList.remove("ok"); }, 2200);
  }));

  // Solo un video a la vez
  const vids = document.querySelectorAll(".reel video");
  vids.forEach((v) => v.addEventListener("play", () => vids.forEach((o) => o !== v && o.pause())));

  // Ocultar el botón flotante cuando la agenda está a la vista
  // (también mientras se ve el inicio, que ya tiene sus propios botones)
  if ("IntersectionObserver" in window && dock) {
    const seen = new Set();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => (en.isIntersecting ? seen.add(en.target) : seen.delete(en.target)));
      dock.classList.toggle("is-hidden", seen.size > 0);
    }, { threshold: 0.05 });
    io.observe(document.querySelector(".hero__cta"));
    io.observe(document.getElementById("agenda"));
  }

  update();
})();
