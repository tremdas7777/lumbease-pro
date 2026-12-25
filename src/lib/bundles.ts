/**
 * Catálogo: só o Banheiro Inteligente Lumbease Cão (revenda), uma entrada por combinação de
 * tamanho, descarga e cor. O checkout vende uma por vez (`?plano=<id>`); o preço é
 * sempre recalculado no servidor a partir daqui — o cliente só exibe.
 */

import { PRODUCT_COPY } from "./copy";
import { KITS, KIT_IDS, KIT_PADRAO } from "./banheiro";

export const BUNDLE_IDS = KIT_IDS;
export type BundleId = (typeof BUNDLE_IDS)[number];
export const DEFAULT_BUNDLE_ID: BundleId = KIT_PADRAO;

/** Valor mínimo (produtos, sem frete) para liberar o frete grátis. 0 = frete grátis em qualquer compra. */
export const FREE_SHIPPING_MIN = 0;
export const FREE_SHIPPING_LABEL =
  FREE_SHIPPING_MIN > 0
    ? `Frete grátis em compras acima de R$ ${FREE_SHIPPING_MIN}`
    : "Frete grátis para todo o Brasil";

export const isFreeShippingEligible = (subtotal: number) => subtotal >= FREE_SHIPPING_MIN;

/** Cupom que libera o frete grátis sem exigir o mínimo em produtos. */
export const FREE_SHIPPING_COUPON = "FRETEGRATIS";
export const isFreeShippingCoupon = (code?: string | null): boolean =>
  !!code && code.trim().toUpperCase() === FREE_SHIPPING_COUPON;

/** Selo de frete do produto: grátis quando ele sozinho já passa do mínimo. */
export const bundleShippingLabel = (b: { price: number }) =>
  isFreeShippingEligible(b.price) ? "Frete grátis para todo o Brasil" : FREE_SHIPPING_LABEL;

export type CategoryId = "banheiros";

/** Coleções que aparecem na vitrine (home + menu + sitemap). */
export const COLECOES_VISIVEIS: readonly CategoryId[] = ["banheiros"];

/** Subdivisão dentro de uma coleção; "marca" agrupa as seções. */
export type CollectionSection = { id: string; nome: string; marca: string };

/** Banner do topo da página da coleção (celular 1080×720 e PC 1920×720). */
export type CollectionBanner = { mobile: string; desktop: string; alt: string };

export const categories: readonly {
  id: CategoryId;
  name: string;
  desc: string;
  img: string;
  banner?: CollectionBanner;
  /** Coleção dividida em seções, na ordem da página (cada produto diz a sua em `secao`). */
  secoes?: readonly CollectionSection[];
}[] = [
  {
    id: "banheiros",
    name: "Banheiro Inteligente Lumbease Cão",
    desc: "Banheiro para cachorro com escoamento direto para o ralo.",
    img: "/produto/p-sem-branco.webp",
  },
];

export type ProductOption = { name: string; values: readonly string[] };

/** Bloco da descrição: título, texto, lista de vantagens e uma foto ou GIF do produto ao lado. */
export type RichSection = {
  title: string;
  text: string;
  points?: readonly string[];
  media?: string;
};

/** Avaliação de cliente. Sem data quando a fonte não tem a data real. */
export type Review = {
  author: string;
  rating: number;
  text: string;
  date?: string;
  photos?: readonly string[];
  videos?: readonly string[];
};

