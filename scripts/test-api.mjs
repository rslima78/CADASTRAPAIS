import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
const base = 'http://localhost:3000';
const students = await (await fetch(base + '/api/estudantes')).json();
assert.equal(students.length, 889);
assert.equal(new Set(students.map((s) => s.id)).size, 889);
assert(
  students.every(
    (s) => /^\d{11}$/.test(s.cpf) && /^\d{4}-\d{2}-\d{2}$/.test(s.nascimento),
  ),
);
const ids = [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()];
writeFileSync(
  'work/cleanup.sql',
  `DELETE FROM contatos WHERE id IN (${ids.map((id) => `'${id}'`).join(',')});`,
);
const payload = {
  id: ids[0],
  estudante_id: students[0].id,
  responsavel: 'TESTE AUTOMÁTICO — Árvore; Silva, Família',
  parentesco: 'Mãe',
  telefone: '(77) 99999-1234',
};
async function send(body, method = 'POST') {
  return fetch(base + '/api/contatos', {
    method,
    headers: { 'Content-Type': 'application/json', Origin: base },
    body: JSON.stringify(body),
  });
}
let r = await send(payload);
assert.equal(r.status, 201, await r.clone().text());
const first = await r.json();
assert.equal(first.telefone, '+5577999991234');
assert.equal(first.cpf, students[0].cpf);
r = await send(payload);
assert.equal(r.status, 200, 'idempotent retry');
r = await send({ ...payload, id: ids[2] });
assert.equal(r.status, 409, 'duplicate relation phone for student');
r = await send({ ...payload, id: ids[1], estudante_id: students[1].id });
assert.equal(r.status, 201, 'same parent for sibling');
r = await send(
  { ...payload, versao: 1, responsavel: 'TESTE AUTOMÁTICO EDITADO' },
  'PUT',
);
assert.equal(r.status, 200);
assert.equal((await r.json()).versao, 2);
r = await send({ ...payload, versao: 1 }, 'PUT');
assert.equal(r.status, 409, 'stale update rejected');
r = await send({ ...payload, id: ids[2], telefone: '123' });
assert.equal(r.status, 400);
r = await send(null);
assert.equal(r.status, 400);
r = await send({ ...payload, id: ids[2], estudante_id: 'missing' });
assert.equal(r.status, 400);
const rows = await (await fetch(base + '/api/contatos')).json();
assert.equal(rows.filter((c) => ids.includes(c.id)).length, 2);
r = await fetch(base + '/api/exportar');
assert.equal(r.status, 200);
const vc = await r.text();
assert.equal((vc.match(/BEGIN:VCARD/g) || []).length, rows.length);
assert(!vc.includes(first.cpf));
assert(!vc.includes(first.nascimento));
assert(vc.split('\r\n').every((l) => Buffer.byteLength(l) <= 75));
assert(vc.includes('TEL;TYPE=VOICE:+5577999991234'));
r = await fetch(base + '/api/exportar?formato=csv');
assert.equal(r.status, 200);
assert(
  (await r.text()).includes(
    'estudante;cpf;nascimento;turma;responsavel;parentesco;telefone',
  ),
);
r = await fetch(base + '/api/exportar?turma=nao-existe');
assert.equal(r.status, 400);
console.log(
  'PASS: source integrity, save/read, sibling reuse, retries, duplicates, edit, concurrency, invalid input, VCF folding/privacy, CSV and filters.',
);
