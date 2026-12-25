import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { isBotUserAgent } from "@/lib/bot-filter";
import { CARD_ETAPAS, CARD_FASES, limparMotivo } from "@/lib/card-attempt";

/** Etapas do checkout, na ordem. "pix" = Pix gerado (o pagamento é conferido em pix_orders). */
export const CHECKOUT_STEPS = ["checkout", "dados", "entrega", "pix"] as const;
export type CheckoutStep = (typeof CHECKOUT_STEPS)[number];

const stepSchema = z.object({
  sessionId: z.string().uuid(),
  step: z.enum(CHECKOUT_STEPS),
  plano: z.string().max(10),
  planoNome: z.string().max(80),
  value: z.number().min(0).max(100000),
  // Contato só para recuperar o carrinho — sem CPF.
  name: z.string().trim().max(120).optional(),
  email: z.string().trim().max(160).optional(),
  phone: z
    .string()
    .transform((v) => v.replace(/\D/g, "").slice(0, 13))
    .optional(),
  cidade: z.string().trim().max(80).optional(),
  uf: z.string().trim().max(2).optional(),
  frete: z.string().max(20).optional(),
  bump: z.boolean().optional(),
  bumps: z.array(z.string().max(80)).max(5).optional(),
  pixId: z
    .string()
    .regex(/^[\w-]{1,64}$/)
    .optional(),
  utm: z.record(z.string(), z.string().max(300).nullable()).optional(),
});

/**
 * Registra a etapa em funnel_events (event_type "checkout_step") pelo servidor.
 * Nunca lança erro: rastreio não pode atrapalhar a compra.
 */
export const trackCheckoutStep = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => stepSchema.parse(d))
  .handler(async ({ data }) => {
    try {
      // Guarda o user-agent para o /admin saber separar robô e teste também no checkout.
      const ua = getRequest()?.headers?.get("user-agent")?.slice(0, 400) ?? null;
      if (isBotUserAgent(ua)) return { ok: true };
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { sessionId, step, plano, planoNome, value, utm, ...rest } = data;
      await supabaseAdmin.from("prumo_funnel_events").insert({
        session_id: sessionId,
        event_type: "checkout_step",
        path: "/checkout",
        user_agent: ua,
        bundle_id: plano,
        bundle_name: planoNome,
        value,
        utm_source: utm?.["utm_source"] ?? null,
        utm_medium: utm?.["utm_medium"] ?? null,
        utm_campaign: utm?.["utm_campaign"] ?? null,
        metadata: { step, ...rest } as never,
      });
    } catch (e) {
      console.error("trackCheckoutStep failed", e);
    }
    return { ok: true };
  });

const eventSchema = z.object({
  sessionId: z.string().uuid(),
  event_type: z.enum(["page_view", "product_view", "checkout_click"]),
  path: z.string().max(300).nullable(),
  bundle_id: z.string().max(80).nullable(),
  bundle_name: z.string().max(160).nullable(),
  value: z.number().min(0).max(100000).nullable(),
  referrer: z.string().max(500).nullable(),
  user_agent: z.string().max(400).nullable(),
  utm_source: z.string().max(300).nullable(),
  utm_medium: z.string().max(300).nullable(),
  utm_campaign: z.string().max(300).nullable(),
  source: z.string().max(60).nullable(),
});

/**
 * Visitas, produtos vistos e cliques em comprar, gravados pelo servidor: o navegador não escreve
 * mais direto no banco (a chave pública não tem permissão de inserir em funnel_events).
 */
export const trackFunnelEvent = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => eventSchema.parse(d))
  .handler(async ({ data }) => {
    try {
      // Robô (navegador sem tela, rastreador, Lighthouse…) não vira visita. Confere o
      // user-agent que o navegador mandou e o do próprio pedido ao servidor.
      const headerUa = getRequest()?.headers?.get("user-agent") ?? null;
      if (isBotUserAgent(data.user_agent) || isBotUserAgent(headerUa)) return { ok: true };
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { sessionId, source, ...rest } = data;
      await supabaseAdmin.from("prumo_funnel_events").insert({
        session_id: sessionId,
        ...rest,
        metadata: (source ? { source } : null) as never,
      });
    } catch (e) {
      console.error("trackFunnelEvent failed", e);
    }
    return { ok: true };
  });

const cardAttemptSchema = z.object({
  sessionId: z.string().uuid(),
  fase: z.enum(CARD_FASES),
  etapa: z.enum(CARD_ETAPAS).optional(),
  codigo: z.string().max(60).nullable().optional(),
  motivo: z.string().max(400).nullable().optional(),
  plano: z.string().max(10).optional(),
  value: z.number().min(0).max(100000).optional(),
  name: z.string().trim().max(120).optional(),
  pedidoId: z
    .string()
    .regex(/^[\w-]{1,80}$/)
    .optional(),
  utm: z.record(z.string(), z.string().max(300).nullable()).optional(),
});

/**
 * Tentativa de pagamento com cartão (evento "card_attempt"): enviou, erro (com etapa e motivo),
 * aprovado ou pendente. Sai também no log da Vercel. Nunca recebe dado do cartão e nunca lança erro.
 */
export const trackCardAttempt = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => cardAttemptSchema.parse(d))
  .handler(async ({ data }) => {
    try {
      const ua = getRequest()?.headers?.get("user-agent")?.slice(0, 400) ?? null;
      if (isBotUserAgent(ua)) return { ok: true };
      const motivo = limparMotivo(data.motivo);
      console.log(
        "card-attempt",
        data.fase,
        data.etapa ?? "",
        data.codigo ?? "",
        motivo ?? "",
        data.pedidoId ?? "",
      );
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { error } = await supabaseAdmin.from("prumo_funnel_events").insert({
        session_id: data.sessionId,
        event_type: "card_attempt",
        path: "/checkout",
        user_agent: ua,
        bundle_id: data.plano ?? null,
        value: data.value ?? null,
        utm_source: data.utm?.["utm_source"] ?? null,
        utm_medium: data.utm?.["utm_medium"] ?? null,
        utm_campaign: data.utm?.["utm_campaign"] ?? null,
        metadata: {
          fase: data.fase,
          etapa: data.etapa ?? null,
          codigo: data.codigo ?? null,
          motivo,
          name: data.name ?? null,
          pedidoId: data.pedidoId ?? null,
        } as never,
      });
      if (error) console.error("trackCardAttempt insert", error.message);
    } catch (e) {
      console.error("trackCardAttempt failed", e);
    }
    return { ok: true };
  });
