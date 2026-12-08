import './globals.css';

export const metadata = {
  title: 'Wulu · ta page de réservation en 60 secondes',
  description: 'Colle ton Insta, on crée ta page de réservation.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600&family=Inter:wght@400;500;600&family=Playfair+Display:wght@500;700&family=Space+Grotesk:wght@500;700&family=Sacramento&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
