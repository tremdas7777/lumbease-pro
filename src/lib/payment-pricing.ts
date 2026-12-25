/**
 * Regras de preço por forma de pagamento (usadas no servidor para cobrar e no cliente só para exibir).
 * Preço de tabela = cartão. Pix tem desconto sobre os produtos (o frete não entra no desconto).
 */
/** Herdado da Lumbease: 10% no Pix, só enquanto o cartão está ligado (10/12/2026). Ex.: 0.05 = 5%. */
export const PIX_DISCOUNT = 0.1;
/** Sem parcelamento: o cartão é só à vista (o usuário pediu em 26/10). */
export const CARD_MAX_INSTALLMENTS = 1;

export type PayMethod = "pix" | "card";

/**
 * Valores em centavos. `products` = plano + order bump, já sem desconto.
 * `pixDiscount`: liga o desconto do Pix (só com o cartão ligado no /admin).
 */
export function checkoutTotals(o: {
  products: number;
  frete: number;
  method: PayMethod;
  pixDiscount: boolean;
}) {
  const products = Math.round(o.products * 100);
  const frete = Math.round(o.frete * 100);
  const discount = o.method === "pix" && o.pixDiscount ? Math.round(products * PIX_DISCOUNT) : 0;
  return { products, frete, discount, total: products - discount + frete };
}

/** Preço no Pix de um produto (tabela − PIX_DISCOUNT), em reais. */
export const pixPrice = (p: number) => Math.round(p * (1 - PIX_DISCOUNT) * 100) / 100;
