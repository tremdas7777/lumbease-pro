import type { Bundle } from "@/lib/bundles";

/**
 * Banheiro Inteligente Lumbease Cão — o produto da loja (24/12/2026). A loja REVENDE: o fabricante é a
 * Lumbease; a loja é a Lumbease Pro e usa o seu próprio nome.
 *
 * Cada combinação tamanho × descarga × cor é um produto do catálogo (id "m-torneira-preto"), com o
 * seu preço e a sua foto. O checkout recebe `?plano=<id>` e recalcula tudo a partir daqui.
 *
 * Preços: 60% abaixo dos da Lumbease (ver PRECOS), sem preço "de" nem selo de desconto.
 */

export const TAMANHOS = [
  {
    id: "p",
    nome: "Pequeno",
    medidas: "70 × 53 cm",
    porte: "Cães pequenos",
    racas: "Pug, Shih-tzu, Lhasa, Maltês",
  },
  {
    id: "m",
    nome: "Médio",
    medidas: "70 × 70 cm",
    porte: "Cães médios",
    racas: "Beagle, Cocker, Buldogue Francês, Dachshund",
  },
  {
    id: "g",
    nome: "Grande",
    medidas: "100 × 70 cm",
    porte: "Grandes e gigantes, até 80 kg",
    racas: "Golden, Border Collie, Bernese, Bull Terrier",
  },
] as const;

export const DESCARGAS = [
  {
    id: "sem",
    nome: "Sem conexão para torneira",
    curto: "Básico",
    texto: "O xixi escoa pela mangueira até o ralo. Na limpeza, é só jogar um pouco de água na bandeja.",
  },
  {
    id: "torneira",
    nome: "Com conexão para torneira",
    curto: "Com descarga",
    texto: "Liga numa torneira próxima: abriu a água, a bandeja se lava sozinha, como uma descarga.",
  },
  {
    id: "timer",
    nome: "Com timer",
    curto: "Descarga automática",
    texto: "Conexão para torneira + timer programável: a descarga acontece sozinha nos horários que você escolher.",
  },
] as const;

export const CORES = [
  { id: "branco", nome: "Branco com cinza", amostra: ["#f4f4f2", "#8a8f94"] },
  { id: "preto", nome: "Preto com preto", amostra: ["#1d1f21", "#3a3d40"] },
] as const;

export type TamanhoId = (typeof TAMANHOS)[number]["id"];
export type DescargaId = (typeof DESCARGAS)[number]["id"];
export type CorId = (typeof CORES)[number]["id"];

/** Preço de cada combinação na página da Lumbease (24/12/2026), só como base do cálculo abaixo. */
const PRECOS_LUMBEASE: Record<TamanhoId, Record<DescargaId, Record<CorId, number>>> = {
  p: {
    sem: { branco: 619.9, preto: 669.9 },
    torneira: { branco: 699.9, preto: 749.9 },
    timer: { branco: 999.8, preto: 1049.8 },
  },
  m: {
    sem: { branco: 649.9, preto: 699.9 },
    torneira: { branco: 729.9, preto: 779.9 },
    timer: { branco: 1029.8, preto: 1079.8 },
  },
  g: {
    sem: { branco: 729.9, preto: 779.9 },
    torneira: { branco: 819.9, preto: 869.9 },
    timer: { branco: 1119.8, preto: 1169.8 },
  },
};

/** Preço inicial da loja: 60% abaixo do preço de referência, sem aparecer como desconto. */
const sessentaMenos = (p: number) => Math.floor(Math.round(p * 40) / 100) + 0.9;

/** Redução adicional de 30% sobre o preço atual, mantendo o final comercial em ,90. */
const trintaMenosDoAtual = (p: number) => Math.floor((p * 0.7) / 10) * 10 + 0.9;

