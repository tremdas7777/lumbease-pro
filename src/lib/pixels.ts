/**
 * IDs dos pixels de navegador da loja. Vazio = o script não é carregado.
 *
 * - `meta`: opcional. O pixel do Meta também é cadastrado no /admin (card Meta Pixel) e carregado
 *   de lá; preencha aqui só se quiser iniciar o pixel já no <head>, antes do app.
 * - `tiktok`: ID do pixel do TikTok (ex.: "C0XXXXXXXXXXXXXXXXXX").
 * - `utmify`: pixelId da UTMify para o script de rastreio de UTMs e pixel no navegador
 *   (pixel herdado da Lumbease em 10/12/2026: trocar pelo da loja nova). Não roda no /admin.
 */
export const PIXELS = {
  meta: "", // cadastrar o pixel da loja aqui ou no /admin
  tiktok: "",
  utmify: "6b1a173b065295e80195fc04",
} as const;
