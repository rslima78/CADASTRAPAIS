import {
  sqliteTable,
  text,
  integer,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';
export const contatos = sqliteTable(
  'contatos',
  {
    id: text('id').primaryKey(),
    estudante_id: text('estudante_id').notNull(),
    estudante: text('estudante').notNull(),
    cpf: text('cpf').notNull(),
    nascimento: text('nascimento').notNull(),
    turma: text('turma').notNull(),
    responsavel: text('responsavel').notNull(),
    parentesco: text('parentesco').notNull(),
    telefone: text('telefone').notNull(),
    versao: integer('versao').notNull().default(1),
    criado_em: text('criado_em').notNull(),
    atualizado_em: text('atualizado_em').notNull(),
  },
  (t) => [
    uniqueIndex('idx_contatos_estudante_telefone_parentesco').on(
      t.estudante_id,
      t.telefone,
      t.parentesco,
    ),
  ],
);
