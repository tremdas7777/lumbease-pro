// Envio de pedidos pagos para a RastroCode (gera o código de rastreio). Somente servidor.
// A chave da loja é cadastrada no /admin (prumo_private_settings, só service role); a variável
// RASTROCODE_API_KEY serve de reserva. A chave nunca vai para o navegador.
// API (painel RastroCode › Integrações › API pública):
//   POST https://app.rastrocode.site/api/v1/orders   cria o pedido
//   GET  https://app.rastrocode.site/api/v1/balance  saldo de créditos (testa a chave sem criar nada)
//   Authorization: Bearer <chave>  (mandamos também X-API-Key, que as versões antigas usavam)
//   Erros: { success: false, error: { code, message, details? } }; 402 = sem créditos.

const API = "https://app.rastrocode.site/api/v1";
const KEY = "rastrocode_api_key";
// Cada pedido pago consulta a chave: guarda por 1 minuto.
const CACHE_MS = 60_000;
let cache: { value: string | null; at: number } | null = null;

async function db() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return supabaseAdmin as unknown as { from: (t: string) => any };
}

/** Chave salva no /admin (se houver). Banco fora do ar não derruba o envio: vale a variável. */
async function savedKey(): Promise<string | null> {
  try {
    const { data } = await (
      await db()
    )
      .from("prumo_private_settings")
      .select("value")
      .eq("key", KEY)
      .maybeSingle();
    return (data?.value as string | null) || null;
  } catch (e) {
    console.error("RastroCode savedKey", e);
    return null;
  }
}

/** Chave em uso: a do /admin ou, sem ela, a variável RASTROCODE_API_KEY. */
export async function getRastrocodeKey(): Promise<string | null> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.value;
  const value = (await savedKey()) || process.env["RASTROCODE_API_KEY"] || null;
  cache = { value, at: Date.now() };
  return value;
}

/** De onde vem a chave em uso (para mostrar no /admin). */
export async function getRastrocodeKeySource(): Promise<{
  key: string | null;
  source: "admin" | "env" | null;
}> {
  const saved = await savedKey();
  if (saved) return { key: saved, source: "admin" };
  const env = process.env["RASTROCODE_API_KEY"] || null;
  return { key: env, source: env ? "env" : null };
}

