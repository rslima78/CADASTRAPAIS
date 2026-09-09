import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, Roboto_Flex } from 'next/font/google';
import './globals.css';
const heading = Plus_Jakarta_Sans({
  variable: '--font-heading-family',
  subsets: ['latin'],
});
const body = Roboto_Flex({
  variable: '--font-body-family',
  subsets: ['latin'],
});
export const metadata: Metadata = {
  title: 'Contatos | Colégio Maria Anita',
  description: 'Cadastro rápido dos contatos de responsáveis por estudantes.',
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body className={`${heading.variable} ${body.variable}`}>{children}</body>
    </html>
  );
}
