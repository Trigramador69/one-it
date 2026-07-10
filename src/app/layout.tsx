import type { Metadata } from 'next';
import './globals.css';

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
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
