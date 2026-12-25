/**
 * Marca da loja — "Lumbease Pro", o mesmo nome do domínio lumbeasepro.com (pedido do usuário em
 * 24/12/2026; a marca Lumbease é dele). Loja de produto único que REVENDE o
 * Banheiro Inteligente Lumbease Cão. A Lumbease é o fabricante, não a loja: nada de logo ou nome Lumbease
 * como marca da loja (só no nome do produto e como fabricante).
 * Entra no lugar da Lumbease, no mesmo projeto da Vercel e no domínio lumbeasepro.com.
 * Sem WhatsApp no site (tirado a pedido do usuário em 25/12/2026). Atendimento pela página /contato.
 */
export const brand = {
  name: "Lumbease Pro",
  /** Endereço oficial da loja (o webhook dos gateways sempre aponta para cá). */
  siteUrl: "https://lumbeasepro.com",
  productName: "Banheiro Inteligente Lumbease Cão",
  /** Nome genérico que aparece na fatura do cliente (gateways Pix e cartão). */
  gatewayName: "Lumbease Pro",
  tagline: "Banheiro inteligente para cachorro, com o xixi direto para o ralo",
  taglineShort: "Adeus, tapete higiênico",
  manufacturer: "Lumbease",
  manufacturerTagline: "Fabricado pela Lumbease, vendido e garantido pela Lumbease Pro",
  /** Mesma empresa das outras lojas (herdado; confirmar com o usuário). */
  /** CNPJ fora do site por enquanto (pedido do usuário em 25/12/2026). Vazio = não aparece. */
  cnpj: "",
  /** E-mail de atendimento mostrado em /contato. Vazio = a loja fica sem canal de contato (falta o usuário passar). */
  email: "",
  whatsapp: {
    /**
     * Número inicial em E.164 (55 + DDD + número), sem símbolos. Depois de trocado no
     * admin (Configurações da loja → Botão de WhatsApp), vale o do admin. Vazio = oculto.
     */
    phoneE164: "",
    /** Mensagem pronta do link. O número atende várias lojas, então ela diz de qual o cliente veio. */
    message: "Olá! Vim pelo site da Lumbease Pro e quero tirar uma dúvida sobre o banheiro para cachorro.",
  },
  colors: {
    primary: "#1d6fb8",
    primaryDark: "#175c99",
    primaryDeep: "#114676",
    onPrimary: "#ffffff",
    surfaceTint: "#eef4fa",
  },
} as const;
