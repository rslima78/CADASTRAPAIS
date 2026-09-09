import estudantes from '@/data/estudantes.json';
export function GET() {
  return Response.json(estudantes, {
    headers: { 'Cache-Control': 'private, no-store' },
  });
}
