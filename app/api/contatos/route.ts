import { getDb } from '@/db';
import estudantes from '@/data/estudantes.json';
import { parentescos, telefoneValido } from '@/lib/contatos';
export async function GET() {
  try {
    const r = await getDb()
      .prepare('SELECT * FROM contatos ORDER BY atualizado_em DESC')
      .all();
    return Response.json(r.results, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch {
    return Response.json(
      { error: 'Não foi possível carregar os contatos. Tente novamente.' },
      { status: 503 },
    );
  }
}
async function save(req: Request, edit: boolean) {
  const origin = req.headers.get('origin');
  if (origin && origin !== new URL(req.url).origin)
    return Response.json({ error: 'Origem não permitida.' }, { status: 403 });
  let b: Record<string, unknown>;
  try {
    const raw = await req.json();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Error();
    b = raw as Record<string, unknown>;
  } catch {
    return Response.json({ error: 'Dados inválidos.' }, { status: 400 });
  }
  const s = estudantes.find((s) => s.id === b.estudante_id);
  if (
    !s ||
    typeof b.id !== 'string' ||
    !/^[0-9a-f-]{36}$/i.test(b.id) ||
    typeof b.responsavel !== 'string' ||
    b.responsavel.trim().length < 2 ||
    b.responsavel.trim().length > 160 ||
    typeof b.parentesco !== 'string' ||
    !parentescos.includes(b.parentesco) ||
    typeof b.telefone !== 'string'
  )
    return Response.json(
      { error: 'Confira estudante, nome e parentesco.' },
      { status: 400 },
    );
  let tel;
  try {
    tel = telefoneValido(b.telefone);
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
  const db = getDb(),
    now = new Date().toISOString();
  try {
    if (edit) {
      if (typeof b.versao !== 'number' || !Number.isInteger(b.versao))
        return Response.json({ error: 'Versão inválida.' }, { status: 400 });
      const r = await db
        .prepare(
          'UPDATE contatos SET responsavel=?,parentesco=?,telefone=?,versao=versao+1,atualizado_em=? WHERE id=? AND estudante_id=? AND versao=?',
        )
        .bind(
          b.responsavel.trim(),
          b.parentesco,
          tel,
          now,
          b.id,
          s.id,
          b.versao,
        )
        .run();
      if (!r.meta.changes)
        return Response.json(
          {
            error:
              'Este contato foi alterado em outro atendimento. Feche a janela e atualize a lista antes de editar.',
          },
          { status: 409 },
        );
    } else {
      const existing = await db
        .prepare('SELECT * FROM contatos WHERE id=?')
        .bind(b.id)
        .first();
      if (existing) {
        if (
          existing.estudante_id === s.id &&
          existing.telefone === tel &&
          existing.responsavel === b.responsavel.trim() &&
          existing.parentesco === b.parentesco
        )
          return Response.json(existing);
        return Response.json(
          { error: 'Identificador já utilizado.' },
          { status: 409 },
        );
      }
      await db
        .prepare(
          'INSERT INTO contatos (id,estudante_id,estudante,cpf,nascimento,turma,responsavel,parentesco,telefone,criado_em,atualizado_em) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
        )
        .bind(
          b.id,
          s.id,
          s.nome,
          s.cpf,
          s.nascimento,
          s.turma,
          b.responsavel.trim(),
          b.parentesco,
          tel,
          now,
          now,
        )
        .run();
    }
    return Response.json(
      await db.prepare('SELECT * FROM contatos WHERE id=?').bind(b.id).first(),
      { status: edit ? 200 : 201 },
    );
  } catch (e) {
    if (String(e).includes('UNIQUE'))
      return Response.json(
        {
          error:
            'Este telefone e parentesco já estão cadastrados para o estudante. Edite o contato existente.',
        },
        { status: 409 },
      );
    return Response.json(
      {
        error:
          'Não foi possível salvar. Seus dados continuam no formulário; tente novamente.',
      },
      { status: 503 },
    );
  }
}
export const POST = (r: Request) => save(r, false);
export const PUT = (r: Request) => save(r, true);
