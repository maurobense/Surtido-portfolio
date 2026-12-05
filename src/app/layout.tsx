import type { Metadata } from "next";
import "./globals.css";
import { getSession } from "../../lib/session";
import NavBar from "../components/NavBar";

export const metadata: Metadata = {
  title: "Surtido",
  description: "Organizá tus compras y comidas del mes.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const session = await getSession();

  return (
    <html lang="es" className="h-full antialiased">
      <head>
        <link rel="stylesheet" href="https://unpkg.com/@phosphor-icons/web@2.1.1/src/regular/style.css" />
        <link rel="stylesheet" href="https://unpkg.com/@phosphor-icons/web@2.1.1/src/fill/style.css" />
        <link rel="stylesheet" href="https://unpkg.com/@phosphor-icons/web@2.1.1/src/bold/style.css" />
      </head>
      <body className="min-h-full bg-bg text-ink">
        {session.isLoggedIn && session.userId && (
          <NavBar displayName={session.displayName ?? session.username ?? "Cuenta"} />
        )}
        <div className="min-h-[calc(100vh-72px)]">{children}</div>
      </body>
    </html>
  );
}
