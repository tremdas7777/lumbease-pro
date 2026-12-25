/**
 * Order bump do checkout (o "leve junto" marcado com um clique). Preço usado no servidor; o
 * cliente só exibe.
 */
export const BUMP_IDS = ["extra"] as const;
export type BumpId = (typeof BUMP_IDS)[number];

export type OrderBumpItem = {
  id: BumpId;
  name: string;
  fullName: string;
  /** Nome genérico enviado ao gateway (fatura). */
  gatewayName: string;
  price: number;
  /** Preço "de" (riscado). Sem ele, a oferta mostra só o preço. */
  compareAt?: number;
  img: string;
};

/** Lumbease Pro: sem order bump por enquanto. */
export const ORDER_BUMPS: readonly OrderBumpItem[] = [];

/** Bumps escolhidos, na ordem do checkout (ids repetidos ou desconhecidos são ignorados). */
export const getBumps = (ids: readonly string[]) => ORDER_BUMPS.filter((b) => ids.includes(b.id));

/** Soma dos bumps escolhidos, em reais. */
export const bumpsTotal = (ids: readonly string[]) =>
  Math.round(getBumps(ids).reduce((s, b) => s + b.price * 100, 0)) / 100;
