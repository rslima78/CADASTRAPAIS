CREATE TABLE `contatos` (
	`id` text PRIMARY KEY NOT NULL,
	`estudante_id` text NOT NULL,
	`estudante` text NOT NULL,
	`cpf` text NOT NULL,
	`nascimento` text NOT NULL,
	`turma` text NOT NULL,
	`responsavel` text NOT NULL,
	`parentesco` text NOT NULL,
	`telefone` text NOT NULL,
	`versao` integer DEFAULT 1 NOT NULL,
	`criado_em` text NOT NULL,
	`atualizado_em` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_contatos_estudante_telefone_parentesco` ON `contatos` (`estudante_id`,`telefone`,`parentesco`);