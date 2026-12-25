// Resultado da loja no estilo da UTMify: faturamento, taxas, imposto, custos, gasto com anúncios,
// lucro, margem, ROAS, ROI e CPA. Só contas (sem banco), usado no /admin e nos testes.
import { getBundle, parseBundleId } from "@/lib/bundles";

/** Custos e taxas cadastrados no /admin (valores em reais e percentuais de 0 a 100). */
export type FinConfig = {
  /** Taxa do gateway no Pix: percentual sobre a venda + valor fixo por venda paga. */
  pixPct: number;
  pixFixo: number;
  /** Taxa do cartão (Legacy): percentual + fixo por venda paga. */
  cartaoPct: number;
  cartaoFixo: number;
  /** Antecipação do cartão (recebe em D+2): percentual sobre o que sobra da venda depois da taxa. */
  antecipacaoPct: number;
  /** Imposto sobre o faturamento (Simples, MEI etc.). */
  impostoPct: number;
  /** Imposto cobrado pelo Meta em cima do gasto com anúncios (no Brasil costuma ser 12,15%). */
  impostoAdsPct: number;
  /** Custo de cada relógio (produto + embalagem). */
  custoUnidade: number;
  /** Custo de cada item extra do checkout (ex.: kit de pulseiras). */
  custoExtra: number;
  /** Custo de envio por pedido (frete pago pela loja). */
  custoEnvio: number;
};

export const FIN_PADRAO: FinConfig = {
  pixPct: 0,
  pixFixo: 0,
  cartaoPct: 0,
  cartaoFixo: 0,
  antecipacaoPct: 0,
  impostoPct: 0,
  impostoAdsPct: 0,
  custoUnidade: 0,
  custoExtra: 0,
  custoEnvio: 0,
};

/** Pedido no formato que o /admin já recebe (só o que a conta usa). */
export type FinPedido = {
  status: string;
  amount_cents: number;
  bundle_id: string;
  customer?: {
    method?: "pix" | "card";
    bumps?: unknown[];
    bump?: unknown;
    upsellOf?: string;
    upsellItems?: string[];
    testOf?: string;
  } | null;
};

export type FinResultado = {
  vendas: number;
  /** Vendas principais pagas (sem os upsells), base do CPA. */
  vendasPrincipais: number;
  pendentes: number;
  pendentesCents: number;
  faturamentoBruto: number;
  taxasGateway: number;
  faturamentoLiquido: number;
  imposto: number;
  unidades: number;
  custoProdutos: number;
  custoEnvio: number;
  /** Gasto informado pelo Meta (sem o imposto). */
  gastoAds: number;
  impostoAds: number;
  /** Gasto total com anúncios (com o imposto). */
  gastoTotal: number;
  lucro: number;
  /** Lucro ÷ faturamento bruto (%). */
  margem: number | null;
  /** Faturamento bruto ÷ gasto total. */
  roas: number | null;
  /** Lucro ÷ gasto total (%). */
  roi: number | null;
  /** Gasto total ÷ vendas principais (centavos). */
  cpa: number | null;
};

const pago = (status: string) => status === "paid";
const pctDe = (cents: number, pct: number) => Math.round((cents * pct) / 100);
const reais = (v: number) => Math.round(v * 100);

/** Unidades do produto e extras de um pedido pago. */
export function itensDoPedido(o: FinPedido): { unidades: number; extras: number } {
  const c = o.customer ?? {};
  if (c.upsellOf) {
    // Pós-compra: só o "kit" (mais 1 unidade) leva produto; seguro e envio expresso não.
    const itens = c.upsellItems ?? ["kit"];
    return { unidades: itens.includes("kit") ? 1 : 0, extras: 0 };
  }
  const bid = parseBundleId(o.bundle_id);
  const unidades = bid ? (getBundle(bid).unidades ?? 1) : 1;
  const extras = Array.isArray(c.bumps) ? c.bumps.length : c.bump ? 1 : 0;
  return { unidades, extras };
}

/** Conta tudo a partir dos pedidos do período e do gasto do Meta (em centavos). */
export function calcularResultado(
  pedidos: FinPedido[],
  gastoAdsCents: number,
  cfg: FinConfig,
): FinResultado {
  const validos = pedidos.filter((o) => !o.customer?.testOf);
  const pagos = validos.filter((o) => pago(o.status));
  const abertos = validos.filter(
    (o) => !pago(o.status) && !["expired", "refused", "refunded"].includes(o.status),
  );

  let faturamentoBruto = 0;
  let taxasGateway = 0;
  let unidades = 0;
  let extras = 0;
  let pedidosComEnvio = 0;
  for (const o of pagos) {
    faturamentoBruto += o.amount_cents;
    const cartao = o.customer?.method === "card";
    if (cartao) {
      const taxa = pctDe(o.amount_cents, cfg.cartaoPct) + reais(cfg.cartaoFixo);
      const antecipacao = pctDe(Math.max(0, o.amount_cents - taxa), cfg.antecipacaoPct);
      taxasGateway += taxa + antecipacao;
    } else {
      taxasGateway += pctDe(o.amount_cents, cfg.pixPct) + reais(cfg.pixFixo);
    }
    const it = itensDoPedido(o);
    unidades += it.unidades;
    extras += it.extras;
    if (!o.customer?.upsellOf) pedidosComEnvio++;
  }

  const imposto = pctDe(faturamentoBruto, cfg.impostoPct);
  const custoProdutos = unidades * reais(cfg.custoUnidade) + extras * reais(cfg.custoExtra);
  const custoEnvio = pedidosComEnvio * reais(cfg.custoEnvio);
  const gastoAds = Math.max(0, Math.round(gastoAdsCents));
  const impostoAds = pctDe(gastoAds, cfg.impostoAdsPct);
  const gastoTotal = gastoAds + impostoAds;
  const faturamentoLiquido = faturamentoBruto - taxasGateway;
  const lucro = faturamentoLiquido - imposto - custoProdutos - custoEnvio - gastoTotal;

  return {
    vendas: pagos.length,
    vendasPrincipais: pedidosComEnvio,
    pendentes: abertos.length,
    pendentesCents: abertos.reduce((t, o) => t + o.amount_cents, 0),
    faturamentoBruto,
    taxasGateway,
    faturamentoLiquido,
    imposto,
    unidades,
    custoProdutos,
    custoEnvio,
    gastoAds,
    impostoAds,
    gastoTotal,
    lucro,
    margem: faturamentoBruto > 0 ? (lucro / faturamentoBruto) * 100 : null,
    roas: gastoTotal > 0 ? faturamentoBruto / gastoTotal : null,
    roi: gastoTotal > 0 ? (lucro / gastoTotal) * 100 : null,
    cpa: gastoTotal > 0 && pedidosComEnvio > 0 ? Math.round(gastoTotal / pedidosComEnvio) : null,
  };
}

/** Lê a configuração salva (JSON), completando o que faltar com zero. */
export function lerFinConfig(raw: unknown): FinConfig {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const out = { ...FIN_PADRAO };
  for (const k of Object.keys(FIN_PADRAO) as (keyof FinConfig)[]) {
    const v = Number(o[k]);
    out[k] = Number.isFinite(v) && v >= 0 ? v : 0;
  }
  return out;
}
