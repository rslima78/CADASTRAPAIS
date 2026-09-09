import { env } from 'cloudflare:workers';

export function getDb() {
  if (!env.contatos) throw new Error('Banco de contatos indisponível.');
  return env.contatos;
}
