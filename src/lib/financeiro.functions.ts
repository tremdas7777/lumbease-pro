// /admin: custos e taxas da loja, conta de anúncios do Meta e gasto do período (para o lucro).
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { senhaAdminOk } from "@/lib/admin-guard.server";
import { periodStart } from "@/lib/admin.functions";
import { FIN_PADRAO, type FinConfig } from "@/lib/financeiro";
import {
  buscarGastoMeta,
  dataBrt,
  getFinanceiro,
  normalizarContas,
  saveFinanceiro,
} from "./financeiro.server";

const pw = z.object({ password: z.string().min(1).max(200) });

function assertAdmin(password: string) {
  if (!senhaAdminOk(password)) throw new Error("Não autorizado");
}

const valor = z.number().min(0).max(100_000);
const percentual = z.number().min(0).max(100);
const cfgSchema = z.object({
  pixPct: percentual,
  pixFixo: valor,
  cartaoPct: percentual,
  cartaoFixo: valor,
  antecipacaoPct: percentual,
  impostoPct: percentual,
  impostoAdsPct: percentual,
  custoUnidade: valor,
  custoExtra: valor,
  custoEnvio: valor,
}) satisfies z.ZodType<FinConfig>;

export const getFinanceiroAdmin = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => pw.parse(d))
  .handler(async ({ data }) => {
    assertAdmin(data.password);
    const { getMetaConexao } = await import("./meta-oauth.server");
    const [f, conexao] = await Promise.all([getFinanceiro(), getMetaConexao()]);
    return {
      cfg: f.cfg,
      contas: f.contas.map((c) => `act_${c}`).join(", "),
      tokenHint: f.token ? `••••${f.token.slice(-4)}` : "",
      conexao,
    };
  });

/** App da Meta usado no "Conectar Facebook" (a chave secreta só muda quando uma nova é digitada). */
export const saveMetaAppAdmin = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    pw
      .extend({
        appId: z
          .string()
          .trim()
          .regex(/^\d{5,25}$/, "App ID tem só números."),
        appSecret: z.string().trim().max(200).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    assertAdmin(data.password);
    const { salvarMetaApp } = await import("./meta-oauth.server");
    await salvarMetaApp(data.appId, data.appSecret || undefined);
    return { ok: true };
  });

/** Link do login do Facebook; o retorno cai em /api/public/meta-callback neste mesmo domínio. */
export const iniciarMetaAdmin = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => pw.extend({ origin: z.string().url().max(200) }).parse(d))
  .handler(async ({ data }) => {
    assertAdmin(data.password);
    const origin = new URL(data.origin).origin;
    if (!/^https:\/\/|^http:\/\/localhost(:\d+)?$/.test(origin))
      throw new Error("Endereço inválido.");
    const { iniciarConexao } = await import("./meta-oauth.server");
    return { url: await iniciarConexao(origin) };
  });

export const contasMetaAdmin = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => pw.parse(d))
  .handler(async ({ data }) => {
    assertAdmin(data.password);
    const { listarContas } = await import("./meta-oauth.server");
    return { contas: await listarContas() };
  });

/** Gasto digitado à mão: últimos dias lançados (mais recente primeiro). */
export const getGastoManualAdmin = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => pw.parse(d))
  .handler(async ({ data }) => {
    assertAdmin(data.password);
    const { getGastoManual } = await import("./financeiro.server");
    const m = await getGastoManual();
    return {
      hoje: dataBrt(Date.now()),
      dias: Object.entries(m)
        .sort((a, b) => b[0].localeCompare(a[0]))
        .slice(0, 14)
        .map(([dia, cents]) => ({ dia, cents })),
    };
  });

export const saveGastoManualAdmin = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    pw
      .extend({
        dia: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        cents: z.number().int().min(0).max(100_000_000),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    assertAdmin(data.password);
    const { salvarGastoManual } = await import("./financeiro.server");
    const m = await salvarGastoManual(data.dia, data.cents);
    return {
      dias: Object.entries(m)
        .sort((a, b) => b[0].localeCompare(a[0]))
        .slice(0, 14)
        .map(([dia, cents]) => ({ dia, cents })),
    };
  });

export const desconectarMetaAdmin = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => pw.parse(d))
  .handler(async ({ data }) => {
    assertAdmin(data.password);
    const { desconectar } = await import("./meta-oauth.server");
    await desconectar();
    return { ok: true };
  });

export const saveFinanceiroAdmin = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    pw
      .extend({
        cfg: cfgSchema,
        contas: z.string().max(500).default(""),
        token: z.string().trim().max(1000).optional(),
        apagarToken: z.boolean().default(false),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    assertAdmin(data.password);
    await saveFinanceiro({
      cfg: data.cfg,
      contas: normalizarContas(data.contas),
      token: data.token || undefined,
      apagarToken: data.apagarToken,
    });
    return { ok: true };
  });

/** Gasto do Meta no mesmo período da visão geral (hoje, 7 ou 30 dias) + custos para o lucro. */
export const getResultadoAdmin = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    pw.extend({ days: z.number().int().min(1).max(365).default(1) }).parse(d),
  )
  .handler(async ({ data }) => {
    assertAdmin(data.password);
    const f = await getFinanceiro().catch(() => null);
    const desde = dataBrt(new Date(periodStart(data.days)).getTime());
    const ate = dataBrt(Date.now());
    const gasto = await buscarGastoMeta(desde, ate);
    return { cfg: f?.cfg ?? FIN_PADRAO, desde, ate, ...gasto };
  });
