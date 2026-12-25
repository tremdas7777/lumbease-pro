import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Menu, ShoppingBag, X } from "lucide-react";
import { brand } from "@/lib/brand";
import { Logo } from "@/components/site/Logo";

const nav = [
  { href: "/produto", label: "Lumbease Cão" },
  { href: "/#como-funciona", label: "Como funciona" },
  { href: "/#tamanhos", label: "Tamanhos" },
  { href: "/faq", label: "Dúvidas" },
];

const link =
  "text-[14px] font-medium text-[var(--pm-ink-2)] transition-colors hover:text-[var(--pm-ink)]";

/**
 * Cabeçalho fixo (56 px no celular, 64 px no computador).
 * Celular: menu | logo | sacola, com os dois lados do mesmo tamanho.
 * Computador: logo à esquerda, menu no centro, rastreio e "Comprar" à direita.
 */
export function Header({ tone = "light" }: { tone?: "dark" | "light" }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  return (
    <header className="pm border-b border-[var(--pm-line)] bg-white/95 backdrop-blur-xl">
      {/* Largura total (sem o limite de 1280 px do conteúdo): logo e botões encostam nas bordas da tela. */}
      <div className="grid h-14 w-full grid-cols-[1fr_auto_1fr] items-center px-5 sm:px-8 lg:h-16 lg:px-12">
        {/* Esquerda: menu (celular) ou logo (computador). */}
        <div className="flex items-center">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="-ml-2 grid h-10 w-10 place-items-center text-[var(--fg)] lg:hidden"
            aria-label={open ? "Fechar menu" : "Abrir menu"}
            aria-expanded={open}
          >
            {open ? (
              <X className="h-[22px] w-[22px]" strokeWidth={1.7} />
            ) : (
              <Menu className="h-[22px] w-[22px]" strokeWidth={1.7} />
            )}
          </button>
          <Link to="/" aria-label={`${brand.name}, início`} className="hidden lg:block">
            <Logo size="sm" tone={tone === "light" ? "dark" : "light"} />
          </Link>
        </div>

        {/* Centro: logo (celular) ou menu (computador). */}
        <Link
          to="/"
          aria-label={`${brand.name}, início`}
          onClick={() => setOpen(false)}
          className="lg:hidden"
        >
          <Logo size="sm" tone={tone === "light" ? "dark" : "light"} />
        </Link>
        <nav className="hidden items-center gap-9 lg:flex" aria-label="Principal">
          {nav.map((n) => (
            <a key={n.href} href={n.href} className={link}>
              {n.label}
            </a>
          ))}
        </nav>

        {/* Direita. */}
        <div className="flex items-center justify-end gap-6">
          <a href="/rastreio" className={`hidden lg:inline ${link}`}>
            Rastrear pedido
          </a>
          <a
            href="/produto"
            className="hidden h-10 items-center rounded-[6px] bg-[var(--pm-ink)] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[#2b2b2a] lg:inline-flex"
          >
            Comprar
          </a>
          <a
            href="/produto"
            className="-mr-2 grid h-10 w-10 place-items-center text-[var(--fg)] lg:hidden"
            aria-label="Comprar o banheiro inteligente para cachorro"
          >
            <ShoppingBag className="h-[22px] w-[22px]" strokeWidth={1.7} />
          </a>
        </div>
      </div>

      {open && (
        <nav className="h-[calc(100svh-3.5rem)] px-5 pb-10 pt-4 sm:px-8 lg:hidden" aria-label="Menu">
          <ul>
            {[
              ...nav,
              { href: "/rastreio", label: "Rastrear pedido" },
              { href: "/contato", label: "Contato" },
              { href: "/sobre", label: "Sobre a Lumbease Pro" },
            ].map((n, i) => (
              <li key={n.href} className="fade-up" style={{ animationDelay: `${i * 40}ms` }}>
                <a
                  href={n.href}
                  onClick={() => setOpen(false)}
                  className="block border-b border-[var(--pm-line)] py-4 text-[20px] font-medium"
                >
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
