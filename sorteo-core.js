const textEncoder = new TextEncoder();

export function bytesToHex(bytes) {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function sha256Hex(input) {
  const bytes = typeof input === "string" ? textEncoder.encode(input) : input;
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return bytesToHex(new Uint8Array(digest));
}

export function detectDelimiter(text) {
  const firstLine = text.replace(/^\uFEFF/, "").split(/\r?\n/, 1)[0] || "";
  const delimiters = [",", ";", "\t"];
  let best = ",";
  let bestCount = -1;
  for (const delimiter of delimiters) {
    let count = 0;
    let quoted = false;
    for (let index = 0; index < firstLine.length; index += 1) {
      const char = firstLine[index];
      if (char === '"') quoted = !quoted;
      if (!quoted && char === delimiter) count += 1;
    }
    if (count > bestCount) {
      best = delimiter;
      bestCount = count;
    }
  }
  return best;
}

export function parseCsv(text, delimiter = detectDelimiter(text)) {
  const rows = [];
  let row = [];
  let value = "";
  let quoted = false;
  const source = text.replace(/^\uFEFF/, "");

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    const next = source[index + 1];

    if (char === '"' && quoted && next === '"') {
      value += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === delimiter && !quoted) {
      row.push(value);
      value = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") index += 1;
      row.push(value);
      if (row.some((cell) => cell.trim() !== "")) rows.push(row);
      row = [];
      value = "";
    } else {
      value += char;
    }
  }

  row.push(value);
  if (row.some((cell) => cell.trim() !== "")) rows.push(row);
  return rows;
}

export function normalizeHeader(header) {
  return header
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function rowsToParticipants(rows) {
  if (!rows.length) return { headers: [], participants: [], warnings: ["El CSV no contiene filas."] };

  const headers = rows[0].map((header, index) => header.trim() || `Columna ${index + 1}`);
  const headerIndex = new Map(headers.map((header, index) => [normalizeHeader(header), index]));
  const nameIndex = headerIndex.get("nombre");
  const lastNameIndex = headerIndex.get("apellidos");
  const emailIndex = headerIndex.get("correo electronico");
  const phoneIndex = headerIndex.get("telefono movil");
  const participants = [];
  const warnings = [];
  const seen = new Map();

  rows.slice(1).forEach((row, offset) => {
    const originalRow = offset + 2;
    if (!row.some((cell) => String(cell || "").trim() !== "")) return;

    const valueAt = (index) => (index === undefined ? "" : String(row[index] || "").trim());
    const name = [valueAt(nameIndex), valueAt(lastNameIndex)].filter(Boolean).join(" ").trim();
    const fallback = row.map((cell) => String(cell || "").trim()).find(Boolean) || `Fila ${originalRow}`;
    const email = valueAt(emailIndex);
    const phone = valueAt(phoneIndex);
    const displayName = name || fallback;
    const identity = [normalizeHeader(displayName), normalizeHeader(email), normalizeHeader(phone)].join("|");

    if (seen.has(identity)) {
      warnings.push(`Posible repetición: filas ${seen.get(identity)} y ${originalRow}. No se ha eliminado ninguna.`);
    } else {
      seen.set(identity, originalRow);
    }

    participants.push({
      rowNumber: originalRow,
      displayName,
      email,
      phone,
      raw: headers.reduce((record, header, index) => {
        record[header] = String(row[index] || "").trim();
        return record;
      }, {}),
    });
  });

  if (participants.length < 3) {
    warnings.push("Se necesitan al menos 3 participaciones para obtener ganadora y dos suplentes.");
  }

  return { headers, participants, warnings };
}

export function canonicalParticipants(participants) {
  return JSON.stringify(
    participants.map((participant) => ({
      rowNumber: participant.rowNumber,
      displayName: participant.displayName,
      email: participant.email,
      phone: participant.phone,
      raw: participant.raw,
    }))
  );
}

async function randomUint32(state) {
  const digest = await sha256Hex(`${state.seed}|${state.canonicalHash}|${state.counter}`);
  state.counter += 1;
  return Number.parseInt(digest.slice(0, 8), 16);
}

export async function randomInt(maxExclusive, state) {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
    throw new Error("maxExclusive debe ser un entero positivo.");
  }

  const range = 0x100000000;
  const limit = range - (range % maxExclusive);
  let value = await randomUint32(state);
  while (value >= limit) value = await randomUint32(state);
  return value % maxExclusive;
}

export async function drawWinners(participants, seed) {
  if (participants.length < 3) {
    throw new Error("Se necesitan al menos 3 participaciones.");
  }
  const canonical = canonicalParticipants(participants);
  const canonicalHash = await sha256Hex(canonical);
  const state = { seed, canonicalHash, counter: 0 };
  const shuffled = participants.map((participant) => ({ ...participant }));

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = await randomInt(index + 1, state);
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }

  return {
    seed,
    canonicalHash,
    algorithm: "SHA-256(seed|canonicalHash|counter) + rejection sampling + Fisher-Yates",
    randomBlocksUsed: state.counter,
    winners: shuffled.slice(0, 3),
  };
}
