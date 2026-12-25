import { describe, expect, test } from "bun:test";
import {
  calcularResultado,
  FIN_PADRAO,
  itensDoPedido,
  lerFinConfig,
  type FinPedido,
} from "./financeiro";
import { pushcutMessage } from "./pushcut.server";
import { normalizarContas } from "./financeiro.server";

const cfg = {
  ...FIN_PADRAO,
  pixPct: 2,
  pixFixo: 1,
  cartaoPct: 5,
  cartaoFixo: 0.5,
  impostoPct: 6,
  impostoAdsPct: 12.15,
  custoUnidade: 30,
  custoExtra: 4,
  custoEnvio: 15,
};

const pedido = (o: Partial<FinPedido>): FinPedido => ({
  status: "paid",
  amount_cents: 8900,
  bundle_id: "kit1",
  customer: { method: "pix" },
  ...o,
});

describe("resultado no estilo UTMify", () => {
  test("conta taxas, imposto, custos, anúncios e lucro", () => {
    const r = calcularResultado(
      [
        pedido({}), // 1 unidade, Pix
        pedido({
          amount_cents: 14900,
          bundle_id: "kit1",
          customer: { method: "card", bumps: [{}] },
        }),
        pedido({ status: "waiting_payment", amount_cents: 8900 }),
        pedido({ status: "expired" }),
        pedido({ customer: { method: "pix", testOf: "x" } }), // teste do admin: fora
      ],
      10000,
      cfg,
    );
    expect(r.vendas).toBe(2);
    expect(r.faturamentoBruto).toBe(23800);
    // Pix: 2% de 89 + R$1 = 278; cartão: 5% de 149 + R$0,50 = 795
    expect(r.taxasGateway).toBe(278 + 795);
    expect(r.imposto).toBe(1428);
    expect(r.unidades).toBe(2);
    expect(r.custoProdutos).toBe(2 * 3000 + 400);
    expect(r.custoEnvio).toBe(2 * 1500);
    expect(r.gastoTotal).toBe(10000 + 1215);
    expect(r.lucro).toBe(23800 - 1073 - 1428 - 6400 - 3000 - 11215);
    expect(r.pendentes).toBe(1);
    expect(r.pendentesCents).toBe(8900);
    expect(r.cpa).toBe(Math.round(11215 / 2));
    expect(r.roas).toBeCloseTo(23800 / 11215);
  });

  test("antecipação do cartão incide sobre o que sobra depois da taxa", () => {
    const c = {
      ...FIN_PADRAO,
      cartaoPct: 46.78,
      cartaoFixo: 6.99,
      antecipacaoPct: 2.5,
      pixPct: 8.99,
      pixFixo: 4.99,
    };
    const r = calcularResultado(
      [
        pedido({ amount_cents: 100000, customer: { method: "card" } }),
        pedido({ amount_cents: 100000 }),
      ],
      0,
      c,
    );
    // Cartão: 46,78% de 1000 + 6,99 = 474,79; antecipação 2,5% de 525,21 = 13,13. Pix: 89,90 + 4,99.
    expect(r.taxasGateway).toBe(47479 + 1313 + 9489);
  });

  test("upsell soma no faturamento mas não paga envio; só o kit leva produto", () => {
    expect(itensDoPedido(pedido({ customer: { upsellOf: "a", upsellItems: ["kit"] } }))).toEqual({
      unidades: 1,
      extras: 0,
    });
    expect(itensDoPedido(pedido({ customer: { upsellOf: "a", upsellItems: ["seguro"] } }))).toEqual(
      { unidades: 0, extras: 0 },
    );
    const r = calcularResultado(
      [
        pedido({}),
        pedido({ amount_cents: 2990, customer: { upsellOf: "a", upsellItems: ["expresso"] } }),
      ],
      0,
      cfg,
    );
    expect(r.vendasPrincipais).toBe(1);
    expect(r.custoEnvio).toBe(1500);
    expect(r.roas).toBeNull();
  });

  test("configuração salva incompleta vira zero", () => {
    expect(lerFinConfig({ pixPct: "2.5", custoUnidade: -3 })).toEqual({
      ...FIN_PADRAO,
      pixPct: 2.5,
    });
  });

  test("contas de anúncio aceitam act_ e vírgulas", () => {
    expect(
      normalizarContas("act_1038278202502530, 1038278202502530;  act_28004632602549810"),
    ).toEqual(["1038278202502530", "28004632602549810"]);
  });

  test("mensagem do Pushcut: só pendente/aprovada e o valor", () => {
    const espacos = (s: string) => s.replace(/\s/g, " ");
    const a = pushcutMessage("aprovada", 14900, { produto: "Homem de Ferro", metodo: "pix" });
    expect(a.title).toBe("💰 Venda aprovada");
    expect(espacos(a.text)).toBe("R$ 149,00");
    const p = pushcutMessage("pendente", 8900, { metodo: "card", upsell: true });
    expect(p.title).toBe("⏳ Venda pendente");
    expect(espacos(p.text)).toBe("R$ 89,00");
    expect(JSON.stringify(a) + JSON.stringify(p)).not.toMatch(/Névoa|Homem|Pix|Cartão|Upsell/);
  });
});
