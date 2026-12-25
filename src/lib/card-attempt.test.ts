import { describe, expect, test } from "bun:test";
import { CardFail, codigoDoErro, limparMotivo } from "@/lib/card-attempt";

describe("registro de tentativas no cartão", () => {
  test("nunca guarda número de cartão, CPF ou CVV", () => {
    expect(limparMotivo("Cartão 4111 1111 1111 1111 recusado")).toBe("Cartão ••• recusado");
    expect(limparMotivo("cpf 529.982.247-25 inválido")).toBe("cpf ••• inválido");
    expect(limparMotivo("erro 400")).toBe("erro 400");
    expect(limparMotivo("")).toBeNull();
    expect(limparMotivo("x".repeat(500))!.length).toBe(240);
  });

  test("lê o código do SDK só quando tem formato de código", () => {
    expect(codigoDoErro({ code: "INVALID_CARD_NUMBER" })).toBe("INVALID_CARD_NUMBER");
    expect(codigoDoErro({ code: "algo estranho" })).toBeNull();
    expect(codigoDoErro(null)).toBeNull();
  });

  test("CardFail guarda a etapa e mostra a mensagem do cliente", () => {
    const e = new CardFail(
      "Confira os dados",
      "validar",
      "CARD_DATA_REQUIRED",
      "Card data is required",
    );
    expect(e.message).toBe("Confira os dados");
    expect(e.etapa).toBe("validar");
    expect(e).toBeInstanceOf(Error);
  });
});

describe("resumo do cartão no /admin", () => {
  test("conta tentativas, aprovados e erros, com o último erro por sessão", async () => {
    const { resumirCartao } = await import("@/lib/card-attempt");
    const ev = (s: string, t: string, metadata: Record<string, unknown>) => ({
      session_id: s,
      created_at: `2026-11-27T${t}:00Z`,
      metadata,
    });
    const { resumo, porSessao } = resumirCartao([
      ev("a", "10:00", { fase: "enviou" }),
      ev("a", "10:01", {
        fase: "erro",
        etapa: "validar",
        codigo: "INVALID_CARD_NUMBER",
        name: "Ana",
      }),
      ev("a", "10:02", { fase: "enviou" }),
      ev("a", "10:03", { fase: "erro", etapa: "cobrar", motivo: "Pagamento recusado" }),
      ev("b", "11:00", { fase: "enviou" }),
      ev("b", "11:01", { fase: "aprovado" }),
      ev("c", "12:00", { fase: "outra" }),
    ]);
    expect(resumo).toMatchObject({ tentativas: 3, aprovados: 1, pendentes: 0, erros: 2 });
    expect(resumo.ultimosErros[0]!.etapa).toBe("cobrar");
    expect(porSessao.get("a")).toMatchObject({
      tentativas: 2,
      ultimoErro: { motivo: "Pagamento recusado" },
    });
    expect(porSessao.has("c")).toBe(false);
  });
});
