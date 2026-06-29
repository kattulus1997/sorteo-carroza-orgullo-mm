import assert from "node:assert/strict";
const core = await import("../sorteo-core.js");

const csv = `Nombre,Apellidos,Correo electronico,Telefono movil
Ada,Lovelace,ada@example.test,600000001
Clara,Campoamor,clara@example.test,600000002
Federica,Montseny,federica@example.test,600000003
Marsha,P. Johnson,marsha@example.test,600000004
`;

const rows = core.parseCsv(csv);
const parsed = core.rowsToParticipants(rows);

assert.equal(rows.length, 5);
assert.equal(parsed.participants.length, 4);
assert.equal(parsed.participants[0].displayName, "Ada Lovelace");

const first = await core.drawWinners(parsed.participants, "semilla-publica");
const second = await core.drawWinners(parsed.participants, "semilla-publica");
const third = await core.drawWinners(parsed.participants, "otra-semilla");

assert.deepEqual(first.winners.map((winner) => winner.rowNumber), second.winners.map((winner) => winner.rowNumber));
assert.notDeepEqual(first.winners.map((winner) => winner.rowNumber), third.winners.map((winner) => winner.rowNumber));
assert.equal(new Set(first.winners.map((winner) => winner.rowNumber)).size, 3);

console.log("sorteo-core ok");
