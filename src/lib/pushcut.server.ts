// Notificação de venda no celular pelo Pushcut (webhook de uma notificação). Somente servidor.
// Uma URL só, cadastrada no /admin: a loja manda POST com título e texto (valor da venda) quando
// o Pix/cartão é gerado (pendente) e quando o pagamento é confirmado (aprovada). Nunca lança.

const URL_KEY = "pushcut_webhook_url";

export type PushcutKind = "pendente" | "aprovada" | "teste";

export async function getPushcutUrl(): Promise<string | null> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin
    .from("prumo_private_settings")
    .select("value")
    .eq("key", URL_KEY)
    .maybeSingle();
  return data?.value || null;
}

export async function savePushcutUrl(url: string | null): Promise<void> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  if (!url) {
    const { error } = await supabaseAdmin
      .from("prumo_private_settings")
      .delete()
      .eq("key", URL_KEY);
    if (error) throw new Error(error.message);
    return;
  }
  const { error } = await supabaseAdmin
    .from("prumo_private_settings")
    .upsert({ key: URL_KEY, value: url, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
}

const brl = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/**
 * Título e texto da notificação: só se a venda está pendente ou aprovada e o valor. Sem nome da
 * loja, produto ou forma de pagamento (pedido do usuário). `info` fica só por compatibilidade.
 */
export function pushcutMessage(
  kind: PushcutKind,
  amountCents: number,
  _info: { produto?: string; metodo?: "pix" | "card"; upsell?: boolean } = {},
): { title: string; text: string } {
  const title =
    kind === "aprovada"
      ? "💰 Venda aprovada"
      : kind === "pendente"
        ? "⏳ Venda pendente"
        : "🔔 Teste";
  return { title, text: brl(amountCents) };
}

/** Envia a notificação. Sem URL cadastrada = não faz nada (ok: true, skipped). */
export async function notifyPushcut(
  kind: PushcutKind,
  amountCents: number,
  info: { produto?: string; metodo?: "pix" | "card"; upsell?: boolean } = {},
  urlOverride?: string,
): Promise<{ ok: boolean; skipped?: string; status?: number; error?: string }> {
  try {
    const url = urlOverride ?? (await getPushcutUrl());
    if (!url) return { ok: true, skipped: "sem webhook do Pushcut" };
    const msg = pushcutMessage(kind, amountCents, info);
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...msg,
        // Campos extras: quem usar ação/automação no Pushcut recebe o valor também como número.
        input: (amountCents / 100).toFixed(2),
      }),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) {
      const body = (await res.text().catch(() => "")).slice(0, 200);
      return { ok: false, status: res.status, error: body || `HTTP ${res.status}` };
    }
    return { ok: true, status: res.status };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}
