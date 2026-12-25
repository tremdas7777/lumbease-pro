import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { SiteLayout } from "@/components/site/Layout";
import { brand } from "@/lib/brand";
import { seo } from "@/lib/seo";
import { FOTOS, PRODUTO_NOME } from "@/lib/banheiro";

export const Route = createFileRoute("/sobre")({
  head: () =>
    seo({
      path: "/sobre",
      title: `Sobre a ${brand.name} | Banheiro inteligente para cachorro`,
      description: `Conheça a ${brand.name}, loja que revende o ${PRODUTO_NOME}, o banheiro para cachorro com escoamento direto para o ralo. Envio rastreado para todo o Brasil.`,
    }),
  component: Page,
});

const VALORES = [
  ["Produto original", "Revendemos o banheiro original do fabricante, a Weasy, com garantia e atendimento nossos."],
  [
    "Envio rastreado",
    "Pedidos despachados em até 1 dia útil, com código de rastreio para acompanhar a entrega.",
  ],
  [
    "Chegou com defeito?",
    "90 dias de garantia contra defeito de fabricação, e troca se chegar avariado no transporte.",
  ],
  [
    "7 dias para desistir",
    "Você pode devolver em até 7 dias depois de receber, como garante o Código de Defesa do Consumidor.",
  ],
] as const;

function Page() {
  return (
    <SiteLayout>
      <section className="container-edge grid items-center gap-10 py-16 md:grid-cols-2 md:py-24 lg:gap-16">
        <div>
          <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[var(--acc-txt)]">
            Sobre
          </p>
          <h1 className="xp-h1 mt-3 text-[2.6rem] leading-[1.03] md:text-[3.4rem]">
            Uma casa limpa <em>para quem tem cachorro.</em>
          </h1>
          <p className="mt-6 max-w-lg text-[16.5px] leading-relaxed text-[var(--fg-2)]">
            A {brand.name} nasceu de um incômodo que todo tutor conhece: tapete higiênico encharcado,
            cheiro pela casa e mais um pacote para comprar todo mês. Por isso vendemos o {PRODUTO_NOME},
            fabricado pela Weasy, que leva o xixi direto para o ralo.
          </p>
          <p className="mt-4 max-w-lg text-[16.5px] leading-relaxed text-[var(--fg-2)]">
            Você compra com frete grátis, paga no Pix ou no cartão e acompanha a entrega pelo
            rastreio. Dúvidas? Fale com a gente pela página de contato.
          </p>
          <Link to="/" className="bt-btn mt-8">
            Conhecer o banheiro <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {[
            [FOTOS.produto, "Cachorro no banheiro, com a mangueira no ralo"],
            [FOTOS.preto, "Banheiro preto, tamanho Grande"],
            [FOTOS.torneira, "Banheiro com conexão para torneira"],
            [FOTOS.timer, "Banheiro com timer de descarga"],
          ].map(([src, alt], i) => (
            <img
              key={src}
              src={src}
              alt={alt}
              loading="lazy"
              className={`aspect-square w-full rounded-xl object-cover ${i % 2 ? "translate-y-6" : ""}`}
            />
          ))}
        </div>
      </section>
      <section className="border-t border-[var(--line)] bg-[var(--band)]">
        <div className="container-edge grid gap-8 py-14 sm:grid-cols-2 lg:grid-cols-4">
          {VALORES.map(([t, d]) => (
            <div key={t} className="border-l-2 border-[var(--pr-brasa)] pl-4">
              <h2 className="font-sans text-[16px] font-bold tracking-normal text-[var(--fg)]">{t}</h2>
              <p className="mt-2 text-[14px] leading-relaxed text-[var(--fg-2)]">{d}</p>
            </div>
          ))}
        </div>
      </section>
    </SiteLayout>
  );
}
