import {
  canonicalParticipants,
  drawWinners,
  parseCsv,
  rowsToParticipants,
  sha256Hex,
} from "/sorteo-core.js";

const state = {
  fileName: "",
  fileHash: "",
  canonicalHash: "",
  headers: [],
  participants: [],
  warnings: [],
  lastReport: null,
};

const sampleCsv = `Nombre,Apellidos,Correo electronico,Telefono movil
Ada,Lovelace,ada@example.test,600000001
Clara,Campoamor,clara@example.test,600000002
Federica,Montseny,federica@example.test,600000003
Marsha,P. Johnson,marsha@example.test,600000004
Sylvia,Rivera,sylvia@example.test,600000005
`;

const elements = {
  form: document.querySelector("#raffle-form"),
  file: document.querySelector("#csv-file"),
  fileStatus: document.querySelector("#file-status"),
  seed: document.querySelector("#seed"),
  sampleButton: document.querySelector("#sample-button"),
  drawButton: document.querySelector("#draw-button"),
  participantCount: document.querySelector("#participant-count"),
  fileHash: document.querySelector("#file-hash"),
  canonicalHash: document.querySelector("#canonical-hash"),
  warningBox: document.querySelector("#warning-box"),
  resultsGrid: document.querySelector("#results-grid"),
  reportLog: document.querySelector("#report-log"),
  copyResult: document.querySelector("#copy-result"),
  previewHead: document.querySelector("#preview-head"),
  previewBody: document.querySelector("#preview-body"),
};

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function roleName(index) {
  return ["Ganadora", "Primera suplente", "Segunda suplente"][index] || `Reserva ${index + 1}`;
}

function participantMeta(participant) {
  const bits = [`Fila ${participant.rowNumber}`];
  if (participant.email) bits.push(participant.email);
  if (participant.phone) bits.push(participant.phone);
  return bits.join(" · ");
}

function renderStatus() {
  elements.participantCount.textContent = String(state.participants.length);
  elements.fileHash.textContent = state.fileHash || "Pendiente";
  elements.canonicalHash.textContent = state.canonicalHash || "Pendiente";

  if (state.warnings.length) {
    elements.warningBox.hidden = false;
    elements.warningBox.innerHTML = state.warnings.map(escapeHtml).join("<br>");
  } else {
    elements.warningBox.hidden = true;
    elements.warningBox.textContent = "";
  }
}

function renderPreview() {
  if (!state.headers.length || !state.participants.length) {
    elements.previewHead.innerHTML = "";
    elements.previewBody.innerHTML = "<tr><td>No hay CSV cargado.</td></tr>";
    return;
  }

  elements.previewHead.innerHTML = `<tr><th>Fila</th>${state.headers
    .map((header) => `<th>${escapeHtml(header)}</th>`)
    .join("")}</tr>`;

  elements.previewBody.innerHTML = state.participants
    .slice(0, 12)
    .map((participant) => {
      const cells = state.headers
        .map((header) => `<td>${escapeHtml(participant.raw[header] || "")}</td>`)
        .join("");
      return `<tr><td>${participant.rowNumber}</td>${cells}</tr>`;
    })
    .join("");
}

async function loadCsvText(text, fileName = "ejemplo.csv", rawBytes = null) {
  const rows = parseCsv(text);
  const parsed = rowsToParticipants(rows);
  state.fileName = fileName;
  state.headers = parsed.headers;
  state.participants = parsed.participants;
  state.warnings = parsed.warnings;
  state.fileHash = await sha256Hex(rawBytes || new TextEncoder().encode(text));
  state.canonicalHash = await sha256Hex(canonicalParticipants(state.participants));
  state.lastReport = null;

  elements.fileStatus.textContent = `${fileName}: ${state.participants.length} participaciones detectadas.`;
  elements.copyResult.disabled = true;
  renderStatus();
  renderPreview();
}

async function loadFile(file) {
  if (!file) return;
  const bytes = new Uint8Array(await file.arrayBuffer());
  const text = new TextDecoder("utf-8").decode(bytes);
  await loadCsvText(text, file.name, bytes);
}

function renderResults(report) {
  elements.resultsGrid.innerHTML = report.winners
    .map((participant, index) => `
      <article class="result">
        <span>${roleName(index)}</span>
        <strong>${escapeHtml(participant.displayName)}</strong>
        <small>${escapeHtml(participantMeta(participant))}</small>
      </article>
    `)
    .join("");
}

function buildReport(draw) {
  return {
    title: "Sorteo Carroza del Orgullo - Más Madrid",
    generatedAt: new Date().toISOString(),
    fileName: state.fileName,
    participantCount: state.participants.length,
    fileSha256: state.fileHash,
    canonicalSha256: draw.canonicalHash,
    seed: draw.seed,
    algorithm: draw.algorithm,
    randomBlocksUsed: draw.randomBlocksUsed,
    results: draw.winners.map((participant, index) => ({
      role: roleName(index),
      rowNumber: participant.rowNumber,
      displayName: participant.displayName,
      email: participant.email,
      phone: participant.phone,
    })),
    warnings: state.warnings,
  };
}

async function runDraw(event) {
  event.preventDefault();
  const seed = elements.seed.value.trim();
  if (!seed) {
    elements.reportLog.textContent = "Introduce una semilla pública antes de sortear.";
    return;
  }
  if (state.participants.length < 3) {
    elements.reportLog.textContent = "Carga un CSV con al menos 3 participaciones.";
    return;
  }

  elements.drawButton.disabled = true;
  elements.drawButton.textContent = "Sorteando...";
  try {
    const draw = await drawWinners(state.participants, seed);
    const report = buildReport(draw);
    state.lastReport = report;
    renderResults(draw);
    elements.reportLog.textContent = JSON.stringify(report, null, 2);
    elements.copyResult.disabled = false;
  } finally {
    elements.drawButton.disabled = false;
    elements.drawButton.textContent = "Sortear";
  }
}

elements.file.addEventListener("change", () => loadFile(elements.file.files[0]));
elements.sampleButton.addEventListener("click", () => loadCsvText(sampleCsv, "ejemplo.csv"));
elements.form.addEventListener("submit", runDraw);
elements.copyResult.addEventListener("click", async () => {
  if (!state.lastReport) return;
  await navigator.clipboard.writeText(JSON.stringify(state.lastReport, null, 2));
  elements.copyResult.textContent = "Acta copiada";
  setTimeout(() => {
    elements.copyResult.textContent = "Copiar acta";
  }, 1500);
});
