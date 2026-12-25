// /admin: webhook do Pushcut (notificação de venda pendente e aprovada).
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { senhaAdminOk } from "@/lib/admin-guard.server";
import { getPushcutUrl, notifyPushcut, savePushcutUrl } from "./pushcut.server";

const pw = z.object({ password: z.string().min(1).max(200) });

function assertAdmin(password: string) {
  if (!senhaAdminOk(password)) throw new Error("Não autorizado");
}

/** Mostra só o começo e o fim da URL (o meio é o segredo do webhook). */
const mascarar = (url: string) =>
  url.length > 40 ? `${url.slice(0, 28)}••••${url.slice(-10)}` : url.replace(/.(?=.{6})/g, "•");

export const getPushcutAdmin = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => pw.parse(d))
  .handler(async ({ data }) => {
    assertAdmin(data.password);
    const url = await getPushcutUrl();
    return { configured: Boolean(url), masked: url ? mascarar(url) : "" };
  });

export const savePushcutAdmin = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    pw
      .extend({
        url: z
          .string()
          .trim()
          .max(500)
          .refine(
            (u) => u === "" || /^https:\/\/[^\s]+$/i.test(u),
            "A URL precisa começar com https://",
          ),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    assertAdmin(data.password);
    await savePushcutUrl(data.url || null);
    return { ok: true };
  });

export const testPushcutAdmin = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    pw.extend({ kind: z.enum(["pendente", "aprovada"]).default("aprovada") }).parse(d),
  )
  .handler(async ({ data }) => {
    assertAdmin(data.password);
    const url = await getPushcutUrl();
    if (!url) return { ok: false, error: "Salve a URL do webhook primeiro." };
    return notifyPushcut(data.kind, 14900, { produto: "Pedido de teste", metodo: "pix" }, url);
  });