export type Bundle = {
  id: BundleId;
  name: string;
  /** Frase curta do card. */
  tag: string;
  price: number;
  compareAtPrice?: number;
  img: string;
  images: readonly string[];
  /** Opções que o cliente escolhe (cor, tamanho...). Vazio = produto sem variação. */
  options: readonly ProductOption[];
  /** Foto mostrada ao escolher um valor de opção (ex.: a cor). */
  optionImages?: Readonly<Record<string, string>>;
  benefits: readonly string[];
  category: CategoryId;
  checkoutProductName: string;
  checkoutProductDescription: string;
  checkoutUrl: string;
  featured?: boolean;
  badge?: string;
  /** Nome curto da estampa (linha de moletons: "Preto", "Galáxia"...). */
  estampa?: string;
  /** Texto da aba "Descrição" (um parágrafo por item). */
  description?: readonly string[];
  /** Aba "Detalhes e medidas": pares rótulo/valor. */
  specs?: readonly (readonly [string, string])[];
  /** Produtos do mesmo grupo aparecem como opções na mesma página (ex.: combo casal / só feminino). */
  group?: string;
  /** Rótulo da opção dentro do grupo ("Combo casal", "Só feminino"...). */
  groupLabel?: string;
  /** Texto curto mostrado embaixo de uma opção (chave = nome da opção sem o "(1º/2º conjunto)"). */
  optionNotes?: Readonly<Record<string, string>>;
  /** Descrição em blocos abaixo do produto (texto + GIF/foto ao lado), como nas lojas grandes. */
  richSections?: readonly RichSection[];
  /** Avaliações selecionadas de clientes reais da loja internacional (traduzidas). */
  reviews?: readonly Review[];
  /** Quadro comparativo "loja x outras": cada linha é uma vantagem. */
  compare?: { title: string; rows: readonly string[] };
  /** false = não aparece nas vitrines (só pela página do grupo). */
  listed?: boolean;
  /**
   * Lançamento ainda em desenvolvimento: aparece na loja com o selo "Em breve", sem preço e sem
   * botão de compra. O checkout (resolveProduct) e o carrinho recusam esses ids.
   */
  emBreve?: boolean;
  /** Produto que não é mais vendido sozinho: a página leva para este. */
  redirectTo?: BundleId;
  /** Título do seletor do grupo na página ("Escolha o combo"). */
  groupTitle?: string;
  /** Peças no combo: o seletor mostra o preço de cada uma e destaca o melhor valor. */
  unidades?: number;
  /** Combo maior do grupo anunciado no card da vitrine junto do preço de 1 ("ou 2 por R$ 89"). */
  comboVitrine?: BundleId;
  /**
   * Opção "Modelo" de valor único que mostra também os outros modelos (valor → produto): tocar num
   * deles leva para a página daquele produto.
   */
  trocaModelo?: Readonly<Record<string, BundleId>>;
  /** Opções mostradas como cartões com foto (nome da opção → valor → foto). */
  optionCards?: Readonly<Record<string, Readonly<Record<string, string>>>>;
  /** Combo com extras oferecidos na página. */
  comboExtras?: boolean;
  /** Subdivisão da coleção em que o produto aparece (ver `secoes` da categoria). */
  secao?: string;
  /** Fica fora da promoção de 50% (ofertas com preço fechado, como os combos). */
  semPromo?: boolean;
  /** Versão infantil: vira um produto irmão ("Adulto" / "Infantil") com preço e tamanhos próprios. */
  kids?: {
    id: BundleId;
    price: number;
    compareAtPrice?: number;
    options: readonly ProductOption[];
    /** Fotos próprias da versão infantil (senão usa as do adulto). */
    images?: readonly string[];
  };
};

export const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Preço sem os centavos quando é redondo: "R$ 79" em vez de "R$ 79,00". */
export const brlCurto = (n: number) => brl(n).replace(/,00$/, "");

/** Oferta de combo para o selo e o preço ("2 por R$ 79"); produto de 1 peça não tem. */
export const ofertaCombo = (b: Pick<Bundle, "price" | "unidades">) =>
  b.unidades && b.unidades > 1 ? `${b.unidades} por ${brlCurto(b.price)}` : undefined;

export const bundles: Bundle[] = [...KITS].map((b) =>
  PRODUCT_COPY[b.id] ? { ...b, richSections: PRODUCT_COPY[b.id] } : b,
);

/** Produtos visíveis na loja. */
export const availableBundles = bundles;

export function parseBundleId(raw: string | undefined | null): BundleId | undefined {
  return (BUNDLE_IDS as readonly string[]).includes(raw ?? "") ? (raw as BundleId) : undefined;
}

