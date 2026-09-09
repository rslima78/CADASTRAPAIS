import { getDb } from '@/db';
import { vcard, csv, type Contato } from '@/lib/contatos';
export async function GET(req: Request) {
  try {
    const url = new URL(req.url),
      turma = url.searchParams.get('turma');
    const q = turma
      ? getDb()
          .prepare(
            'SELECT * FROM contatos WHERE turma=? ORDER BY estudante,responsavel',
          )
          .bind(turma)
      : getDb().prepare(
          'SELECT * FROM contatos ORDER BY estudante,responsavel',
        );
    const rows = (await q.all<Contato>()).results;
    if (!rows.length)
      return Response.json(
        { error: 'Nenhum contato para exportar.' },
        { status: 400 },
      );
    const isCsv = url.searchParams.get('formato') === 'csv';
    return new Response(isCsv ? csv(rows) : vcard(rows), {
      headers: {
        'Content-Type': isCsv
          ? 'text/csv; charset=utf-8'
          : 'text/vcard; charset=utf-8',
        'Content-Disposition': `attachment; filename="contatos-${new Date().toISOString().slice(0, 10)}.${isCsv ? 'csv' : 'vcf'}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return Response.json(
      { error: 'Não foi possível exportar. Tente novamente.' },
      { status: 503 },
    );
  }
}
