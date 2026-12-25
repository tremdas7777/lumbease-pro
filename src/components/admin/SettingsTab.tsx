/** Configurações do /admin, agrupadas por assunto (pagamento, anúncios, envio, atendimento). */
import type { ReactNode } from "react";
import { FinanceiroCard } from "./FinanceiroCard";
import { MetaPixelCard } from "./MetaPixelCard";
import { PushcutCard } from "./PushcutCard";
import { PixGatewayCard } from "./PixGatewayCard";
import { RastrocodeCard } from "./RastrocodeCard";
import { UtmifyCard } from "./UtmifyCard";
import { WhatsappCard } from "./WhatsappCard";
import { PageHeader } from "./kit";

function Grupo({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-4 border-t border-[#e4e7ec] py-8 first:border-t-0 first:pt-0 lg:grid-cols-[280px_1fr] lg:gap-10">
      <div>
        <h2 className="text-[15px] font-semibold text-[#101828]">{title}</h2>
        <p className="mt-1 text-[13px] leading-relaxed text-[#667085]">{description}</p>
      </div>
      <div className="flex min-w-0 flex-col gap-4">{children}</div>
    </section>
  );
}

export function SettingsTab({ password }: { password: string }) {
  return (
    <div>
      <PageHeader
        title="Configurações"
        description="Pagamento, integrações e atendimento da loja. As mudanças valem na hora."
      />
      <Grupo
        title="Pagamentos"
        description="Quem gera o Pix dos pedidos e se o cartão de crédito aparece no checkout."
      >
        <PixGatewayCard password={password} />
      </Grupo>
      <Grupo
        title="Anúncios e rastreamento"
        description="O pixel do Meta recebe visitas, checkout e compras, para os anúncios saberem o que vendeu. A UTMify recebe cada Pix gerado e cada venda aprovada (cole o token da API abaixo); o pixel dela já roda na loja."
      >
        <UtmifyCard password={password} />
        <MetaPixelCard password={password} />
      </Grupo>
      <Grupo
        title="Lucro"
        description="Conta de anúncios do Meta, taxas e custos. A visão geral usa isso para mostrar gasto, ROAS, lucro e margem."
      >
        <FinanceiroCard password={password} />
      </Grupo>
      <Grupo
        title="Notificações"
        description="Aviso no celular a cada venda gerada e a cada venda aprovada, com o valor."
      >
        <PushcutCard password={password} />
      </Grupo>
      <Grupo
        title="Envio dos pedidos"
        description="Os pedidos pagos seguem para a logística e o rastreio volta para o cliente."
      >
        <RastrocodeCard password={password} />
      </Grupo>
      <Grupo
        title="Atendimento"
        description="O botão de WhatsApp que aparece no site para tirar dúvidas."
      >
        <WhatsappCard password={password} />
      </Grupo>
    </div>
  );
}