const PRECOS = Object.fromEntries(
  Object.entries(PRECOS_LUMBEASE).map(([t, ds]) => [
    t,
    Object.fromEntries(
      Object.entries(ds).map(([d, cs]) => [
        d,
        Object.fromEntries(Object.entries(cs).map(([c, p]) => [c, trintaMenosDoAtual(sessentaMenos(p))])),
      ]),
    ),
  ]),
) as Record<TamanhoId, Record<DescargaId, Record<CorId, number>>>;

export const KIT_IDS = [
  "p-sem-branco", "p-sem-preto", "p-torneira-branco", "p-torneira-preto", "p-timer-branco", "p-timer-preto",
  "m-sem-branco", "m-sem-preto", "m-torneira-branco", "m-torneira-preto", "m-timer-branco", "m-timer-preto",
  "g-sem-branco", "g-sem-preto", "g-torneira-branco", "g-torneira-preto", "g-timer-branco", "g-timer-preto",
] as const;
export type KitId = (typeof KIT_IDS)[number];

export const idDe = (t: TamanhoId, d: DescargaId, c: CorId) => `${t}-${d}-${c}` as KitId;
export const partesDe = (id: KitId) => {
  const [t, d, c] = id.split("-") as [TamanhoId, DescargaId, CorId];
  return { t, d, c };
};

export const PRODUTO_NOME = "Banheiro Inteligente Lumbease Cão";
export const PRODUTO_CURTO = "Lumbease Cão";

/** Menor preço do catálogo ("a partir de"). */
export const PRECO_UNIDADE = Math.min(...Object.values(PRECOS).flatMap((d) => Object.values(d).flatMap(Object.values)));

/** Fotos do fabricante (`bun scripts/fotos.ts`). Uma por combinação, mesmo nome do id. */
export const fotoDe = (id: KitId) => `/produto/${id}.webp`;

export const FOTOS = {
  /** Foto principal: Pequeno branco, com o cachorro em cima. */
  produto: fotoDe("p-sem-branco"),
  preto: fotoDe("g-sem-preto"),
  torneira: fotoDe("p-torneira-branco"),
  timer: fotoDe("p-timer-branco"),
  /** Fotos grandes (1600 px) do Grande sem conexão, com o golden retriever. */
  destaquePreto: "/produto/destaque-preto.webp",
  destaqueBranco: "/produto/destaque-branco.webp",
  /** Quadro do vídeo do escoamento (água caindo na grade). */
  escoamento: "/video/escoamento.webp",
  /** Mangueira encaixada no ralo, de perto (quadro do vídeo, sem legenda). */
  ralo: "/video/ralo.webp",
  /** Grande preto com conexão para torneira. */
  torneiraPreto: fotoDe("g-torneira-preto"),
} as const;

export const VIDEO_ESCOAMENTO = "/video/escoamento.mp4";

export type FotoGaleria = { src: string; alt: string; pos?: string; contain?: boolean };

/** Galeria da página: a foto da combinação escolhida primeiro, depois as outras descargas e cores. */
export function galeriaDe(id: KitId): FotoGaleria[] {
  const { t, d, c } = partesDe(id);
  const tam = TAMANHOS.find((x) => x.id === t)!;
  const vistas: KitId[] = [
    id,
    ...DESCARGAS.filter((x) => x.id !== d).map((x) => idDe(t, x.id, c)),
    idDe(t, d, c === "branco" ? "preto" : "branco"),
  ];
  return [
    ...vistas.map((v) => {
      const p = partesDe(v);
      const desc = DESCARGAS.find((x) => x.id === p.d)!;
      const cor = CORES.find((x) => x.id === p.c)!;
      return { src: fotoDe(v), alt: `${PRODUTO_NOME} ${tam.nome}, ${desc.nome.toLowerCase()}, ${cor.nome.toLowerCase()}` };
    }),
    { src: FOTOS.ralo, alt: "Mangueira do banheiro levando o xixi direto para o ralo" },
  ];
}

