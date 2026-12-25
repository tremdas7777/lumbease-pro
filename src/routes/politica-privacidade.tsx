import { createFileRoute } from "@tanstack/react-router";
import { seo } from "@/lib/seo";
import { PolicyPage } from "@/components/site/PolicyPage";
import { brand } from "@/lib/brand";

export const Route = createFileRoute("/politica-privacidade")({
  head: () =>
    seo({
      path: "/politica-privacidade",
      title: "Política de Privacidade | Lumbease Pro",
      description:
        "Quais dados a Lumbease Pro coleta na compra, para que usa, com quem compartilha e como você pede acesso ou exclusão, conforme a LGPD.",
    }),
  component: () => (
    <PolicyPage
      title="Política de Privacidade"
      intro={`A ${brand.name} respeita e protege os seus dados de acordo com a LGPD.`}
    >
      <h2>Dados coletados</h2>
      <p>
        Coletamos apenas os dados necessários para processar pedidos, enviar produtos e oferecer
        suporte.
      </p>
      <h2>Uso dos dados</h2>
      <ul>
        <li>Processamento de pedidos e pagamentos</li>
        <li>Envio dos produtos e comunicação sobre o pedido</li>
        <li>Suporte ao cliente</li>
      </ul>
      <h2>Segurança</h2>
      <p>Utilizamos criptografia, SSL e provedores certificados para proteger suas informações.</p>
      <h2>Seus direitos</h2>
      <p>
        Você pode solicitar acesso, correção ou exclusão dos seus dados pela <a href="/contato">página de contato</a>.
      </p>
    </PolicyPage>
  ),
});
