import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { Moldura } from "@/components/loja/Moldura";
import { PaginaProduto } from "@/components/loja/PaginaProduto";
import { brand } from "@/lib/brand";
import { brl } from "@/lib/bundles";
import { FAQ } from "@/lib/faq";
import { metaTrack } from "@/lib/meta-pixel";
import { planSearchSchema } from "@/lib/plan-search";
import { faqJsonLd, productJsonLd, seo } from "@/lib/seo";
import { PRECO_UNIDADE, PRODUTO_NOME, getKit } from "@/lib/banheiro";

/** Página do produto. Aceita ?plano=<tamanho-descarga-cor> (ex.: m-torneira-preto) para abrir já na combinação. */
export const Route = createFileRoute("/produto")({
  validateSearch: planSearchSchema,
  head: () =>
    seo({
      path: "/produto",
      type: "product",
      title: `${PRODUTO_NOME} | a partir de ${brl(PRECO_UNIDADE)} com frete grátis | ${brand.name}`,
      description: `${PRODUTO_NOME}: banheiro para cachorro com escoamento direto para o ralo, em 3 tamanhos, com descarga por torneira ou timer. A partir de ${brl(PRECO_UNIDADE)} com frete grátis, 7 dias para desistir e 90 dias de garantia.`,
      image: "/og-image.jpg",
      imageAlt: PRODUTO_NOME,
      jsonLd: [...productJsonLd(getKit(undefined)), faqJsonLd(FAQ)],
    }),
  component: ProdutoPage,
});

function ProdutoPage() {
  const { plano } = Route.useSearch();
  useEffect(() => {
    const k = getKit(plano);
    metaTrack("ViewContent", { value: k.price, contentName: k.name });
  }, [plano]);
  return (
    <Moldura>
      <PaginaProduto kitInicial={plano} />
    </Moldura>
  );
}
