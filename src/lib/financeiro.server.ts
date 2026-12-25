// Custos/taxas da loja e gasto com anúncios no Meta (API de Marketing). Somente servidor.
// Tudo fica em private_settings: a configuração (JSON) e o token do Meta (só leitura de anúncios).
import { FIN_PADRAO, lerFinConfig, type FinConfig } from "@/lib/financeiro";

const CFG_KEY = "financeiro_config";
const ADS_TOKEN_KEY = "meta_ads_token";
const ADS_CONTAS_KEY = "meta_ads_contas";
const GRAPH = "https://graph.facebook.com/v21.0";

async function db() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export type FinSalvo = { cfg: FinConfig; contas: string[]; token: string | null };

export async function getFinanceiro(): Promise<FinSalvo> {
  const sb = await db();
  const { data } = await sb
    .from("prumo_private_settings")
    .select("key,value")
    .in("key", [CFG_KEY, ADS_TOKEN_KEY, ADS_CONTAS_KEY]);
  const m = new Map((data ?? []).map((r) => [r.key, r.value]));
  let cfg = FIN_PADRAO;
  try {
    cfg = lerFinConfig(JSON.parse(m.get(CFG_KEY) || "{}"));
  } catch {
    cfg = FIN_PADRAO;
  }
  return {
    cfg,
    contas: normalizarContas(m.get(ADS_CONTAS_KEY) || ""),
    token: m.get(ADS_TOKEN_KEY) || null,
  };
}

/** "act_123, 456" → ["123", "456"] (só números, sem repetidos). */
export function normalizarContas(raw: string): string[] {
  return [
    ...new Set(
      raw
        .split(/[\s,;]+/)
        .map((s) => s.replace(/^act_/i, "").replace(/\D/g, ""))
        .filter((s) => s.length >= 5),
    ),
  ];
}

export async function saveFinanceiro(d: {
  cfg: FinConfig;
  contas: string[];
  token?: string;
  apagarToken?: boolean;
}): Promise<void> {
  const sb = await db();
  const now = new Date().toISOString();
  const rows = [
    { key: CFG_KEY, value: JSON.stringify(lerFinConfig(d.cfg)), updated_at: now },
    { key: ADS_CONTAS_KEY, value: d.contas.join(","), updated_at: now },
  ];
  // Token só muda quando um novo é digitado.
  if (d.token) rows.push({ key: ADS_TOKEN_KEY, value: d.token, updated_at: now });
  const { error } = await sb.from("prumo_private_settings").upsert(rows);
  if (error) throw new Error(error.message);
  // Token colado à mão: a validade e o nome do "Conectar Facebook" deixam de valer.
  if (d.token)
    await sb
      .from("prumo_private_settings")
      .delete()
      .in("key", ["meta_ads_token_expira", "meta_ads_usuario"]);
  if (d.apagarToken) await sb.from("prumo_private_settings").delete().eq("key", ADS_TOKEN_KEY);
}

export type GastoConta = {
  id: string;
  nome: string | null;
  gastoCents: number;
  moeda: string | null;
};
export type GastoResultado = {
  gastoCents: number;
  contas: GastoConta[];
  erros: string[];
  configurado: boolean;
  /** Preenchido quando o gasto do período veio do valor digitado à mão (Meta fora do ar/sem conta). */
  manual?: { cents: number; dias: number };
};

// Gasto digitado à mão no card Lucro, por dia (fuso de São Paulo): { "2026-11-19": 15000 }.
const MANUAL_KEY = "meta_gasto_manual";

export async function getGastoManual(): Promise<Record<string, number>> {
  const sb = await db();
  const { data } = await sb
    .from("prumo_private_settings")
    .select("value")
    .eq("key", MANUAL_KEY)
    .maybeSingle();
  try {
    const obj = JSON.parse(data?.value || "{}") as Record<string, unknown>;
    return Object.fromEntries(
      Object.entries(obj).filter(
        (e): e is [string, number] =>
          /^\d{4}-\d{2}-\d{2}$/.test(e[0]) && Number.isFinite(e[1]) && Number(e[1]) > 0,
      ),
    );
  } catch {
    return {};
  }
}

