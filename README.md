# Contatos — Colégio Maria Anita

Aplicação para atendimento rápido na reunião de responsáveis. Dados persistentes no banco lógico `contatos` (Cloudflare D1), tabela `contatos`. O acesso hospedado é privado e restrito ao proprietário da ferramenta.

## Atendimento

1. Busque uma parte do nome do estudante; acentos são opcionais.
2. Confira turma e nascimento e selecione o estudante.
3. Escolha parentesco, confirme/digite o nome e informe o telefone com DDD.
4. Use **Salvar e próximo** ou **Salvar e cadastrar outro filho**. O segundo reaproveita os dados e cria um registro independente para o estudante seguinte.
5. Na aba **Contatos cadastrados**, busque e edite usando o lápis.
6. Em **Exportar contatos**, escolha todas as turmas ou uma turma e baixe o VCF para importar na agenda. CSV inclui todos os campos. A exportação usa o filtro de turma, não a busca textual. Importações repetidas de VCF podem duplicar contatos em alguns aparelhos.

A planilha contém 889 vínculos de 873 estudantes. Dezesseis têm duas turmas: ambas foram preservadas. Há 320 vínculos sem nome do pai. Nomes sugeridos de pai e mãe são sempre editáveis. CPF e nascimento pertencem ao estudante; a agenda VCF não recebe esses dois campos.

## Execução local

Node.js 22.13 ou superior. Na pasta `app`, instale com `npm ci` e execute `npm run dev`. A aplicação necessita de conexão com o servidor e não é um aplicativo offline. O banco de desenvolvimento é separado do hospedado.

Schema em `db/schema.ts`; migrações geradas em `drizzle/`. Para inicializar o banco local, use o Wrangler com o mesmo identificador D1 da configuração local em `vite.config.ts` e aplique `drizzle/0000_loose_korvac.sql`. Não aplique migrações de novo em banco já inicializado. A publicação Sites aplica as migrações ao banco hospedado.

A fonte dos estudantes fica em `data/estudantes.json`, usada no servidor. `scripts/importar.py` lê `../Estudantes.xlsx`, valida datas e CPFs como texto e mantém as matrículas por turma. Para substituir a lista em produção é preciso regenerar e republicar. O importador usa Python com openpyxl.

## Verificação

- `npm run build`
- `node_modules/.bin/tsc --noEmit`
- `node scripts/test-api.mjs`: somente contra o servidor local na porta 3000. Cria registros identificados de teste e grava `work/cleanup.sql`; aplique esse arquivo no banco local após o teste para removê-los. Nunca use dados de teste no banco de produção.

Foram verificados gravação/leitura, dois estudantes com o mesmo responsável, repetição de requisição, duplicidade, edição e conflito de versões, validação de entrada, VCF com dobra UTF-8, CSV e filtro de turma. Sem teste visual no navegador ou importação em aparelho físico. O WebMCP opcional `buscar_estudantes` não pôde ser validado por falta de contexto de navegador compatível; isso não afeta o cadastro normal.
