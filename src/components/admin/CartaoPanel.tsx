import { CARD_ETAPA_LABEL, type CardErroResumo, type CardResumo } from "@/lib/card-attempt";
import { fmtDateTime, tempoRelativo } from "@/lib/admin-format";
import { Panel } from "./kit";

/** "validação do cartão: Invalid card number." — onde parou e o motivo que o cliente viu. */
function erroCartaoTexto(e: CardErroResumo) {
  const onde = e.etapa ? CARD_ETAPA_LABEL[e.etapa] : "erro";
  return `${onde}: ${e.motivo ?? e.codigo ?? "sem detalhe"}`;
}

/** Tentativas de pagar no cartão no período: quantas, aprovadas, com erro e os últimos motivos. */
export function CartaoPanel({ c }: { c: CardResumo | undefined }) {
  return (
    <Panel title="Pagamento com cartão" description="Cada clique em Comprar Agora com cartão">
      {!c || c.tentativas + c.erros === 0 ? (
        <p className="text-sm text-[#667085]">Ninguém tentou pagar com cartão neste período.</p>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              { label: "Tentativas", n: c.tentativas, cor: "text-[#101828]" },
              { label: "Aprovadas", n: c.aprovados + c.pendentes, cor: "text-[#067647]" },
              { label: "Com erro", n: c.erros, cor: "text-[#b42318]" },
            ].map((k) => (
              <div key={k.label} className="rounded-lg bg-[#f9fafb] px-2 py-2.5">
                <p className={`text-lg font-semibold tabular-nums ${k.cor}`}>{k.n}</p>
                <p className="text-[11px] text-[#667085]">{k.label}</p>
              </div>
            ))}
          </div>
          {c.ultimosErros.length > 0 && (
            <ul className="mt-4 space-y-2.5">
              {c.ultimosErros.slice(0, 8).map((e, i) => (
                <li key={`${e.at}-${i}`} className="text-xs leading-snug">
                  <p className="text-[#344054]">
                    <b>{e.nome ?? "Sem nome"}</b>{" "}
                    <span className="text-[#98a2b3]" title={fmtDateTime(e.at)}>
                      · {tempoRelativo(e.at)}
                    </span>
                  </p>
                  <p className="mt-0.5 break-words text-[#b42318]">{erroCartaoTexto(e)}</p>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Panel>
  );
}