export function getBundle(id: string | undefined | null): Bundle {
  const parsed = parseBundleId(id);
  return (
    availableBundles.find((b) => b.id === parsed) ??
    availableBundles.find((b) => b.id === DEFAULT_BUNDLE_ID)!
  );
}

export function getCheckoutUrl(id: string | undefined) {
  return getBundle(id).checkoutUrl;
}

/**
 * Produtos que aparecem nas vitrines (os das coleções visíveis).
 */
export const listedBundles = availableBundles.filter(
  (b) => b.listed !== false && COLECOES_VISIVEIS.includes(b.category),
);

/** Ids que a loja vende hoje. */
export const isVendavel = (id: BundleId) => (KIT_IDS as readonly string[]).includes(id);

/** Produtos em destaque: primeiro card da home e da coleção deles. */
export const DESTAQUE_LOJA: readonly BundleId[] = [KIT_PADRAO];

const destaqueNaFrente = <T extends { id: BundleId }>(l: readonly T[]) => [
  ...l.filter((b) => DESTAQUE_LOJA.includes(b.id)),
  ...l.filter((b) => !DESTAQUE_LOJA.includes(b.id)),
];

export const bundlesByCategory = (cat: CategoryId) =>
  destaqueNaFrente(listedBundles.filter((b) => b.category === cat));

/** Páginas de coleção que juntam produtos escolhidos, além das categorias. */
export const extraCollections: readonly {
  id: string;
  name: string;
  desc: string;
  img: string;
  ids: readonly BundleId[];
}[] = [];

/** Encontra uma categoria ou coleção extra e devolve os produtos dela. */
export function findCollection(id: string) {
  const c = categories.find((x) => x.id === id);
  if (c)
    return {
      id: c.id as string,
      name: c.name,
      desc: c.desc,
      img: c.img,
      banner: c.banner,
      secoes: c.secoes,
      items: bundlesByCategory(c.id),
    };
  const e = extraCollections.find((x) => x.id === id);
  if (!e) return undefined;
  return {
    id: e.id,
    name: e.name,
    desc: e.desc,
    img: e.img,
    banner: undefined,
    secoes: undefined,
    items: e.ids.map((i) => getBundle(i)),
  };
}

/** Opções do mesmo grupo (combo casal / avulsos), na ordem do catálogo. */
export const groupBundles = (b: Bundle) =>
  b.group ? availableBundles.filter((x) => x.group === b.group) : [];

export const discountPct = (b: Pick<Bundle, "price" | "compareAtPrice">) =>
  b.compareAtPrice ? Math.round((1 - b.price / b.compareAtPrice) * 100) : 0;

/** Variação escolhida na URL: valores na ordem das opções, separados por "|". */
export const encodeVariant = (values: readonly string[]) => values.join("|");

/**
 * Valida a variação contra as opções do produto.
 * Devolve os valores escolhidos (`[]` para produto sem variação) ou `null` se faltar/for inválida.
 */
export function parseVariant(b: Bundle, raw: string | undefined | null): string[] | null {
  if (!b.options.length) return [];
  if (!raw) return null;
  const values = raw.split("|");
  if (values.length !== b.options.length) return null;
  return b.options.every((o, i) => o.values.includes(values[i]!)) ? values : null;
}

/**
 * Variação legível. Com o produto, inclui o nome de cada opção ("Tamanho da calça (1º conjunto): M"),
 * para o pedido não ficar ambíguo em kits com várias opções do mesmo tipo.
 */
export const variantLabel = (values: readonly string[], b?: Bundle) =>
  values.map((v, i) => (b?.options[i] ? `${b.options[i]!.name}: ${v}` : v)).join(" · ");

/** Nome do item com a variação, como vai para o pedido no admin. */
export const productLabel = (b: Bundle, values: readonly string[]) =>
  values.length ? `${b.name} — ${variantLabel(values, b)}` : b.name;
