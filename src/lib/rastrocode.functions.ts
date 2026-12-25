import { createServerFn } from "@tanstack/react-start";
import { senhaAdminOk } from "@/lib/admin-guard.server";
import { z } from "zod";
import {
  deleteRastrocodeKey,
  getRastrocodeKeySource,
  saveRastrocodeKey,
  testRastrocodeKey,
} from "./rastrocode.server";

// Card "RastroCode" do /admin: chave da loja para enviar os pedidos pagos. A lista de pedidos
// antigos é a mesma da RotaSync (listarPendentesRotasyncFn), que já envia pela RastroCode.

const pw = z.object({ password: z.string().min(1).max(200) });

function assertAdmin(password: string) {
  if (!senhaAdminOk(password)) throw new Error("Não autorizado");
}

function mask(key: string): string {
  if (key.length <= 8) return "••••";
  return `${key.slice(0, 4)}••••${key.slice(-4)}`;
}

export const getRastrocodeStatus = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => pw.parse(d))
  .handler(async ({ data }) => {
    assertAdmin(data.password);
    const { key, source } = await getRastrocodeKeySource();
    return { configured: Boolean(key), maskedKey: key ? mask(key) : null, source };
  });

/** Confere a chave na RastroCode (GET /balance) antes de salvar: chave recusada não é salva. */
export const saveRastrocodeKeyFn = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => pw.extend({ key: z.string().min(10).max(300) }).parse(d))
  .handler(async ({ data }) => {
    assertAdmin(data.password);
    const key = data.key.trim();
    const test = await testRastrocodeKey(key);
    if (test.status === 401 || test.status === 403) return { ok: false, error: test.error };
    await saveRastrocodeKey(key);
    return { ok: true, test };
  });

export const deleteRastrocodeKeyFn = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => pw.parse(d))
  .handler(async ({ data }) => {
    assertAdmin(data.password);
    await deleteRastrocodeKey();
    return { ok: true };
  });

export const testRastrocodeKeyFn = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => pw.parse(d))
  .handler(async ({ data }) => {
    assertAdmin(data.password);
    const { key } = await getRastrocodeKeySource();
    if (!key) return { ok: false, error: "Nenhuma chave cadastrada" };
    return testRastrocodeKey(key);
  });
