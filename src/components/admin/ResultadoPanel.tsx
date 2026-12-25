/** Resultado do período no estilo da UTMify: gasto com anúncios, ROAS, lucro, margem e custos. */
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Coins, Megaphone, PiggyBank, Percent, Target, TrendingUp } from "lucide-react";
import type { AdminOrder } from "@/lib/admin.functions";
import { brlCents } from "@/lib/admin-format";
import { calcularResultado, FIN_PADRAO, type FinConfig } from "@/lib/financeiro";
import { getResultadoAdmin } from "@/lib/financeiro.functions";
import { cn } from "@/lib/utils";
import { Kpi, Panel } from "./kit";

type Gasto = {
  cfg: FinConfig;
  gastoCents: number;
  configurado: boolean;
  erros: string[];
  contas: { id: string; nome: string | null; gastoCents: number }[];
  manual?: { cents: number; dias: number };
};

const num = (v: number | null, casas = 2) =>
  v === null
    ? "—"
    : v.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });

export function ResultadoPanel({
  password,
  days,
  orders,
  periodoTexto,
  onConfigurar,
}: {
  password: string;
  days: number;
  orders: AdminOrder[];
  periodoTexto: string;
  onConfigurar?: () => void;
}) {
  const resultadoFn = useServerFn(getResultadoAdmin);
  const [g, setG] = useState<Gasto | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!password) return;
    let vivo = true;
    const carregar = () =>
      resultadoFn({ data: { password, days } })
        .then((r) => {
          if (!vivo) return;
          setG(r);
          setErro(null);
        })
        .catch((e) => vivo && setErro(e instanceof Error ? e.message : "Erro ao buscar o gasto"));
    carregar();
    const t = setInterval(carregar, 120_000);
    return () => {
      vivo = false;
      clearInterval(t);
    };
  }, [password, days, resultadoFn]);

  const cfg = g?.cfg ?? FIN_PADRAO;
  const r = useMemo(() => calcularResultado(orders, g?.gastoCents ?? 0, cfg), [orders, g, cfg]);
  const semCustos = Object.values(cfg).every((v) => !v);
  const positivo = r.lucro >= 0;

  const linhas: { label: string; valor: number; sinal: "+" | "-" | "=" }[] = [
    { label: "Faturamento bruto", valor: r.faturamentoBruto, sinal: "+" },
    { label: "Taxas do gateway", valor: r.taxasGateway, sinal: "-" },
    { label: "Imposto da loja", valor: r.imposto, sinal: "-" },
    { label: `Custo dos produtos (${r.unidades} un.)`, valor: r.custoProdutos, sinal: "-" },
    { label: "Custo de envio", valor: r.custoEnvio, sinal: "-" },
    { label: "Gasto com anúncios", valor: r.gastoAds, sinal: "-" },
    { label: "Imposto nos anúncios", valor: r.impostoAds, sinal: "-" },
    { label: "Lucro", valor: r.lucro, sinal: "=" },
  ];

  return (
    <Panel
      className="mt-4"
      title="Resultado"
      description={`Gasto com anúncios, custos e lucro ${periodoTexto}`}
      action={
        g?.configurado ? null : (
          <button
            type="button"
            onClick={onConfigurar}
            className="text-[13px] font-medium text-[var(--adm-brand)] hover:underline"
          >
            Ligar conta de anúncios
          </button>
        )
      }
    >
      {(erro || g?.erros.length || !g?.configurado || semCustos) && (
        <div className="mb-4 space-y-1 rounded-lg border border-[#fedf89] bg-[#fffaeb] px-4 py-3 text-[13px] text-[#93370d]">
          {erro && <p>{erro}</p>}
          {g && !g.configurado && (
            <p>
              Sem conta de anúncios ligada: o gasto aparece como R$ 0. Ligue em Configurações →
              Lucro.
            </p>
          )}
          {semCustos && (
            <p>Taxas e custos ainda estão zerados: o lucro está sem esses descontos.</p>
          )}
          {g?.erros.map((e) => (
            <p key={e}>{e}</p>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
        <Kpi
          tone="brand"
          label="Lucro"
          icon={<PiggyBank />}
          value={<span className={cn(!positivo && "text-[#fecdca]")}>{brlCents(r.lucro)}</span>}
          hint={`margem ${r.margem === null ? "—" : `${num(r.margem, 1)}%`}`}
        />
        <Kpi
          label="Gastos com anúncios"
          icon={<Megaphone />}
          value={brlCents(r.gastoTotal)}
          hint={
            r.impostoAds
              ? `${brlCents(r.gastoAds)} + imposto`
              : g?.manual
                ? "digitado à mão"
                : "valor do Meta"
          }
        />
        <Kpi
          label="ROAS"
          icon={<TrendingUp />}
          value={r.roas === null ? "—" : num(r.roas)}
          hint="faturamento ÷ gasto"
        />
        <Kpi
          label="Faturamento líquido"
          icon={<Coins />}
          value={brlCents(r.faturamentoLiquido)}
          hint={`bruto ${brlCents(r.faturamentoBruto)}`}
        />
        <Kpi
          label="CPA"
          icon={<Target />}
          value={r.cpa === null ? "—" : brlCents(r.cpa)}
          hint={`${r.vendasPrincipais} ${r.vendasPrincipais === 1 ? "venda" : "vendas"} · ROI ${r.roi === null ? "—" : `${num(r.roi, 0)}%`}`}
        />
        <Kpi
          label="Vendas pendentes"
          icon={<Percent />}
          value={brlCents(r.pendentesCents)}
          hint={`${r.pendentes} aguardando pagamento`}
        />
      </div>

      <div className="mt-5 overflow-hidden rounded-lg border border-[#eef0f3]">
        {linhas.map((l) => (
          <div
            key={l.label}
            className={cn(
              "flex items-center justify-between px-4 py-2.5 text-[13px]",
              l.sinal === "="
                ? "border-t border-[#e4e7ec] bg-[#f9fafb] font-semibold text-[#101828]"
                : "text-[#475467] [&:not(:first-child)]:border-t [&:not(:first-child)]:border-[#f2f4f7]",
            )}
          >
            <span>{l.label}</span>
            <span
              className={cn(
                "tabular-nums",
                l.sinal === "-" && l.valor > 0 && "text-[#b42318]",
                l.sinal === "=" && (positivo ? "text-[#067647]" : "text-[#b42318]"),
              )}
            >
              {l.sinal === "-" && l.valor > 0 ? "− " : ""}
              {brlCents(l.valor)}
            </span>
          </div>
        ))}
      </div>
      {g?.contas.length ? (
        <p className="mt-3 text-xs text-[#667085]">
          Gasto lido do Meta:{" "}
          {g.contas.map((c) => `${c.nome ?? `act_${c.id}`} ${brlCents(c.gastoCents)}`).join(" · ")}
        </p>
      ) : null}
      {g?.manual ? (
        <p className="mt-3 text-xs text-[#667085]">
          Gasto digitado à mão: {brlCents(g.manual.cents)} em {g.manual.dias}{" "}
          {g.manual.dias === 1 ? "dia" : "dias"} do período (Configurações → Lucro).
        </p>
      ) : null}
    </Panel>
  );
}
