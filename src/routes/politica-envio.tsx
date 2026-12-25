import { createFileRoute } from "@tanstack/react-router";
import { seo } from "@/lib/seo";
import { PolicyPage } from "@/components/site/PolicyPage";
import { brand } from "@/lib/brand";
import { brl } from "@/lib/bundles";
import { FRETES } from "@/lib/pix.functions";

export const Route = createFileRoute("/politica-envio")({
  head: () =>
    seo({
      path: "/politica-envio",
      title: "Política de Envio e prazos de entrega | Lumbease Pro",
      description:
        "Envio para todo o Brasil com rastreio: despacho em até 1 dia útil, frete grátis em todos os kits e prazos de cada opção de frete.",
    }),
  component: () => (
    <PolicyPage title="Política de Envio" intro="Enviamos para todo o Brasil com rastreamento.">
      <h2>Prazo de envio</h2>
      <p>Os pedidos são processados em até 1 dia útil após a confirmação do pagamento.</p>
      <h2>Prazo de entrega</h2>
      <p>Depois do envio, o prazo depende do frete escolhido no checkout:</p>
      <ul>
        {FRETES.map((f) => (
          <li key={f.id}>
            {f.name}: {f.eta}
            {f.price ? ` (${brl(f.price)})` : ` (em qualquer compra)`}
          </li>
        ))}
      </ul>
      <h2>Rastreamento</h2>
      <p>
        Assim que o pedido é despachado, ele recebe um código de rastreio. Você acompanha a entrega
        a qualquer momento na página <a href="/rastreio">Rastrear pedido</a>, com o CPF de quem
        comprou.
      </p>
      <h2>Frete</h2>
      <p>
        O frete é grátis para todo o Brasil em qualquer compra. Se quiser receber mais rápido, você
        escolhe no checkout o Frete Padrão ou o Frete Express, com o valor exibido antes do
        pagamento.
      </p>
    </PolicyPage>
  ),
});
