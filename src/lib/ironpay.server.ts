// Gateway Pix IronPay. Somente servidor. Docs: https://docs.ironpayapp.com.br/
// Valores em centavos. O token da API (gerado em Configurações → API no painel da IronPay) vai no
// query string "api_token"; o offer_hash é obrigatório e sai do painel (Produtos → Ofertas).
// Ambos são cadastrados no /admin (private_settings, só service role). Os secrets IRONPAY_API_KEY e
// IRONPAY_OFFER_HASH servem de reserva. O webhook é cadastrado em "postback_url" em cada cobrança.
import { brand } from "@/lib/brand";
import { PayerDataError } from "@/lib/pix-errors";

export const IRONPAY_API = "https://api.ironpayapp.com.br/api/public/v1";

const KEY = "ironpay_api_key";
const OFFER = "ironpay_offer_hash";
const CACHE_MS = 60_000;
let keyCache: { value: string | null; at: number } | null = null;
let offerCache: { value: string | null; at: number } | null = null;

async function db() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

async function savedKey(): Promise<string | null> {
  const { data } = await (
    await db()
  )
    .from("prumo_private_settings")
    .select("value")
    .eq("key", KEY)
    .maybeSingle();
  return (data?.value as string | null) || null;
}

async function savedOffer(): Promise<string | null> {
  const { data } = await (
    await db()
  )
    .from("prumo_private_settings")
    .select("value")
    .eq("key", OFFER)
    .maybeSingle();
  return (data?.value as string | null) || null;
}

/** Token em uso: o do /admin ou, sem ele, o secret IRONPAY_API_KEY. */
export async function getIronPayKey(): Promise<string | null> {
  if (keyCache && Date.now() - keyCache.at < CACHE_MS) return keyCache.value;
  const value = (await savedKey()) || process.env["IRONPAY_API_KEY"] || null;
  keyCache = { value, at: Date.now() };
  return value;
}

/** Offer hash em uso: o do /admin ou, sem ele, o secret IRONPAY_OFFER_HASH. */
async function getIronPayOffer(): Promise<string | null> {
  if (offerCache && Date.now() - offerCache.at < CACHE_MS) return offerCache.value;
  const value = (await savedOffer()) || process.env["IRONPAY_OFFER_HASH"] || null;
  offerCache = { value, at: Date.now() };
  return value;
}

/** De onde vem o token em uso (para mostrar no /admin). */
export async function getIronPayKeySource(): Promise<{
  key: string | null;
  source: "admin" | "secret" | null;
}> {
  const saved = await savedKey();
  if (saved) return { key: saved, source: "admin" };
  const env = process.env["IRONPAY_API_KEY"] || null;
  return { key: env, source: env ? "secret" : null };
}

