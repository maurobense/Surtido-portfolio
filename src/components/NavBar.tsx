"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "../app/login/actions";

const links = [
  { href: "/", label: "Hoy", icon: "ph-house" },
  { href: "/inventario", label: "Inventario", icon: "ph-basket" },
  { href: "/recetas", label: "Recetas", icon: "ph-book-open" },
  { href: "/surtido", label: "Surtido", icon: "ph-shopping-cart" },
  { href: "/presupuesto", label: "Presupuesto", icon: "ph-wallet" },
  { href: "/historial", label: "Historial", icon: "ph-clock-counter-clockwise" },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function NavBar({ displayName }: { displayName: string }) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-20 border-b border-stone-200 bg-surface/95 shadow-sm backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
        <Link
          href="/"
          className="flex min-h-11 items-center gap-2 rounded-sm px-2 pr-3 font-display text-[21px] font-semibold text-ink hover:bg-tomate-100 hover:text-tomate-700 hover:no-underline"
        >
          <span className="h-8 w-8 rounded-sm bg-gradient-to-br from-tomate-400 to-tomate-600 shadow-sm" aria-hidden="true" />
          Surtido
        </Link>

        <nav className="flex min-w-0 flex-1 gap-1 overflow-x-auto" aria-label="Principal">
          {links.map((link) => {
            const active = isActive(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 items-center gap-2 whitespace-nowrap rounded-sm px-3 text-sm font-semibold transition hover:bg-tomate-100 hover:text-tomate-700 hover:no-underline ${
                  active ? "bg-tomate-100 text-tomate-700 shadow-sm" : "text-stone-700"
                }`}
              >
                <i className={`ph ${link.icon} text-[17px]`} aria-hidden="true" />
                {link.label}
              </Link>
            );
          })}
        </nav>

        <span className="hidden max-w-32 truncate text-sm font-bold text-stone-600 xl:block" title={displayName}>
          {displayName}
        </span>

        <form action={logout}>
          <button
            type="submit"
            className="flex min-h-11 items-center gap-2 whitespace-nowrap rounded-sm px-3 text-sm font-semibold text-stone-500 transition hover:bg-guindilla-100 hover:text-guindilla-700"
          >
            <i className="ph ph-sign-out text-[17px]" aria-hidden="true" />
            Salir
          </button>
        </form>
      </div>
    </header>
  );
}

