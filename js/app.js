/* Aplicación: router por hash + vistas (inicio, encuesta, resultados, creador). */

/* ---------- utilidades ---------- */

function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k === "class") el.className = v;
    else if (k === "style" && typeof v === "object") for (const [p, val] of Object.entries(v)) el.style.setProperty(p, val);
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, "");
    else el.setAttribute(k, v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

const app = document.getElementById("app");
const OTHER = "Otro";

const allQuestions = (survey) => survey.sections.flatMap((s) => s.questions);

function isEmpty(v) {
  return v == null || v === "" || v === false || (Array.isArray(v) && v.length === 0);
}

function isVisible(q, answers) {
  if (!q.showIf) return true;
  const a = answers[q.showIf.q];
  if (isEmpty(a)) return false;
  const values = Array.isArray(a) ? a : [a];
  return values.some((v) => q.showIf.in.includes(v));
}

function download(filename, text, type = "application/json") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = h("a", { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function toast(msg) {
  const t = h("div", { class: "toast", role: "status" }, msg);
  document.body.append(t);
  setTimeout(() => t.classList.add("show"), 10);
  setTimeout(() => {
    t.classList.remove("show");
    setTimeout(() => t.remove(), 300);
  }, 2600);
}

function slugify(text) {
  return (
    text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "encuesta"
  );
}

function setAccent(color) {
  document.documentElement.style.setProperty("--accent", color || "#2563eb");
}

/* ---------- router ---------- */

function route() {
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  window.scrollTo(0, 0);
  app.replaceChildren();
  setAccent();
  const [view, id] = parts;
  if (view === "s" && id) return viewSurvey(id);
  if (view === "r" && id) return viewResults(id);
  if (view === "crear") return viewBuilder(id);
  return viewHome();
}
window.addEventListener("hashchange", route);
window.addEventListener("DOMContentLoaded", route);

/* ---------- inicio ---------- */

function viewHome() {
  document.title = "IU · Formularios y encuestas";
  const surveys = Store.allSurveys();

  app.append(
    h(
      "header",
      { class: "hero" },
      h("p", { class: "eyebrow" }, "IU · Interfaz de encuestas"),
      h("h1", {}, "Crea, rellena y analiza formularios"),
      h(
        "p",
        { class: "lead" },
        "Una herramienta ligera para encuestas de satisfacción y formularios de inscripción. " +
          "Sin servidor, sin dependencias: abre el HTML y funciona."
      ),
      h("div", { class: "row" }, h("a", { class: "btn primary", href: "#/crear" }, "+ Crear formulario"))
    ),
    h(
      "section",
      { class: "grid" },
      surveys.map((s) => {
        const n = Store.responses(s.id).length;
        const count = allQuestions(s).length;
        return h(
          "article",
          { class: "card", style: { "--card-accent": s.accent || "#2563eb" } },
          h("span", { class: "tag" }, s.category || "Personalizado"),
          h("h2", {}, s.title),
          h("p", { class: "muted" }, s.description || ""),
          h("p", { class: "meta" }, `${count} preguntas · ${n} respuesta${n === 1 ? "" : "s"}`),
          h(
            "div",
            { class: "row" },
            h("a", { class: "btn primary", href: `#/s/${s.id}` }, "Responder"),
            h("a", { class: "btn", href: `#/r/${s.id}` }, "Resultados"),
            h("a", { class: "btn ghost", href: `#/crear/${s.id}` }, s.builtin ? "Duplicar" : "Editar")
          )
        );
      })
    )
  );
}

/* ---------- formulario ---------- */

function renderQuestion(q) {
  const name = `q_${q.id}`;
  const req = q.required ? h("span", { class: "req", "aria-hidden": "true" }, " *") : null;
  const wrap = h("div", { class: "question", "data-qid": q.id });
  const labelId = `${name}_label`;

  const otherInput = () =>
    h("input", {
      type: "text",
      class: "other-text",
      name: `${name}_other`,
      placeholder: "Especifica…",
      "aria-label": `${q.label} — otro`,
    });

  let control;
  switch (q.type) {
    case "textarea":
      control = h("textarea", { id: name, name, rows: 4, "aria-labelledby": labelId });
      break;
    case "text":
    case "email":
    case "date":
      control = h("input", { id: name, name, type: q.type, "aria-labelledby": labelId, autocomplete: q.type === "email" ? "email" : "off" });
      break;
    case "number":
      control = h("input", { id: name, name, type: "number", min: q.min, max: q.max, inputmode: "numeric", "aria-labelledby": labelId });
      break;
    case "select":
      control = h(
        "select",
        { id: name, name, "aria-labelledby": labelId },
        h("option", { value: "" }, "Selecciona…"),
        q.options.map((o) => h("option", { value: o }, o))
      );
      break;
    case "single":
    case "multiple": {
      const type = q.type === "single" ? "radio" : "checkbox";
      const opts = [...q.options, ...(q.other ? [OTHER] : [])];
      control = h(
        "div",
        { class: "options", role: type === "radio" ? "radiogroup" : "group", "aria-labelledby": labelId },
        opts.map((o) =>
          h(
            "label",
            { class: "option" },
            h("input", { type, name, value: o }),
            h("span", {}, o),
            o === OTHER ? otherInput() : null
          )
        )
      );
      break;
    }
    case "scale": {
      const nums = [];
      for (let i = q.min ?? 1; i <= (q.max ?? 5); i++) nums.push(i);
      control = h(
        "div",
        { class: "scale-wrap" },
        h(
          "div",
          { class: "scale", role: "radiogroup", "aria-labelledby": labelId },
          nums.map((n) => h("label", { class: "scale-item" }, h("input", { type: "radio", name, value: n }), h("span", {}, n)))
        ),
        h("div", { class: "scale-labels" }, h("span", {}, q.minLabel || ""), h("span", {}, q.maxLabel || ""))
      );
      break;
    }
    case "consent":
      control = h("label", { class: "option consent" }, h("input", { type: "checkbox", name, value: "sí" }), h("span", { id: labelId }, q.label, req));
      wrap.append(control, h("p", { class: "error", "aria-live": "polite" }));
      return wrap;
    default:
      control = h("input", { id: name, name, type: "text" });
  }

  wrap.append(
    ...[
      h("label", { class: "q-label", id: labelId, for: ["single", "multiple", "scale"].includes(q.type) ? null : name }, q.label, req),
      q.help ? h("p", { class: "help" }, q.help) : null,
      control,
      h("p", { class: "error", "aria-live": "polite" }),
    ].filter(Boolean)
  );
  return wrap;
}

function readAnswer(form, q) {
  const name = `q_${q.id}`;
  const otherText = () => (form.elements[`${name}_other`]?.value || "").trim();
  switch (q.type) {
    case "single": {
      const c = form.querySelector(`input[name="${name}"]:checked`);
      if (!c) return "";
      return c.value === OTHER && otherText() ? `${OTHER}: ${otherText()}` : c.value;
    }
    case "multiple":
      return [...form.querySelectorAll(`input[name="${name}"]:checked`)].map((c) =>
        c.value === OTHER && otherText() ? `${OTHER}: ${otherText()}` : c.value
      );
    case "scale": {
      const c = form.querySelector(`input[name="${name}"]:checked`);
      return c ? Number(c.value) : "";
    }
    case "number": {
      const v = form.elements[name].value;
      return v === "" ? "" : Number(v);
    }
    case "consent":
      return form.elements[name].checked;
    default:
      return (form.elements[name]?.value || "").trim();
  }
}

function validate(q, value) {
  if (q.required && isEmpty(value)) return q.type === "consent" ? "Debes aceptar para continuar." : "Esta pregunta es obligatoria.";
  if (isEmpty(value)) return "";
  if (q.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Introduce un correo válido.";
  if (q.type === "number") {
    if (Number.isNaN(value)) return "Introduce un número.";
    if (q.min != null && value < q.min) return `El mínimo es ${q.min}.`;
    if (q.max != null && value > q.max) return `El máximo es ${q.max}.`;
  }
  if (q.max_select && Array.isArray(value) && value.length > q.max_select) return `Elige como máximo ${q.max_select}.`;
  if (Array.isArray(value) && value.includes(OTHER)) return "Especifica la opción «Otro».";
  if (value === OTHER) return "Especifica la opción «Otro».";
  return "";
}

function viewSurvey(id) {
  const survey = Store.getSurvey(id);
  if (!survey) return notFound();
  document.title = `${survey.title} · IU`;
  setAccent(survey.accent);

  let step = 0;
  const total = survey.sections.length;
  const form = h("form", { class: "survey", novalidate: true });
  const progress = h("div", { class: "progress-bar" });
  const stepLabel = h("p", { class: "step-label" });

  const sectionEls = survey.sections.map((s, i) =>
    h("fieldset", { class: "section", hidden: i !== 0 }, h("legend", {}, s.title), s.questions.map(renderQuestion))
  );

  const btnBack = h("button", { type: "button", class: "btn" }, "← Anterior");
  const btnNext = h("button", { type: "button", class: "btn primary" }, "Siguiente →");
  const btnSend = h("button", { type: "submit", class: "btn primary" }, "Enviar respuestas");

  form.append(...sectionEls, h("div", { class: "row nav" }, btnBack, h("span", { class: "spacer" }), btnNext, btnSend));

  const currentAnswers = () => {
    const out = {};
    for (const q of allQuestions(survey)) out[q.id] = readAnswer(form, q);
    return out;
  };

  const refreshVisibility = () => {
    const answers = currentAnswers();
    for (const q of allQuestions(survey)) {
      const el = form.querySelector(`[data-qid="${q.id}"]`);
      el.hidden = !isVisible(q, answers);
    }
  };

  const update = () => {
    sectionEls.forEach((el, i) => (el.hidden = i !== step));
    btnBack.hidden = step === 0;
    btnNext.hidden = step === total - 1;
    btnSend.hidden = step !== total - 1;
    progress.style.width = `${((step + 1) / total) * 100}%`;
    stepLabel.textContent = `Paso ${step + 1} de ${total} · ${survey.sections[step].title}`;
    refreshVisibility();
  };

  const validateStep = (sectionIndex) => {
    const answers = currentAnswers();
    let firstBad = null;
    for (const q of survey.sections[sectionIndex].questions) {
      const el = form.querySelector(`[data-qid="${q.id}"]`);
      const msg = isVisible(q, answers) ? validate(q, answers[q.id]) : "";
      el.querySelector(".error").textContent = msg;
      el.classList.toggle("invalid", !!msg);
      if (msg && !firstBad) firstBad = el;
    }
    if (firstBad) {
      firstBad.scrollIntoView({ behavior: "smooth", block: "center" });
      firstBad.querySelector("input, select, textarea")?.focus({ preventScroll: true });
      return false;
    }
    return true;
  };

  form.addEventListener("change", (e) => {
    // al escribir en "Otro" se marca la opción automáticamente
    if (e.target.classList.contains("other-text") && e.target.value) {
      const opt = e.target.closest(".option").querySelector("input[type=radio], input[type=checkbox]");
      opt.checked = true;
    }
    refreshVisibility();
    const qEl = e.target.closest(".question");
    if (qEl?.classList.contains("invalid")) {
      qEl.classList.remove("invalid");
      qEl.querySelector(".error").textContent = "";
    }
  });
  form.addEventListener("input", (e) => {
    if (e.target.classList.contains("other-text") && e.target.value) {
      e.target.closest(".option").querySelector("input[type=radio], input[type=checkbox]").checked = true;
    }
  });

  btnNext.addEventListener("click", () => {
    if (!validateStep(step)) return;
    step++;
    update();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  btnBack.addEventListener("click", () => {
    step--;
    update();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!validateStep(step)) return;
    const raw = currentAnswers();
    const answers = {};
    for (const q of allQuestions(survey)) if (isVisible(q, raw) && !isEmpty(raw[q.id])) answers[q.id] = raw[q.id];

    Store.addResponse(survey.id, answers);
    btnSend.disabled = true;

    let remoteMsg = "";
    if (CONFIG.SUBMIT_URL) {
      try {
        const res = await fetch(CONFIG.SUBMIT_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ surveyId: survey.id, surveyTitle: survey.title, submittedAt: new Date().toISOString(), answers }),
        });
        if (!res.ok) throw new Error(res.status);
      } catch {
        remoteMsg = "No se pudo enviar al servidor; la respuesta se ha guardado en este navegador.";
      }
    }
    thanks(survey, remoteMsg);
  });

  app.append(
    h("a", { class: "back", href: "#/" }, "← Todas las encuestas"),
    h(
      "header",
      { class: "survey-head" },
      h("span", { class: "tag" }, survey.category || "Personalizado"),
      h("h1", {}, survey.title),
      survey.description ? h("p", { class: "lead" }, survey.description) : null,
      h("div", { class: "progress" }, progress),
      stepLabel
    ),
    form
  );
  update();
}

function thanks(survey, warning) {
  app.replaceChildren(
    h(
      "section",
      { class: "thanks" },
      h("div", { class: "check", "aria-hidden": "true" }, "✓"),
      h("h1", {}, "¡Gracias por responder!"),
      h("p", { class: "lead" }, "Tu respuesta se ha registrado correctamente."),
      warning ? h("p", { class: "warn" }, warning) : null,
      h(
        "div",
        { class: "row center" },
        h("a", { class: "btn", href: "#/" }, "Volver al inicio"),
        h("a", { class: "btn", href: `#/r/${survey.id}` }, "Ver resultados"),
        h("button", { class: "btn primary", onclick: () => route() }, "Responder otra vez")
      )
    )
  );
  window.scrollTo(0, 0);
}

/* ---------- resultados ---------- */

function bar(label, count, base, extra = "") {
  const pct = base ? Math.round((count / base) * 100) : 0;
  return h(
    "div",
    { class: "bar-row" },
    h("span", { class: "bar-label", title: label }, label),
    h("span", { class: "bar-track" }, h("span", { class: "bar-fill", style: { width: `${pct}%` } })),
    h("span", { class: "bar-value" }, `${count} · ${pct}%${extra}`)
  );
}

function summarize(q, responses) {
  const values = responses.map((r) => r.answers[q.id]).filter((v) => !isEmpty(v));
  const n = values.length;
  const box = h(
    "article",
    { class: "result" },
    h("h3", {}, q.label),
    h("p", { class: "meta" }, `${n} respuesta${n === 1 ? "" : "s"}${q.showIf ? " · pregunta condicional" : ""}`)
  );
  if (!n) return box.append(h("p", { class: "muted" }, "Sin datos todavía.")), box;

  const norm = (v) => (typeof v === "string" && v.startsWith(`${OTHER}: `) ? OTHER : v);

  if (["single", "select", "multiple"].includes(q.type)) {
    const counts = new Map([...(q.options || []), ...(q.other ? [OTHER] : [])].map((o) => [o, 0]));
    for (const v of values) for (const item of [].concat(v)) counts.set(norm(item), (counts.get(norm(item)) || 0) + 1);
    const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    box.append(...sorted.map(([label, c]) => bar(label, c, n)));
    if (q.type === "multiple") box.append(h("p", { class: "help" }, "Porcentaje sobre personas que respondieron (se podían marcar varias)."));
    const others = values.flat().filter((v) => typeof v === "string" && v.startsWith(`${OTHER}: `));
    if (others.length)
      box.append(h("details", {}, h("summary", {}, `Ver respuestas «Otro» (${others.length})`), h("ul", {}, others.map((o) => h("li", {}, o.slice(OTHER.length + 2))))));
  } else if (q.type === "scale" || q.type === "number") {
    const nums = values.map(Number).sort((a, b) => a - b);
    const avg = nums.reduce((a, b) => a + b, 0) / n;
    const median = n % 2 ? nums[(n - 1) / 2] : (nums[n / 2 - 1] + nums[n / 2]) / 2;
    box.append(
      h(
        "div",
        { class: "stats" },
        h("div", {}, h("strong", {}, avg.toFixed(1)), h("span", {}, "media")),
        h("div", {}, h("strong", {}, median), h("span", {}, "mediana")),
        h("div", {}, h("strong", {}, nums[0]), h("span", {}, "mínimo")),
        h("div", {}, h("strong", {}, nums[n - 1]), h("span", {}, "máximo"))
      )
    );
    if (q.type === "scale") {
      for (let i = q.min ?? 1; i <= (q.max ?? 5); i++) {
        const label = i === (q.min ?? 1) && q.minLabel ? `${i} · ${q.minLabel}` : i === (q.max ?? 5) && q.maxLabel ? `${i} · ${q.maxLabel}` : String(i);
        box.append(bar(label, nums.filter((x) => x === i).length, n));
      }
    }
  } else if (q.type === "consent") {
    box.append(bar("Aceptado", values.filter(Boolean).length, responses.length));
  } else {
    const list = values.slice(-30).reverse();
    box.append(h("ul", { class: "answers" }, list.map((v) => h("li", {}, String(v)))));
    if (n > list.length) box.append(h("p", { class: "help" }, `Mostrando las ${list.length} más recientes.`));
  }
  return box;
}

function toCSV(survey, responses) {
  const qs = allQuestions(survey);
  const esc = (v) => {
    const s = Array.isArray(v) ? v.join(" | ") : v === true ? "sí" : v === false ? "no" : v ?? "";
    return /[",\n;]/.test(String(s)) ? `"${String(s).replace(/"/g, '""')}"` : String(s);
  };
  const rows = [["fecha", ...qs.map((q) => q.id)].join(",")];
  for (const r of responses) rows.push([r.at, ...qs.map((q) => r.answers[q.id])].map(esc).join(","));
  return "﻿" + rows.join("\n");
}

/* Genera respuestas aleatorias coherentes (respetando las condiciones) para probar la vista de resultados. */
function fakeResponse(survey) {
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const answers = {};
  for (const q of allQuestions(survey)) {
    if (!isVisible(q, answers)) continue;
    if (!q.required && Math.random() < 0.25) continue;
    switch (q.type) {
      case "single":
      case "select":
        answers[q.id] = pick(q.options);
        break;
      case "multiple": {
        const k = 1 + Math.floor(Math.random() * Math.min(q.max_select || 3, q.options.length));
        answers[q.id] = [...q.options].sort(() => Math.random() - 0.5).slice(0, k);
        break;
      }
      case "scale": {
        const min = q.min ?? 1;
        const max = q.max ?? 5;
        answers[q.id] = Math.min(max, Math.max(min, Math.round(min + (max - min) * (Math.random() + Math.random()) / 2)));
        break;
      }
      case "number":
        answers[q.id] = Math.round(Math.random() * Math.min(q.max ?? 100, 60));
        break;
      case "consent":
        answers[q.id] = true;
        break;
      case "email":
        answers[q.id] = `persona${Math.floor(Math.random() * 1000)}@ejemplo.com`;
        break;
      case "date":
        answers[q.id] = new Date(Date.now() - Math.random() * 3e10).toISOString().slice(0, 10);
        break;
      default:
        if (q.required) answers[q.id] = pick(["Respuesta de prueba", "Texto de ejemplo", "Ejemplo"]);
    }
  }
  return { at: new Date(Date.now() - Math.random() * 1e9).toISOString(), answers };
}

function viewResults(id) {
  const survey = Store.getSurvey(id);
  if (!survey) return notFound();
  document.title = `Resultados · ${survey.title}`;
  setAccent(survey.accent);
  const responses = Store.responses(id);

  const fileInput = h("input", {
    type: "file",
    accept: "application/json",
    hidden: true,
    onchange: async (e) => {
      try {
        const data = JSON.parse(await e.target.files[0].text());
        if (!Array.isArray(data)) throw new Error();
        Store.importResponses(id, data.filter((r) => r && r.answers));
        toast(`Importadas ${data.length} respuestas`);
        route();
      } catch {
        toast("El archivo no tiene un formato válido");
      }
    },
  });

  app.append(
    h("a", { class: "back", href: "#/" }, "← Todas las encuestas"),
    h(
      "header",
      { class: "survey-head" },
      h("span", { class: "tag" }, "Resultados"),
      h("h1", {}, survey.title),
      h("p", { class: "lead" }, `${responses.length} respuesta${responses.length === 1 ? "" : "s"} guardada${responses.length === 1 ? "" : "s"} en este navegador.`),
      h(
        "div",
        { class: "row" },
        h("a", { class: "btn primary", href: `#/s/${id}` }, "Responder"),
        h("button", { class: "btn", disabled: !responses.length, onclick: () => download(`${id}-respuestas.csv`, toCSV(survey, responses), "text/csv;charset=utf-8") }, "Exportar CSV"),
        h("button", { class: "btn", disabled: !responses.length, onclick: () => download(`${id}-respuestas.json`, JSON.stringify(responses, null, 2)) }, "Exportar JSON"),
        h("button", { class: "btn", onclick: () => fileInput.click() }, "Importar JSON"),
        h(
          "button",
          {
            class: "btn ghost",
            onclick: () => {
              Store.importResponses(id, Array.from({ length: 40 }, () => fakeResponse(survey)));
              toast("Añadidas 40 respuestas de prueba");
              route();
            },
          },
          "Añadir 40 de prueba"
        ),
        h(
          "button",
          {
            class: "btn danger",
            disabled: !responses.length,
            onclick: () => {
              if (confirm("¿Borrar todas las respuestas de esta encuesta en este navegador?")) {
                Store.clearResponses(id);
                route();
              }
            },
          },
          "Borrar respuestas"
        ),
        fileInput
      )
    ),
    ...survey.sections.map((s) => h("section", { class: "results" }, h("h2", {}, s.title), s.questions.map((q) => summarize(q, responses))))
  );
}

/* ---------- creador ---------- */

const TYPE_LABELS = {
  section: "— Nueva sección —",
  text: "Texto corto",
  textarea: "Texto largo",
  email: "Correo electrónico",
  number: "Número",
  date: "Fecha",
  single: "Opción única",
  multiple: "Opción múltiple",
  select: "Desplegable",
  scale: "Escala",
  consent: "Casilla de consentimiento",
};
const HAS_OPTIONS = ["single", "multiple", "select"];

function viewBuilder(id) {
  const source = id ? Store.getSurvey(id) : null;
  if (id && !source) return notFound();
  const editing = source && !source.builtin;
  document.title = `${editing ? "Editar" : "Crear"} formulario · IU`;

  // Modelo plano: las secciones se representan con elementos { type: "section", label }
  const model = {
    title: source ? (editing ? source.title : `${source.title} (copia)`) : "",
    description: source?.description || "",
    category: source?.category || "Personalizado",
    accent: source?.accent || "#0ea5e9",
    items: source
      ? source.sections.flatMap((s) => [{ type: "section", label: s.title }, ...s.questions.map((q) => ({ ...q, options: q.options ? [...q.options] : undefined }))])
      : [
          { type: "section", label: "Preguntas" },
          { id: "valoracion", type: "scale", label: "¿Cómo valorarías tu experiencia?", min: 1, max: 5, minLabel: "Muy mala", maxLabel: "Excelente", required: true },
          { id: "comentarios", type: "textarea", label: "¿Qué podríamos mejorar?" },
        ],
  };

  const list = h("div", { class: "builder-list" });

  const field = (label, input) => h("label", { class: "field" }, h("span", {}, label), input);

  const renderItems = () => {
    list.replaceChildren(
      ...model.items.map((item, i) => {
        const move = (d) => {
          const j = i + d;
          if (j < 0 || j >= model.items.length) return;
          [model.items[i], model.items[j]] = [model.items[j], model.items[i]];
          renderItems();
        };
        const tools = h(
          "div",
          { class: "item-tools" },
          h("button", { type: "button", class: "icon", title: "Subir", "aria-label": "Subir", onclick: () => move(-1) }, "↑"),
          h("button", { type: "button", class: "icon", title: "Bajar", "aria-label": "Bajar", onclick: () => move(1) }, "↓"),
          h("button", { type: "button", class: "icon", title: "Eliminar", "aria-label": "Eliminar", onclick: () => (model.items.splice(i, 1), renderItems()) }, "✕")
        );

        const typeSel = h(
          "select",
          {
            onchange: (e) => {
              item.type = e.target.value;
              if (HAS_OPTIONS.includes(item.type) && !item.options?.length) item.options = ["Opción 1", "Opción 2"];
              if (item.type === "scale") Object.assign(item, { min: item.min ?? 1, max: item.max ?? 5 });
              renderItems();
            },
          },
          Object.entries(TYPE_LABELS).map(([v, l]) => h("option", { value: v, selected: v === item.type }, l))
        );

        const label = h("input", { type: "text", value: item.label || "", placeholder: item.type === "section" ? "Título de la sección" : "Enunciado de la pregunta", oninput: (e) => (item.label = e.target.value) });

        if (item.type === "section") {
          return h("div", { class: "builder-item section-item" }, h("div", { class: "item-row" }, typeSel, label, tools));
        }

        const extra = [];
        extra.push(field("Ayuda (opcional)", h("input", { type: "text", value: item.help || "", oninput: (e) => (item.help = e.target.value) })));
        if (HAS_OPTIONS.includes(item.type)) {
          extra.push(
            field(
              "Opciones (una por línea)",
              h("textarea", { rows: Math.max(3, item.options.length), oninput: (e) => (item.options = e.target.value.split("\n").map((s) => s.trim()).filter(Boolean)) }, item.options.join("\n"))
            )
          );
          if (item.type !== "select")
            extra.push(h("label", { class: "check-inline" }, h("input", { type: "checkbox", checked: !!item.other, onchange: (e) => (item.other = e.target.checked) }), "Añadir opción «Otro»"));
        }
        if (item.type === "scale" || item.type === "number") {
          extra.push(
            h(
              "div",
              { class: "item-row" },
              field("Mínimo", h("input", { type: "number", value: item.min ?? "", oninput: (e) => (item.min = e.target.value === "" ? undefined : Number(e.target.value)) })),
              field("Máximo", h("input", { type: "number", value: item.max ?? "", oninput: (e) => (item.max = e.target.value === "" ? undefined : Number(e.target.value)) }))
            )
          );
        }
        if (item.type === "scale") {
          extra.push(
            h(
              "div",
              { class: "item-row" },
              field("Etiqueta mínimo", h("input", { type: "text", value: item.minLabel || "", oninput: (e) => (item.minLabel = e.target.value) })),
              field("Etiqueta máximo", h("input", { type: "text", value: item.maxLabel || "", oninput: (e) => (item.maxLabel = e.target.value) }))
            )
          );
        }
        extra.push(h("label", { class: "check-inline" }, h("input", { type: "checkbox", checked: !!item.required, onchange: (e) => (item.required = e.target.checked) }), "Obligatoria"));
        if (item.showIf) extra.push(h("p", { class: "help" }, `Condicional: solo se muestra según la respuesta a «${item.showIf.q}».`));

        return h("div", { class: "builder-item" }, h("div", { class: "item-row" }, typeSel, label, tools), h("div", { class: "item-extra" }, extra));
      })
    );
  };

  const toSurvey = () => {
    const sections = [];
    const used = new Set();
    for (const item of model.items) {
      if (item.type === "section") {
        sections.push({ title: item.label || `Sección ${sections.length + 1}`, questions: [] });
        continue;
      }
      if (!item.label?.trim()) continue;
      if (!sections.length) sections.push({ title: "Preguntas", questions: [] });
      let qid = item.id || slugify(item.label).slice(0, 24);
      while (used.has(qid)) qid += "_";
      used.add(qid);
      const q = { ...item, id: qid, label: item.label.trim() };
      if (!HAS_OPTIONS.includes(q.type)) delete q.options, delete q.other;
      if (!["scale", "number"].includes(q.type)) delete q.min, delete q.max;
      if (q.type !== "scale") delete q.minLabel, delete q.maxLabel;
      sections[sections.length - 1].questions.push(q);
    }
    return {
      id: editing ? source.id : `${slugify(model.title)}-${Math.random().toString(36).slice(2, 6)}`,
      title: model.title.trim() || "Formulario sin título",
      description: model.description.trim(),
      category: model.category.trim() || "Personalizado",
      accent: model.accent,
      sections: sections.filter((s) => s.questions.length),
    };
  };

  const save = () => {
    const survey = toSurvey();
    if (!survey.sections.length) return toast("Añade al menos una pregunta");
    Store.saveCustom(survey);
    toast("Formulario guardado");
    location.hash = `#/s/${survey.id}`;
  };

  const importInput = h("input", {
    type: "file",
    accept: "application/json",
    hidden: true,
    onchange: async (e) => {
      try {
        const s = JSON.parse(await e.target.files[0].text());
        if (!s.title || !Array.isArray(s.sections)) throw new Error();
        s.id = `${slugify(s.title)}-${Math.random().toString(36).slice(2, 6)}`;
        Store.saveCustom(s);
        toast("Formulario importado");
        location.hash = `#/s/${s.id}`;
      } catch {
        toast("El archivo no es un formulario válido");
      }
    },
  });

  renderItems();
  app.append(
    h("a", { class: "back", href: "#/" }, "← Todas las encuestas"),
    h(
      "header",
      { class: "survey-head" },
      h("span", { class: "tag" }, "Creador"),
      h("h1", {}, editing ? "Editar formulario" : source ? "Duplicar formulario" : "Nuevo formulario"),
      h("p", { class: "lead" }, "Define las preguntas, guarda y empieza a recoger respuestas. Puedes exportarlo como JSON para añadirlo al proyecto.")
    ),
    h(
      "section",
      { class: "builder" },
      h(
        "div",
        { class: "builder-meta" },
        field("Título", h("input", { type: "text", value: model.title, placeholder: "Encuesta de satisfacción…", oninput: (e) => (model.title = e.target.value) })),
        field("Descripción", h("textarea", { rows: 2, oninput: (e) => (model.description = e.target.value) }, model.description)),
        h(
          "div",
          { class: "item-row" },
          field("Categoría", h("input", { type: "text", value: model.category, oninput: (e) => (model.category = e.target.value) })),
          field("Color", h("input", { type: "color", value: model.accent, oninput: (e) => (model.accent = e.target.value) }))
        )
      ),
      list,
      h(
        "div",
        { class: "row" },
        h("button", { type: "button", class: "btn", onclick: () => (model.items.push({ type: "single", label: "", options: ["Opción 1", "Opción 2"] }), renderItems(), list.lastChild.querySelector("input[type=text]").focus()) }, "+ Pregunta"),
        h("button", { type: "button", class: "btn", onclick: () => (model.items.push({ type: "section", label: "" }), renderItems(), list.lastChild.querySelector("input").focus()) }, "+ Sección")
      ),
      h(
        "div",
        { class: "row builder-actions" },
        h("button", { type: "button", class: "btn primary", onclick: save }, "Guardar y probar"),
        h("button", { type: "button", class: "btn", onclick: () => download(`${slugify(model.title)}.json`, JSON.stringify(toSurvey(), null, 2)) }, "Exportar JSON"),
        h("button", { type: "button", class: "btn", onclick: () => importInput.click() }, "Importar JSON"),
        editing
          ? h(
              "button",
              {
                type: "button",
                class: "btn danger",
                onclick: () => {
                  if (confirm("¿Eliminar este formulario y sus respuestas de este navegador?")) {
                    Store.deleteCustom(source.id);
                    location.hash = "#/";
                  }
                },
              },
              "Eliminar"
            )
          : null,
        importInput
      )
    )
  );
}

function notFound() {
  app.append(
    h("section", { class: "thanks" }, h("h1", {}, "Formulario no encontrado"), h("p", { class: "lead" }, "Puede que se haya creado en otro navegador."), h("a", { class: "btn primary", href: "#/" }, "Volver al inicio"))
  );
}