export async function saveRastrocodeKey(value: string): Promise<void> {
  const { error } = await (
    await db()
  )
    .from("prumo_private_settings")
    .upsert({ key: KEY, value, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
  cache = null;
}

export async function deleteRastrocodeKey(): Promise<void> {
  const { error } = await (await db()).from("prumo_private_settings").delete().eq("key", KEY);
  if (error) throw new Error(error.message);
  cache = null;
}

const headers = (key: string) => ({
  Authorization: `Bearer ${key}`,
  "X-API-Key": key,
  Accept: "application/json",
});

type ApiError = { error?: { code?: string; message?: string; details?: unknown } } | null;

/** Mensagem em português para os erros mais comuns da RastroCode. */
function friendly(status: number, json: ApiError): string {
  if (status === 401 || status === 403) return "chave recusada pela RastroCode";
  if (status === 402) return "sem créditos na RastroCode (compre um pacote no painel deles)";
  if (status === 422) return `dados recusados: ${json?.error?.message ?? "confira o endereço"}`;
  if (status === 429) return "muitas chamadas seguidas, tente de novo em instantes";
  return json?.error?.message ?? json?.error?.code ?? `HTTP ${status}`;
}

/** Primeiro número que parecer o saldo na resposta do /balance. */
function pickBalance(json: unknown): number | null {
  const j = json as Record<string, unknown> | null;
  const d = (j?.["data"] ?? j) as Record<string, unknown> | null;
  for (const k of ["balance", "credits", "saldo", "available", "amount"]) {
    const raw = d?.[k] ?? j?.[k];
    const v = Number(raw);
    if (raw != null && raw !== "" && Number.isFinite(v)) return v;
  }
  return null;
}

/** Confere a chave sem criar pedido: GET /balance. Devolve o saldo quando vem na resposta. */
export async function testRastrocodeKey(
  key: string,
): Promise<{ ok: boolean; status?: number; error?: string; saldo?: number | null }> {
  try {
    const res = await fetch(`${API}/balance`, { headers: headers(key) });
    const json = (await res.json().catch(() => null)) as unknown;
    if (res.ok) return { ok: true, status: res.status, saldo: pickBalance(json) };
    return { ok: false, status: res.status, error: friendly(res.status, json as ApiError) };
  } catch {
    return { ok: false, error: "Falha de conexão com a RastroCode" };
  }
}

export type RastroAddress = {
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
  zipcode: string;
};

export type RastroOrder = {
  transactionId: string;
  customer: { name: string; email: string; phone: string; document: string };
  address: RastroAddress;
  products: { name: string; quantity: number; price: number }[];
};

export type RastroResult = {
  ok: boolean;
  status?: number;
  trackingCode?: string;
  trackingUrl?: string;
  duplicate?: boolean;
  error?: string;
  details?: unknown;
  provider?: "rastrocode";
};

const digits = (v: string) => (v ?? "").replace(/\D/g, "");
const cut = (v: string | undefined, max: number) => (v ?? "").trim().slice(0, max);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Monta o corpo exatamente no formato da API (cada campo no seu lugar, sem reaproveitar). */
function buildBody(o: RastroOrder) {
  const email = o.customer.email.trim().toLowerCase();
  const phone = digits(o.customer.phone);
  const document = digits(o.customer.document);
  const products = o.products.map((p) => ({
    name: cut(p.name, 255),
    quantity: Math.max(1, Math.min(9999, Math.round(p.quantity))),
    price: Number(p.price.toFixed(2)),
  }));
  const total = Number(products.reduce((s, p) => s + p.price * p.quantity, 0).toFixed(2));
  return {
    transaction_id: o.transactionId.replace(/[^\w.-]/g, "-").slice(0, 50),
    customer: {
      name: cut(o.customer.name, 255),
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : "",
      phone: phone.length >= 8 && phone.length <= 13 ? phone : "",
      document: document.length === 11 || document.length === 14 ? document : "",
    },
    address: {
      street: cut(o.address.street, 255),
      number: cut(o.address.number, 20),
      ...(o.address.complement?.trim() ? { complement: cut(o.address.complement, 255) } : {}),
      neighborhood: cut(o.address.neighborhood, 255),
      city: cut(o.address.city, 255),
      state: o.address.state.trim().toUpperCase().slice(0, 2),
      zipcode: digits(o.address.zipcode),
    },
    products,
    total,
  };
}

/**
 * Envia o pedido pago. Não retenta erros definitivos (401/402/403/413/415/422);
 * retenta uma vez em erro de rede e em 429/5xx.
 */
export async function sendRastroOrder(o: RastroOrder): Promise<RastroResult> {
  const key = await getRastrocodeKey();
  if (!key)
    return { ok: false, error: "Chave da RastroCode não configurada", provider: "rastrocode" };
  const body = JSON.stringify(buildBody(o));

  for (let attempt = 0; attempt < 2; attempt++) {
    let res: Response;
    try {
      res = await fetch(`${API}/orders`, {
        method: "POST",
        headers: { ...headers(key), "Content-Type": "application/json" },
        body,
      });
    } catch (e) {
      console.error("RastroCode network error", e);
      if (attempt === 0) {
        await sleep(3000);
        continue;
      }
      return { ok: false, error: "Falha de conexão", provider: "rastrocode" };
    }
    const json = (await res.json().catch(() => null)) as {
      success?: boolean;
      data?: { tracking_code?: string; tracking_url?: string };
      tracking_code?: string;
      tracking_url?: string;
      error?: { code?: string; message?: string; details?: unknown };
    } | null;

    if (res.status >= 200 && res.status < 300) {
      return {
        ok: true,
        status: res.status,
        trackingCode: json?.data?.tracking_code ?? json?.tracking_code,
        trackingUrl: json?.data?.tracking_url ?? json?.tracking_url,
        // 201 = criado agora; 200 = o mesmo transaction_id já existia.
        duplicate: res.status === 200,
        provider: "rastrocode",
      };
    }

    const err: RastroResult = {
      ok: false,
      status: res.status,
      error: friendly(res.status, json),
      details: json?.error?.details,
      provider: "rastrocode",
    };
    if (res.status === 422) {
      // O campo "details" diz exatamente qual campo falhou — logar inteiro.
      console.error("RastroCode 422", o.transactionId, JSON.stringify(json));
      return err;
    }
    const retryable = res.status === 429 || res.status >= 500;
    if (!retryable || attempt === 1) {
      console.error(
        "RastroCode error",
        o.transactionId,
        res.status,
        JSON.stringify(json)?.slice(0, 500),
      );
      return err;
    }
    const retryAfter = Number(res.headers.get("Retry-After"));
    // Limita a espera para não estourar o tempo da requisição do servidor.
    await sleep(
      Math.min(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 5000, 10_000),
    );
  }
  return { ok: false, error: "Sem resposta", provider: "rastrocode" };
}
