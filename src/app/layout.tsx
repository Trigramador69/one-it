import type { Metadata } from 'next';
import { Anton, Space_Grotesk, JetBrains_Mono } from 'next/font/google';
import './globals.css';

// Brand typefaces (see docs/guia-diseno). Self-hosted via next/font: no external
// request, no font-swap flash. Each one is exposed as a CSS variable that
// tailwind.config maps to a font family (font-display / font-sans / font-mono).
const anton = Anton({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-display',
  display: 'swap',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'ONE — Reservá tu mesa',
  description: 'Reservá mesas y lounges en los boliches de ONE.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="es"
      className={`${anton.variable} ${spaceGrotesk.variable} ${jetBrainsMono.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