export async function saveIronPayKey(value: string): Promise<void> {
  if (!/^[\w-]{10,}$/.test(value)) {
    throw new Error(
      "Confira o token da IronPay (copie inteiro do painel, em Configurações → API).",
    );
  }
  const { error } = await (
    await db()
  )
    .from("prumo_private_settings")
    .upsert({ key: KEY, value, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
  keyCache = null;
}

export async function deleteIronPayKey(): Promise<void> {
  const { error } = await (await db()).from("prumo_private_settings").delete().eq("key", KEY);
  if (error) throw new Error(error.message);
  keyCache = null;
}

export async function saveIronPayOffer(value: string): Promise<void> {
  const trimmed = value.trim();
  if (!/^[\w-]{3,40}$/.test(trimmed)) {
    throw new Error("Confira o offer_hash da IronPay (copie do painel em Produtos → Ofertas).");
  }
  const { error } = await (
    await db()
  )
    .from("prumo_private_settings")
    .upsert({ key: OFFER, value: trimmed, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
  offerCache = null;
}

async function requireKey(): Promise<string> {
  const key = await getIronPayKey();
  if (!key) throw new Error("Pagamento indisponível no momento.");
  return key;
}

async function requireOffer(): Promise<string> {
  const offer = await getIronPayOffer();
  if (!offer) throw new Error("Pagamento indisponível no momento.");
  return offer;
}

const digits = (v: string) => v.replace(/\D/g, "");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- resposta do gateway sem tipo
function errorSummary(json: any): string {
  const errs = Array.isArray(json?.errors)
    ? // eslint-disable-next-line @typescript-eslint/no-explicit-any -- resposta do gateway sem tipo
      json.errors.map((e: any) => `${e?.field ?? ""}:${e?.message ?? e}`).join(",")
    : "";
  return [json?.message, errs].filter(Boolean).join(" ").slice(0, 400);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- resposta do gateway sem tipo
function payerMessage(json: any): string | null {
  const blob = JSON.stringify(json ?? "").toLowerCase();
  if (blob.includes("document") || blob.includes("cpf")) return "Confira o CPF e tente novamente.";
  if (blob.includes("email")) return "Confira o e-mail e tente novamente.";
  if (blob.includes("name") || blob.includes("nome"))
    return "Confira o nome completo e tente novamente.";
  if (blob.includes("phone") || blob.includes("telefone"))
    return "Confira o telefone e tente novamente.";
  return null;
}

/**
 * Gera a cobrança Pix (POST /transactions). Valor em centavos. O id devolvido é o hash da
 * transação; o copia e cola do Pix vem em pix.pix_qr_code.
 */
export async function ironpayCashin(o: {
  amountCents: number;
  customer: { name: string; cpf: string; email: string; phone: string };
  /** Nome genérico enviado ao gateway (nome da loja). */
  description: string;
  /** Referência da loja; um novo a cada cobrança. */
  externalReference: string;
}): Promise<{ id: string; qrcode: string; status: string }> {
  const key = await requireKey();
  const offer = await requireOffer();
  const body = JSON.stringify({
    amount: o.amountCents,
    offer_hash: offer,
    payment_method: "pix",
    customer: {
      name: o.customer.name.trim().slice(0, 120),
      email: o.customer.email.trim(),
      phone_number: digits(o.customer.phone),
      document: digits(o.customer.cpf),
    },
    cart: [
      {
        product_hash: o.externalReference.slice(0, 20),
        title: o.description.slice(0, 120),
        cover: null,
        price: o.amountCents,
        quantity: 1,
        operation_type: 1,
        tangible: true,
      },
    ],
    expire_in_days: 1,
    transaction_origin: "api",
    postback_url: `${brand.siteUrl}/api/public/pix-webhook?gw=ip`,
  });

  let res: Response | null = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- resposta do gateway sem tipo
  let json: any = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await sleep(1000 * attempt);
    try {
      res = await fetch(`${IRONPAY_API}/transactions?api_token=${encodeURIComponent(key)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body,
      });
      json = await res.json().catch(() => null);
    } catch (e) {
      console.error("IronPay fetch failed", attempt, e instanceof Error ? e.message : e);
      res = null;
      continue;
    }
    if (res.status !== 429 && res.status < 500) break;
    console.error("IronPay retry", res.status, errorSummary(json));
  }

  const hash = json?.hash;
  const qrcode = json?.pix?.pix_qr_code;
  if (!res || !res.ok || !hash || !qrcode) {
    console.error("IronPay error", res?.status, errorSummary(json));
    const payer = res?.status === 400 || res?.status === 422 ? payerMessage(json) : null;
    if (payer) throw new PayerDataError(payer);
    throw new Error(
      `Não foi possível gerar o Pix (IronPay ${res?.status ?? "sem resposta"}). Tente novamente.`,
    );
  }
  console.log("ironpay-create", hash, json?.payment_status);
  return {
    id: String(hash),
    qrcode: String(qrcode),
    status: String(json?.payment_status ?? "pending"),
  };
}

/**
 * Status real da cobrança (GET /transactions/:hash). Valor em centavos.
 * Status da IronPay: pending, paid, canceled, refunded. Só "paid" é venda.
 */
export async function ironpayStatus(id: string): Promise<{ status: string; amount: number }> {
  const key = await requireKey();
  const res = await fetch(
    `${IRONPAY_API}/transactions/${encodeURIComponent(id)}?api_token=${encodeURIComponent(key)}`,
    { headers: { Accept: "application/json" } },
  );
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- resposta do gateway sem tipo
  const json = (await res.json().catch(() => null)) as any;
  console.log("ironpay-status", id, res.status, json?.payment_status);
  if (!res.ok) throw new Error(`IronPay HTTP ${res.status}`);
  return {
    status: String(json?.payment_status ?? "pending").toLowerCase(),
    amount: Math.round(Number(json?.amount ?? 0)),
  };
}

/**
 * Testa o token sem criar cobrança: consulta uma transação inexistente. 404 = token aceito;
 * 401 = token recusado.
 */
export async function testIronPayKey(): Promise<{
  ok: boolean;
  status?: number | undefined;
  error?: string | undefined;
  note?: string | undefined;
}> {
  const key = await getIronPayKey();
  if (!key) return { ok: false, error: "Nenhum token cadastrado" };
  const offer = await getIronPayOffer();
  if (!offer)
    return {
      ok: false,
      error: "Cadastre também o offer_hash (Produtos → Ofertas no painel da IronPay).",
    };
  try {
    const res = await fetch(
      `${IRONPAY_API}/transactions/nao_existe?api_token=${encodeURIComponent(key)}`,
      { headers: { Accept: "application/json" } },
    );
    if (res.status === 404 || res.ok) {
      return {
        ok: true,
        status: res.status,
        note: "Token aceito. O aviso de pagamento é cadastrado em cada cobrança (postback_url), sem configuração no painel.",
      };
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- resposta do gateway sem tipo
    const json = (await res.json().catch(() => null)) as any;
    return {
      ok: false,
      status: res.status,
      error:
        res.status === 401
          ? "Token recusado pela IronPay"
          : String(json?.message ?? `Erro ${res.status}`).slice(0, 200),
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Falha de conexão" };
  }
}
