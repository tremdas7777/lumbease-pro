import { Link } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { brand } from "@/lib/brand";
import { FREE_SHIPPING_LABEL } from "@/lib/bundles";

type FooterLink = { label: string; href: string };

const produtoLinks: FooterLink[] = [
  { label: "Banheiro Lumbease Cão", href: "/produto" },
  { label: "Como funciona", href: "/#como-funciona" },
  { label: "Ficha técnica", href: "/produto#ficha" },
  { label: "Comprar", href: "/produto" },
];

const ajudaLinks: FooterLink[] = [
  { label: "Perguntas frequentes", href: "/faq" },
  { label: "Rastrear pedido", href: "/rastreio" },
  { label: "Contato", href: "/contato" },
  { label: "Sobre a Lumbease Pro", href: "/sobre" },
];

const politicaLinks: FooterLink[] = [
  { label: "Envio", href: "/politica-envio" },
  { label: "Trocas e devoluções", href: "/politica-reembolso" },
  { label: "Privacidade", href: "/politica-privacidade" },
];

function LinkList({ links }: { links: FooterLink[] }) {
  return (
    <ul className="space-y-3">
      {links.map((item) => (
        <li key={item.label}>
          <a href={item.href} className="text-[14px] text-[var(--pm-mute)] transition-colors hover:text-[var(--pm-ink)]">
            {item.label}
          </a>
        </li>
      ))}
    </ul>
  );
}

/** No celular vira sanfona fechada; no computador, coluna aberta. */
function FooterColumn({ title, links }: { title: string; links: FooterLink[] }) {
  return (
    <>
      <details className="group border-b border-[var(--pm-line-2)] py-4 md:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between text-[14px] font-semibold [&::-webkit-details-marker]:hidden">
          {title}
          <ChevronDown className="h-4 w-4 text-[var(--pm-mute)] transition group-open:rotate-180" />
        </summary>
        <div className="pt-4">
          <LinkList links={links} />
        </div>
      </details>
      <div className="hidden md:block">
        <h4 className="mb-5 text-[14px] font-semibold text-[var(--pm-ink)]">{title}</h4>
        <LinkList links={links} />
      </div>
    </>
  );
}

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="pm mt-auto border-t border-[var(--pm-line)] bg-[var(--pm-stone)]">
      <div className="pm-wrap pt-16 md:pt-20">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:gap-12">
          <div>
            <Link to="/" aria-label={`${brand.name}, início`} className="inline-block">
              <Logo size="md" />
            </Link>
            <p className="mt-5 max-w-xs text-[14px] leading-[1.6] text-[var(--pm-mute)]">
              Banheiro inteligente para cachorro, com o xixi direto para o ralo. {brand.manufacturerTagline}.
            </p>
          </div>
          <div className="border-t border-[var(--pm-line-2)] md:contents md:border-0">
            <FooterColumn title="Produto" links={produtoLinks} />
            <FooterColumn title="Ajuda" links={ajudaLinks} />
            <FooterColumn title="Políticas" links={politicaLinks} />
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-[var(--pm-line-2)] py-7 text-[12.5px] text-[var(--pm-mute)] md:flex-row md:items-center md:justify-between">
          <p>
            © {year} {brand.name}{brand.cnpj && ` · CNPJ ${brand.cnpj}`}. {FREE_SHIPPING_LABEL}.
          </p>
          <p>Pix e cartão de crédito · Site seguro</p>
        </div>
      </div>
    </footer>
  );
}
