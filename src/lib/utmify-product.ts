import { brand } from "@/lib/brand";
import { PRODUTO_NOME } from "@/lib/banheiro";

/**
 * Produto principal como a UTMify recebe: sempre o MESMO id e nome, qualquer que seja a combinação
 * (tamanho, descarga, cor), para um filtro por produto na UTMify pegar todas as vendas.
 * A combinação vai em planId/planName. ATENÇÃO: o pixel da UTMify herdado da Lumbease filtrava pelo
 * produto "Lumbease - Cinta Lombar Lumbease Pro"; com a loja nova o filtro precisa ser refeito.
 */
export function utmifyMainProduct(bundleId: string, bundleName: string, priceInCents: number) {
  return {
    id: "banheiro",
    name: `${brand.name} - ${PRODUTO_NOME}`,
    planId: bundleId,
    planName: bundleName,
    priceInCents,
  };
}
