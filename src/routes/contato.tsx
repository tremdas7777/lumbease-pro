import { createFileRoute } from "@tanstack/react-router";
import { seo } from "@/lib/seo";
import { SiteLayout } from "@/components/site/Layout";
import { brand } from "@/lib/brand";

export const Route = createFileRoute("/contato")({
  head: () =>
    seo({
      path: "/contato",
      title: "Contato e atendimento | Lumbease Pro",
      description:
        "Fale com a Lumbease Pro: dúvidas sobre o banheiro para cachorro, tamanho, pedidos, entrega e trocas.",
    }),
  component: Page,
});

/** Atendimento sem WhatsApp (tirado em 25/12/2026): e-mail de brand.email + rastreio. */
function Page() {
  const email = brand.email as string;
  return (
    <SiteLayout>
      <section className="pm bg-white">
        <div className="pm-wrap grid gap-14 pb-24 pt-32 md:pb-32 md:pt-40 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="pm-label">Atendimento</p>
            <h1 className="pm-display mt-5 text-[44px] sm:text-[60px]">Estamos aqui para ajudar.</h1>
            <p className="mt-6 max-w-md text-[16px] leading-[1.6] text-[var(--pm-mute)]">
              Dúvidas sobre o tamanho, o seu pedido, a entrega ou uma troca? Fale com a gente.
            </p>
          </div>
          <dl className="border-t border-[var(--pm-line)] lg:col-span-6">
            {email && (
              <div className="border-b border-[var(--pm-line)] py-6">
                <dt className="pm-label">E-mail</dt>
                <dd className="mt-2 text-[18px] font-semibold">
                  <a href={`mailto:${email}`} className="pm-link">
                    {email}
                  </a>
                </dd>
              </div>
            )}
            <div className="border-b border-[var(--pm-line)] py-6">
              <dt className="pm-label">Seu pedido</dt>
              <dd className="mt-2 text-[16px] text-[var(--pm-ink-2)]">
                Acompanhe a entrega em{" "}
                <a href="/rastreio" className="pm-link">
                  Rastrear pedido
                </a>
                , com o CPF de quem comprou.
              </dd>
            </div>
            <div className="border-b border-[var(--pm-line)] py-6">
              <dt className="pm-label">Dúvidas sobre o banheiro</dt>
              <dd className="mt-2 text-[16px] text-[var(--pm-ink-2)]">
                Veja as{" "}
                <a href="/faq" className="pm-link">
                  perguntas frequentes
                </a>
                .
              </dd>
            </div>
            {(brand.cnpj as string) && (
              <div className="border-b border-[var(--pm-line)] py-6">
                <dt className="pm-label">Empresa</dt>
                <dd className="mt-2 text-[16px] text-[var(--pm-ink-2)]">
                  {brand.name} · CNPJ {brand.cnpj}
                </dd>
              </div>
            )}
          </dl>
        </div>
      </section>
    </SiteLayout>
  );
}
