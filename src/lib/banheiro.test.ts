import { describe, expect, test } from "bun:test";
import { getBundle, isVendavel, parseBundleId, parseVariant } from "./bundles";
import { KITS, KIT_IDS, PRECO_UNIDADE, galeriaDe, getKit, idDe, naCaixa, partesDe, precoMinimoTamanho } from "./banheiro";
import { upsellPrice, upsellSelection } from "./upsell";
import { ORDER_BUMPS } from "./order-bump";

describe("catálogo do banheiro", () => {
  test("18 combinações, todas vendáveis e sem variação no checkout", () => {
    expect(KITS).toHaveLength(18);
    expect(new Set(KIT_IDS).size).toBe(18);
    for (const k of KITS) {
      const id = parseBundleId(k.id)!;
      expect(isVendavel(id)).toBe(true);
      expect(getBundle(id).price).toBe(k.price);
      expect(parseVariant(getBundle(id), undefined)).toEqual([]);
      expect(k.checkoutUrl).toBe(`/checkout?plano=${k.id}`);
    }
    expect(parseBundleId("kit1")).toBeUndefined();
  });

  test("preços 60% abaixo da Lumbease, terminando em ,90 e sem preço riscado", () => {
    expect(getKit("p-sem-branco").price).toBe(247.9);
    expect(getKit("p-sem-preto").price).toBe(267.9);
    expect(getKit("m-torneira-branco").price).toBe(291.9);
    expect(getKit("g-timer-preto").price).toBe(467.9);
    expect(PRECO_UNIDADE).toBe(247.9);
    expect(precoMinimoTamanho("g")).toBe(291.9);
    for (const k of KITS) {
      expect(k.compareAtPrice).toBeUndefined();
      expect(Math.round(k.price * 100) % 100).toBe(90);
    }
  });

  test("id ↔ partes e combinação padrão", () => {
    expect(idDe("m", "timer", "preto")).toBe("m-timer-preto");
    expect(partesDe("g-torneira-branco")).toEqual({ t: "g", d: "torneira", c: "branco" });
    expect(getKit("xyz").id).toBe("p-sem-branco");
    expect(getKit(undefined).id).toBe("p-sem-branco");
  });

  test("galeria começa na foto da combinação e a caixa muda com a descarga", () => {
    expect(galeriaDe("m-timer-preto")[0]!.src).toBe("/produto/m-timer-preto.webp");
    expect(naCaixa("sem").some((i) => /timer/i.test(i))).toBe(false);
    expect(naCaixa("timer").some((i) => /timer/i.test(i))).toBe(true);
    expect(naCaixa("torneira").some((i) => /torneira/i.test(i))).toBe(true);
  });

  test("pós-compra: mais 1 unidade (escondida) custa metade da combinação comprada; sem order bump", () => {
    expect(upsellPrice(getKit("p-sem-branco"))).toBe(123.95);
    expect(upsellSelection(getKit("p-sem-branco"), ["seguro"]).total).toBe(29.9);
    expect(ORDER_BUMPS).toHaveLength(0);
  });
});
