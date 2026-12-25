import { createFileRoute } from "@tanstack/react-router";
import { seo } from "@/lib/seo";
import { PolicyPage } from "@/components/site/PolicyPage";
import { brand } from "@/lib/brand";

export const Route = createFileRoute("/politica-reembolso")({
  head: () =>
    seo({
      path: "/politica-reembolso",
      title: "Trocas, devoluções e reembolso | Lumbease Pro",
      description:
        "Como trocar ou devolver o seu banheiro para cachorro: 7 dias para desistir da compra, 90 dias de garantia contra defeito e prazos de reembolso no Pix e no cartão.",
    }),
  component: () => (
    <PolicyPage
      title="Política de Trocas e Reembolso"
      intro="Garantia conforme o Código de Defesa do Consumidor."
    >
      <h2>Direito de arrependimento</h2>
      <p>
        Você tem até 7 dias após o recebimento do produto para desistir da compra, conforme o art.
        49 do CDC.
      </p>
      <h2>Produto com defeito ou avariado</h2>
      <p>
        Se o produto chegar com defeito de fabricação ou danificado no transporte, fale com a gente
        em até 7 dias após o recebimento, com fotos ou vídeo do problema. Trocamos por um novo do
        mesmo modelo, sujeito à disponibilidade em estoque, ou devolvemos o valor.
      </p>
      <h2>Como solicitar</h2>
      <p>
        Fale com a gente pela <a href="/contato">página de contato</a> com o número do pedido. Na desistência dentro dos
        7 dias, o frete de devolução é por nossa conta.
      </p>
      <h2>Prazo de reembolso</h2>
      <p>
        O reembolso é processado em até 7 dias úteis após o recebimento do produto em nosso centro
        de distribuição.
      </p>
    </PolicyPage>
  ),
});
