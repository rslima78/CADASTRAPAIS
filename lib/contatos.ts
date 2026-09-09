export type Estudante = {
  id: string;
  nome: string;
  cpf: string;
  nascimento: string;
  turma: string;
  mae: string;
  pai: string;
};
export type Contato = {
  id: string;
  estudante_id: string;
  estudante: string;
  cpf: string;
  nascimento: string;
  turma: string;
  responsavel: string;
  parentesco: string;
  telefone: string;
  versao: number;
  criado_em: string;
  atualizado_em: string;
};
export const parentescos = [
  'Mãe',
  'Pai',
  'Avó',
  'Avô',
  'Tia',
  'Tio',
  'Irmã',
  'Irmão',
  'Outro',
];
export const normalizar = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
export function telefoneValido(value: string) {
  let n = value.replace(/\D/g, '');
  if ((n.length === 12 || n.length === 13) && n.startsWith('55'))
    n = n.slice(2);
  if (!/^[1-9]{2}(?:[2-5]\d{7}|9\d{8})$/.test(n))
    throw new Error('Informe um telefone válido com DDD (10 ou 11 dígitos).');
  return '+55' + n;
}
export function formatarTelefone(value: string) {
  const n = value.replace(/^\+55/, '').replace(/\D/g, '').slice(0, 11);
  if (n.length < 3) return n;
  return `(${n.slice(0, 2)}) ${n.slice(2, n.length > 10 ? 7 : 6)}${n.length > 6 ? '-' + n.slice(n.length > 10 ? 7 : 6) : ''}`;
}
export const dataBR = (v: string) => v.split('-').reverse().join('/');
const escapeV = (s: string) =>
  s
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
function fold(s: string) {
  let line = '',
    out = '';
  for (const c of s) {
    if (new TextEncoder().encode(line + c).length > 75) {
      out += line + '\r\n';
      line = ' ';
    }
    line += c;
  }
  return out + line;
}
export function vcard(rows: Contato[]) {
  return (
    rows
      .map((c) =>
        [
          'BEGIN:VCARD',
          'VERSION:3.0',
          `UID:${c.id}`,
          `FN:${escapeV(c.responsavel + ' — ' + c.parentesco + ' de ' + c.estudante + ' (' + c.turma + ')')}`,
          `N:;${escapeV(c.responsavel + ' — ' + c.estudante)};;;`,
          `TEL;TYPE=VOICE:${c.telefone}`,
          `NOTE:${escapeV('Estudante: ' + c.estudante + '\nTurma: ' + c.turma + '\nParentesco: ' + c.parentesco)}`,
          'END:VCARD',
        ]
          .map(fold)
          .join('\r\n'),
      )
      .join('\r\n') + '\r\n'
  );
}
export function csv(rows: Contato[]) {
  const keys = [
    'estudante',
    'cpf',
    'nascimento',
    'turma',
    'responsavel',
    'parentesco',
    'telefone',
  ] as const;
  const cell = (v: string) =>
    '"' + (/^[=+@\-]/.test(v) ? "'" : '') + v.replace(/"/g, '""') + '"';
  return (
    '\uFEFF' +
    [
      keys.join(';'),
      ...rows.map((c) => keys.map((k) => cell(c[k])).join(';')),
    ].join('\r\n')
  );
}