/** O que vem na caixa (dados do fabricante). */
export function naCaixa(d: DescargaId): string[] {
  return [
    "Bandeja base com sistema de escoamento",
    "Grade superior removível (tapete elevado)",
    "Mangueira de escoamento de 1,5 m",
    "Ponteira fixadora e ralo da bandeja",
    ...(d !== "sem" ? ["Conexão de entrada de água para torneira"] : []),
    ...(d === "timer" ? ["Timer de descarga programável"] : []),
    "Manual de instalação",
  ];
}

/** Ficha técnica de uma combinação. */
export function specsDe(id: KitId): (readonly [string, string])[] {
  const { t, d, c } = partesDe(id);
  const tam = TAMANHOS.find((x) => x.id === t)!;
  return [
    ["Tamanho", `${tam.nome} · ${tam.medidas}`],
    ["Altura", "10 cm (bandeja)"],
    ["Indicado para", `${tam.porte} (${tam.racas})`],
    ["Descarga", DESCARGAS.find((x) => x.id === d)!.nome],
    ["Cor", CORES.find((x) => x.id === c)!.nome],
    ["Material", "Polímero de alta resistência, lavável"],
    ["Escoamento", "Mangueira até o ralo (ou reservatório, se não houver ralo)"],
    ["Fabricante", "Lumbease"],
  ];
}

const BENEFICIOS = [
  "O xixi vai direto para o ralo: adeus tapete higiênico",
  "Grade elevada: as patinhas não encostam no xixi",
  "Sem cheiro de xixi acumulado pela casa",
  "Cocô fica em cima da grade, é só recolher",
] as const;

const variante = (t: TamanhoId, d: DescargaId, c: CorId): Bundle => {
  const id = idDe(t, d, c);
  const tam = TAMANHOS.find((x) => x.id === t)!;
  const desc = DESCARGAS.find((x) => x.id === d)!;
  const cor = CORES.find((x) => x.id === c)!;
  const nome = `${PRODUTO_NOME} ${tam.nome} — ${desc.nome}, ${cor.nome.toLowerCase()}`;
  return {
    id,
    name: nome,
    tag: "O xixi vai direto para o ralo",
    price: PRECOS[t][d][c],
    img: fotoDe(id),
    images: galeriaDe(id).map((g) => g.src),
    options: [],
    benefits: BENEFICIOS,
    description: [
      "O Lumbease Cão é um banheiro inteligente para cachorro com escoamento direto para o ralo. Ele substitui de vez o tapete higiênico e o jornal: o xixi escorre pela bandeja e sai pela mangueira, e o cocô fica em cima da grade, pronto para recolher e jogar no vaso.",
      `Tamanho ${tam.nome} (${tam.medidas}), indicado para ${tam.porte.toLowerCase()}. ${desc.texto}`,
    ],
    specs: specsDe(id),
    category: "banheiros",
    checkoutProductName: `${PRODUTO_CURTO} ${tam.nome} · ${desc.curto} · ${cor.nome}`,
    checkoutProductDescription: `Banheiro inteligente para cachorro, tamanho ${tam.nome.toLowerCase()}, ${desc.nome.toLowerCase()}, ${cor.nome.toLowerCase()}.`,
    checkoutUrl: `/checkout?plano=${id}`,
    unidades: 1,
    group: "banheiro",
    groupLabel: `${tam.nome} · ${desc.curto} · ${cor.nome}`,
  };
};

export const KITS: readonly Bundle[] = KIT_IDS.map((id) => {
  const { t, d, c } = partesDe(id);
  return variante(t, d, c);
});

export const KIT_PADRAO: KitId = "p-sem-branco";

export const getKit = (id: string | undefined | null) =>
  KITS.find((k) => k.id === id) ?? KITS.find((k) => k.id === KIT_PADRAO)!;

/** Menor preço de um tamanho (para "a partir de" nos cartões). */
export const precoMinimoTamanho = (t: TamanhoId) => Math.min(...Object.values(PRECOS[t]).flatMap(Object.values));
