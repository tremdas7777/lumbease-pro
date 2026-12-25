import { createFileRoute } from "@tanstack/react-router";
import { Moldura } from "@/components/loja/Moldura";
import { PaginaHome } from "@/components/loja/Home";
import { brand } from "@/lib/brand";
import { brl } from "@/lib/bundles";
import { FAQ } from "@/lib/faq";
import { faqJsonLd, seo, storeJsonLd } from "@/lib/seo";
import { PRECO_UNIDADE, PRODUTO_NOME } from "@/lib/banheiro";

/** Home: apresenta a loja e o banheiro; os botões levam para /produto. */
export const Route = createFileRoute("/")({
  head: () =>
    seo({
      path: "/",
      title: `${brand.name} | Banheiro inteligente para cachorro: o xixi vai direto para o ralo`,
      description: `${brand.name}: ${PRODUTO_NOME}, o banheiro para cachorro que leva o xixi direto para o ralo. Sem tapete higiênico, sem cheiro e com as patinhas secas. A partir de ${brl(PRECO_UNIDADE)} com frete grátis.`,
      image: "/og-image.jpg",
      imageAlt: PRODUTO_NOME,
      jsonLd: [...storeJsonLd(), faqJsonLd(FAQ.slice(0, 5))],
    }),
  component: Home,
});

function Home() {
  return (
    <Moldura>
      <PaginaHome />
    </Moldura>
  );
}
