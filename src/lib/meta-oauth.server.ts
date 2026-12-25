// "Conectar Facebook" no card Lucro do /admin, do jeito da UTMify: login do Facebook (OAuth) com o
// app da Meta da loja, troca do código por um token de longa duração (~60 dias, só ads_read) e
// gravação em private_settings. Somente servidor.
import { randomBytes, timingSafeEqual } from "node:crypto";

const GRAPH = "https://graph.facebook.com/v21.0";
const DIALOG = "https://www.facebook.com/v21.0/dialog/oauth";
export const META_CALLBACK_PATH = "/api/public/meta-callback";
const ESCOPOS = "ads_read,business_management";
const ESTADO_VALIDADE_MS = 15 * 60_000;

const K = {
  appId: "meta_app_id",
  appSecret: "meta_app_secret",
  estado: "meta_oauth_state",
  token: "meta_ads_token",
  expira: "meta_ads_token_expira",
  usuario: "meta_ads_usuario",
} as const;

async function db() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

async function ler(keys: string[]): Promise<Map<string, string>> {
  const sb = await db();
  const { data } = await sb.from("prumo_private_settings").select("key,value").in("key", keys);
  return new Map((data ?? []).map((r) => [r.key, r.value ?? ""]));
}

async function gravar(rows: Record<string, string>): Promise<void> {
  const sb = await db();
  const now = new Date().toISOString();
  const { error } = await sb
    .from("prumo_private_settings")
    .upsert(Object.entries(rows).map(([key, value]) => ({ key, value, updated_at: now })));
  if (error) throw new Error(error.message);
}

export type MetaConexao = {
  appId: string;
  temSecret: boolean;
  usuario: string | null;
  /** ISO; null quando o token foi colado à mão (validade desconhecida). */
  expira: string | null;
};

export async function getMetaConexao(): Promise<MetaConexao> {
  const m = await ler([K.appId, K.appSecret, K.token, K.expira, K.usuario]);
  const temToken = Boolean(m.get(K.token));
  return {
    appId: m.get(K.appId) || "",
    temSecret: Boolean(m.get(K.appSecret)),
    usuario: temToken ? m.get(K.usuario) || null : null,
    expira: temToken ? m.get(K.expira) || null : null,
  };
}

/** App ID e chave secreta do app da Meta (a chave só muda quando uma nova é digitada). */
export async function salvarMetaApp(appId: string, appSecret?: string): Promise<void> {
  const rows: Record<string, string> = { [K.appId]: appId };
  if (appSecret) rows[K.appSecret] = appSecret;
  await gravar(rows);
}

/** Endereço de retorno: sempre o domínio de onde o admin clicou (precisa estar cadastrado no app). */
export function callbackUrl(origin: string): string {
  return new URL(META_CALLBACK_PATH, origin).toString();
}

/** Cria o estado anti-CSRF e devolve o link do login do Facebook. */
export async function iniciarConexao(origin: string): Promise<string> {
  const m = await ler([K.appId, K.appSecret]);
  const appId = m.get(K.appId);
  if (!appId || !m.get(K.appSecret))
    throw new Error("Salve o App ID e a chave secreta do app primeiro.");
  const redirect = callbackUrl(origin);
  const nonce = randomBytes(24).toString("hex");
  await gravar({
    [K.estado]: JSON.stringify({ nonce, redirect, exp: Date.now() + ESTADO_VALIDADE_MS }),
  });
  const q = new URLSearchParams({
    client_id: appId,
    redirect_uri: redirect,
    state: nonce,
    scope: ESCOPOS,
    response_type: "code",
  });
  return `${DIALOG}?${q}`;
}

function mesmoTexto(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

async function graphGet<T>(path: string, params: Record<string, string>): Promise<T> {
  const res = await fetch(`${GRAPH}/${path}?${new URLSearchParams(params)}`, {
    signal: AbortSignal.timeout(15_000),
  });
  const j = (await res.json().catch(() => ({}))) as T & { error?: { message?: string } };
  if (!res.ok || j.error) throw new Error(j.error?.message ?? `HTTP ${res.status}`);
  return j;
}

/**
 * Volta do Facebook: confere o estado, troca o código por token curto e depois por token longo
 * (~60 dias) e grava. Lança com uma mensagem curta quando algo falha.
 */
export async function concluirConexao(code: string, state: string): Promise<{ usuario: string }> {
  const m = await ler([K.appId, K.appSecret, K.estado]);
  const appId = m.get(K.appId) || "";
  const secret = m.get(K.appSecret) || "";
  let est: { nonce?: string; redirect?: string; exp?: number } = {};
  try {
    est = JSON.parse(m.get(K.estado) || "{}");
  } catch {
    est = {};
  }
  if (
    !est.nonce ||
    !est.redirect ||
    !est.exp ||
    Date.now() > est.exp ||
    !mesmoTexto(est.nonce, state)
  ) {
    throw new Error("Link expirado. Clique em Conectar Facebook de novo.");
  }
  if (!appId || !secret) throw new Error("App da Meta não configurado.");
  // O estado vale uma vez só.
  const sb = await db();
  await sb.from("prumo_private_settings").delete().eq("key", K.estado);

  const curto = await graphGet<{ access_token: string }>("oauth/access_token", {
    client_id: appId,
    client_secret: secret,
    redirect_uri: est.redirect,
    code,
  });
  const longo = await graphGet<{ access_token: string; expires_in?: number }>(
    "oauth/access_token",
    {
      grant_type: "fb_exchange_token",
      client_id: appId,
      client_secret: secret,
      fb_exchange_token: curto.access_token,
    },
  );
  const eu = await graphGet<{ name?: string }>("me", {
    fields: "name",
    access_token: longo.access_token,
  });
  const segundos = longo.expires_in && longo.expires_in > 0 ? longo.expires_in : 60 * 86_400;
  const usuario = eu.name || "Facebook";
  await gravar({
    [K.token]: longo.access_token,
    [K.expira]: new Date(Date.now() + segundos * 1000).toISOString(),
    [K.usuario]: usuario,
  });
  return { usuario };
}

export type ContaAnuncio = { id: string; nome: string; ativa: boolean };

/** Contas de anúncio que o usuário conectado enxerga (para escolher no card). */
export async function listarContas(): Promise<ContaAnuncio[]> {
  const m = await ler([K.token]);
  const token = m.get(K.token);
  if (!token) return [];
  const j = await graphGet<{
    data?: { account_id: string; name?: string; account_status?: number }[];
  }>("me/adaccounts", {
    fields: "account_id,name,account_status",
    limit: "200",
    access_token: token,
  });
  return (j.data ?? []).map((c) => ({
    id: c.account_id,
    nome: c.name || c.account_id,
    ativa: c.account_status === 1,
  }));
}

/** Desconecta: apaga o token e os dados da conexão (o app continua salvo). */
export async function desconectar(): Promise<void> {
  const sb = await db();
  await sb
    .from("prumo_private_settings")
    .delete()
    .in("key", [K.token, K.expira, K.usuario, K.estado]);
}
