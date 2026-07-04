const state = {
  data: null,
  selectedSubject: "Todas",
  selectedModule: "Todos",
  search: "",
};

const statusOptions = [
  { value: "", label: "-" },
  { value: "ok", label: "✓" },
  { value: "não", label: "✕" },
  { value: "pendente", label: "…" },
];

const elements = {
  subjectNav: document.querySelector("#subjectNav"),
  moduleTabs: document.querySelector("#moduleTabs"),
  topicRows: document.querySelector("#topicRows"),
  searchInput: document.querySelector("#searchInput"),
  pageTitle: document.querySelector("#pageTitle"),
  saveStatus: document.querySelector("#saveStatus"),
  metricTopics: document.querySelector("#metricTopics"),
  metricStudied: document.querySelector("#metricStudied"),
  metricReview1: document.querySelector("#metricReview1"),
  metricReview7: document.querySelector("#metricReview7"),
  metricAccuracy: document.querySelector("#metricAccuracy"),
};

async function loadData() {
  const response = await fetch("/api/data");
  state.data = await response.json();
  render();
}

function flattenTopics() {
  const topics = [];
  state.data.subjects.forEach((subject) => {
    subject.modules.forEach((module) => {
      module.topics.forEach((topic) => {
        topics.push({ subject, module, topic });
      });
    });
  });
  return topics;
}

function visibleTopics() {
  const search = normalize(state.search);
  return flattenTopics().filter(({ subject, module, topic }) => {
    const matchesSubject =
      state.selectedSubject === "Todas" || subject.name === state.selectedSubject;
    const matchesModule =
      state.selectedModule === "Todos" || module.name === state.selectedModule;
    const text = normalize(`${subject.name} ${module.name} ${topic.title}`);
    return matchesSubject && matchesModule && text.includes(search);
  });
}

function normalize(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function isDone(value) {
  return normalize(value) === "ok";
}

function render() {
  renderSubjects();
  renderModules();
  renderRows();
  renderMetrics();
}

function renderSubjects() {
  const subjects = ["Todas", ...state.data.subjects.map((subject) => subject.name)];
  elements.subjectNav.innerHTML = subjects
    .map(
      (subject) => `
        <button class="nav-button ${subject === state.selectedSubject ? "active" : ""}"
          data-subject="${escapeAttr(subject)}">
          ${escapeHtml(subject)}
        </button>
      `,
    )
    .join("");

  elements.subjectNav.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      state.selectedSubject = button.dataset.subject;
      state.selectedModule = "Todos";
      render();
    });
  });
}

function renderModules() {
  const modules = ["Todos"];
  const selected =
    state.selectedSubject === "Todas"
      ? state.data.subjects
      : state.data.subjects.filter((subject) => subject.name === state.selectedSubject);

  selected.forEach((subject) => {
    subject.modules.forEach((module) => modules.push(module.name));
  });

  const uniqueModules = [...new Set(modules)];
  elements.moduleTabs.innerHTML = uniqueModules
    .map(
      (module) => `
        <button class="tab-button ${module === state.selectedModule ? "active" : ""}"
          data-module="${escapeAttr(module)}">
          ${escapeHtml(module)}
        </button>
      `,
    )
    .join("");

  elements.moduleTabs.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      state.selectedModule = button.dataset.module;
      render();
    });
  });

  elements.pageTitle.textContent =
    state.selectedSubject === "Todas" ? "Todas as matérias" : state.selectedSubject;
}

function renderRows() {
  const rows = visibleTopics();
  if (!rows.length) {
    elements.topicRows.innerHTML = `
      <tr>
        <td class="empty-state" colspan="7">Nenhum tópico encontrado.</td>
      </tr>
    `;
    return;
  }

  elements.topicRows.innerHTML = rows
    .map(({ subject, module, topic }) => {
      const total = Number(topic.acertos || 0) + Number(topic.erros || 0);
      const rate = total ? Math.round((Number(topic.acertos || 0) / total) * 100) : 0;
      return `
        <tr data-id="${escapeAttr(topic.id)}">
          <td class="topic-title">
            <strong>${escapeHtml(topic.title)}</strong>
            <small>${escapeHtml(subject.name)} / ${escapeHtml(module.name)}</small>
          </td>
          <td>${statusSelect("estudo", topic.estudo)}</td>
          <td>${statusSelect("revisao_1_dia", topic.revisao_1_dia)}</td>
          <td>${statusSelect("revisao_7_dias", topic.revisao_7_dias)}</td>
          <td><input class="number-input" data-field="acertos" type="number" min="0" value="${Number(topic.acertos || 0)}"></td>
          <td><input class="number-input" data-field="erros" type="number" min="0" value="${Number(topic.erros || 0)}"></td>
          <td class="rate ${rateClass(rate, total)}">${total ? `${rate}%` : "-"}</td>
        </tr>
      `;
    })
    .join("");

  elements.topicRows.querySelectorAll("select, input").forEach((input) => {
    input.addEventListener("change", handleEdit);
  });
}

function statusSelect(field, value) {
  return `
    <select class="status-select" data-field="${field}">
      ${statusOptions
        .map(
          (option) => `
            <option value="${escapeAttr(option.value)}" ${option.value === (value || "") ? "selected" : ""}>
              ${option.label}
            </option>
          `,
        )
        .join("")}
    </select>
  `;
}

function rateClass(rate, total) {
  if (!total) return "";
  if (rate >= 75) return "good";
  if (rate >= 50) return "mid";
  return "low";
}

function renderMetrics() {
  const rows = visibleTopics();
  const studied = rows.filter(({ topic }) => isDone(topic.estudo)).length;
  const review1 = rows.filter(({ topic }) => isDone(topic.revisao_1_dia)).length;
  const review7 = rows.filter(({ topic }) => isDone(topic.revisao_7_dias)).length;
  const hits = rows.reduce((sum, { topic }) => sum + Number(topic.acertos || 0), 0);
  const misses = rows.reduce((sum, { topic }) => sum + Number(topic.erros || 0), 0);
  const totalQuestions = hits + misses;
  const accuracy = totalQuestions ? Math.round((hits / totalQuestions) * 100) : 0;

  elements.metricTopics.textContent = rows.length;
  elements.metricStudied.textContent = studied;
  elements.metricReview1.textContent = review1;
  elements.metricReview7.textContent = review7;
  elements.metricAccuracy.textContent = totalQuestions ? `${accuracy}%` : "0%";
}

async function handleEdit(event) {
  const row = event.target.closest("tr");
  const id = row.dataset.id;
  const payload = { id };

  row.querySelectorAll("select, input").forEach((input) => {
    payload[input.dataset.field] = input.value;
  });

  setStatus("Salvando...");
  const response = await fetch("/api/topic", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    setStatus("Erro ao salvar");
    return;
  }

  const saved = await response.json();
  updateLocalTopic(saved.topic);
  renderRows();
  renderMetrics();
  setStatus("Salvo");
}

function updateLocalTopic(updatedTopic) {
  flattenTopics().forEach(({ topic }) => {
    if (topic.id === updatedTopic.id) {
      Object.assign(topic, updatedTopic);
    }
  });
}

function setStatus(message) {
  elements.saveStatus.textContent = message;
  if (message === "Salvo") {
    window.clearTimeout(setStatus.timer);
    setStatus.timer = window.setTimeout(() => {
      elements.saveStatus.textContent = "Pronto";
    }, 1200);
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttr(value) {
  return escapeHtml(value);
}

elements.searchInput.addEventListener("input", (event) => {
  state.search = event.target.value;
  renderRows();
  renderMetrics();
});

loadData();
