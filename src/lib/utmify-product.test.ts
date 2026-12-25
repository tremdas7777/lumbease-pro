import { describe, expect, test } from "bun:test";
import { utmifyMainProduct } from "./utmify-product";
import { KITS } from "./banheiro";

describe("utmifyMainProduct", () => {
  test("todos os kits vão com o mesmo id e nome; o kit fica no plano", () => {
    const ps = KITS.map((k) => utmifyMainProduct(k.id, k.name, Math.round(k.price * 100)));
    expect(new Set(ps.map((p) => p.id)).size).toBe(1);
    expect(new Set(ps.map((p) => p.name)).size).toBe(1);
    expect(ps[0]!.name).toBe("Lumbease Pro - Banheiro Inteligente Lumbease Cão");
    expect(ps.map((p) => p.planId)).toEqual(KITS.map((k) => k.id));
    expect(ps[1]!.priceInCents).toBe(Math.round(KITS[1]!.price * 100));
  });
});