/** Grava (ou apaga, com 0) o gasto de um dia. */
export async function salvarGastoManual(
  dia: string,
  cents: number,
): Promise<Record<string, number>> {
  const atual = await getGastoManual();
  if (cents > 0) atual[dia] = Math.round(cents);
  else delete atual[dia];
  const sb = await db();
  const { error } = await sb
    .from("prumo_private_settings")
    .upsert({
      key: MANUAL_KEY,
      value: JSON.stringify(atual),
      updated_at: new Date().toISOString(),
    });
  if (error) throw new Error(error.message);
  return atual;
}

function somaManual(m: Record<string, number>, desde: string, ate: string) {
  const dias = Object.entries(m).filter(([d]) => d >= desde && d <= ate);
  return { cents: dias.reduce((t, [, c]) => t + c, 0), dias: dias.length };
}

/** Data no fuso de São Paulo (AAAA-MM-DD), o mesmo das contas de anúncio da loja. */
export function dataBrt(ms: number): string {
  return new Date(ms).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}

/**
 * Gasto no Meta entre duas datas (inclusive), somando as contas cadastradas. Nunca lança: erro de
 * uma conta (token vencido, sem permissão) volta em `erros` e as outras continuam.
 */
export async function buscarGastoMeta(desde: string, ate: string): Promise<GastoResultado> {
  const [r, m] = await Promise.all([
    buscarGastoApi(desde, ate),
    getGastoManual().catch(() => ({})),
  ]);
  const manual = somaManual(m, desde, ate);
  // O Meta manda quando responde; o valor digitado cobre quando não há conexão ou ela falhou.
  if (r.contas.length || !manual.dias) return r;
  return {
    gastoCents: manual.cents,
    contas: [],
    erros: r.configurado ? [...r.erros, "Usando o gasto digitado à mão neste período."] : [],
    configurado: true,
    manual,
  };
}

async function buscarGastoApi(desde: string, ate: string): Promise<GastoResultado> {
  const { contas, token } = await getFinanceiro();
  if (!token || !contas.length) return { gastoCents: 0, contas: [], erros: [], configurado: false };
  const timeRange = encodeURIComponent(JSON.stringify({ since: desde, until: ate }));
  const resultados = await Promise.all(
    contas.map(async (id): Promise<GastoConta | { erro: string }> => {
      try {
        const url =
          `${GRAPH}/act_${id}/insights?level=account&fields=spend,account_currency,account_name` +
          `&time_range=${timeRange}&access_token=${encodeURIComponent(token)}`;
        const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
        const j = (await res.json().catch(() => ({}))) as {
          data?: { spend?: string; account_currency?: string; account_name?: string }[];
          error?: { message?: string };
        };
        if (!res.ok || j.error)
          return { erro: `Conta ${id}: ${j.error?.message ?? `HTTP ${res.status}`}` };
        const linha = j.data?.[0];
        return {
          id,
          nome: linha?.account_name ?? null,
          gastoCents: Math.round(Number(linha?.spend ?? 0) * 100),
          moeda: linha?.account_currency ?? null,
        };
      } catch (e) {
        return { erro: `Conta ${id}: ${e instanceof Error ? e.message : String(e)}` };
      }
    }),
  );
  const ok = resultados.filter((r): r is GastoConta => !("erro" in r));
  const erros = resultados.filter((r): r is { erro: string } => "erro" in r).map((r) => r.erro);
  const outraMoeda = ok.filter((c) => c.moeda && c.moeda !== "BRL");
  for (const c of outraMoeda)
    erros.push(`Conta ${c.id} está em ${c.moeda}: o gasto entra sem conversão.`);
  return {
    gastoCents: ok.reduce((t, c) => t + c.gastoCents, 0),
    contas: ok,
    erros,
    configurado: true,
  };
}
