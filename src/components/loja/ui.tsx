import { useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, Check, Minus, Plus } from "lucide-react";
import { trackCheckoutClick } from "@/lib/analytics";
import { brl } from "@/lib/bundles";
import { FAQ } from "@/lib/faq";
import {
  DESCARGAS,
  FOTOS,
  PRECO_UNIDADE,
  PRODUTO_NOME,
  TAMANHOS,
  VIDEO_ESCOAMENTO,
  fotoDe,
  getKit,
  idDe,
  precoMinimoTamanho,
  type KitId,
  type TamanhoId,
} from "@/lib/banheiro";

/* ------------------------------------------------------------------ hooks */

/** Vai ao checkout com a combinação escolhida (o servidor recalcula o preço pelo catálogo). */
export function useComprar(source: string) {
  const navigate = useNavigate();
  return useCallback(
    (id: KitId) => {
      const k = getKit(id);
      trackCheckoutClick({ source, bundleId: k.id, bundleName: k.name, value: k.price });
      navigate({ to: "/checkout", search: { plano: k.id } });
    },
    [navigate, source],
  );
}

/** Na home, todo botão de compra leva à página do produto (na combinação escolhida). */
export function useIrProduto() {
  const navigate = useNavigate();
  return useCallback(
    (kit?: KitId) => navigate({ to: "/produto", search: kit ? { plano: kit } : {} }),
    [navigate],
  );
}

function maisDiasUteis(d: Date, n: number) {
  const r = new Date(d);
  let falta = n;
  while (falta > 0) {
    r.setDate(r.getDate() + 1);
    const dia = r.getDay();
    if (dia !== 0 && dia !== 6) falta--;
  }
  return r;
}
const diaMes = (d: Date) => d.toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(".", "");

/** Previsão do Frete Grátis (despacho em 1 dia útil + 7 a 10 dias úteis). Só no navegador. */
export function usePrevisao() {
  const [txt, setTxt] = useState<string | null>(null);
  useEffect(() => {
    const hoje = new Date();
    setTxt(`${diaMes(maisDiasUteis(hoje, 8))} e ${diaMes(maisDiasUteis(hoje, 11))}`);
  }, []);
  return txt;
}

/** Entra suave quando aparece na tela (uma vez). */
export function Fade({
  children,
  className = "",
  delay = 0,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  as?: "div" | "li" | "section";
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") return void el.classList.add("in");
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es)
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
      },
      { rootMargin: "0px 0px -6% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    // @ts-expect-error ref genérico para as tags permitidas
    <Tag ref={ref} className={`pm-fade ${className}`} style={{ "--d": `${delay}ms` }}>
      {children}
    </Tag>
  );
}

/** Cabeçalho de seção: título grande à esquerda, texto de apoio à direita (no computador). */
export function CabecalhoSecao({ titulo, texto, id }: { titulo: ReactNode; texto?: ReactNode; id?: string }) {
  return (
    <Fade className="grid gap-5 lg:grid-cols-12 lg:items-end lg:gap-10">
      <h2 id={id} className="pm-h2 text-[36px] sm:text-[48px] lg:col-span-7 lg:text-[60px]">
        {titulo}
      </h2>
      {texto && (
        <p className="max-w-md text-[17px] leading-[1.6] text-[var(--pm-mute)] lg:col-span-5 lg:justify-self-end">
          {texto}
        </p>
      )}
    </Fade>
  );
}

/** Sanfona com linha fina: + que vira ×. */
export function Acordeao({
  titulo,
  children,
  aberta = false,
  id,
}: {
  titulo: string;
  children: ReactNode;
  aberta?: boolean;
  id?: string;
}) {
  return (
    <details id={id} className="pm-acc scroll-mt-28 border-b border-[var(--pm-line)]" open={aberta}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[16px] font-medium">
        {titulo}
        <Plus className="pm-acc-ico h-[18px] w-[18px] shrink-0 text-[var(--pm-mute)] transition-transform" strokeWidth={1.5} />
      </summary>
      <div className="pb-6 pr-8 text-[15px] leading-[1.65] text-[var(--pm-ink-2)]">{children}</div>
    </details>
  );
}

/* ----------------------------------------------------------- seções */

const PASSOS = [
  {
    t: "Encaixe perto de um ralo",
    d: "A mangueira de 1,5 m leva o xixi até o ralo da área de serviço, da varanda ou do banheiro. Sem obra e sem ferramenta.",
  },
  {
    t: "Seu cão usa a grade",
    d: "A grade fica elevada da bandeja. O xixi passa por ela e escorre; as patinhas não encostam em nada molhado.",
  },
  {
    t: "Você só recolhe o cocô",
    d: "O cocô fica em cima da grade. Recolha, jogue no vaso e dê uma água na bandeja. Nos modelos com conexão, basta abrir a torneira.",
  },
] as const;

/** Vídeo do escoamento ao lado dos três passos. */
export function ComoFunciona() {
  return (
    <section id="como-funciona" className="scroll-mt-24 bg-white">
      <div className="pm-wrap py-24 sm:py-32">
        <CabecalhoSecao
          titulo="O xixi vai direto para o ralo."
          texto="A bandeja tem caimento até a saída da mangueira. Nada fica parado, nada empoça, nada vira cheiro pela casa."
        />
        <div className="mt-14 grid gap-12 lg:mt-20 lg:grid-cols-12 lg:gap-10">
          <Fade className="overflow-hidden rounded-[6px] bg-[var(--pm-stone)] lg:col-span-7">
            <video
              src={VIDEO_ESCOAMENTO}
              poster={FOTOS.escoamento}
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              aria-label="Água sendo jogada na grade e escoando pela mangueira até o ralo"
              className="aspect-[4/3] w-full object-cover"
            />
          </Fade>
          <ol className="lg:col-span-5 lg:pl-6">
            {PASSOS.map((p, i) => (
              <Fade as="li" key={p.t} delay={i * 80} className="border-t border-[var(--pm-line)] py-7 first:pt-7 last:pb-0">
                <span className="pm-num">0{i + 1}</span>
                <h3 className="pm-h3 mt-3 text-[22px]">{p.t}</h3>
                <p className="mt-2.5 text-[15.5px] leading-[1.65] text-[var(--pm-mute)]">{p.d}</p>
              </Fade>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

const DETALHES = [
  ["Grade elevada e removível", "Separa o cão do xixi e sai inteira para lavar."],
  ["Polímero de alta resistência", "Aguenta até 80 kg no tamanho Grande."],
  ["10 cm de altura", "Baixo o bastante para cães pequenos e idosos subirem sem esforço."],
  ["Lava em minutos", "Água, escova macia e detergente neutro. Sem peças escondidas."],
] as const;

/** Foto grande + lista de detalhes de construção. */
export function Detalhes() {
  return (
    <section className="bg-[var(--pm-stone)]">
      <div className="pm-wrap grid gap-12 py-24 sm:py-32 lg:grid-cols-12 lg:items-center lg:gap-16">
        <Fade className="overflow-hidden rounded-[6px] lg:col-span-6">
          <img
            src={FOTOS.torneiraPreto}
            alt={`${PRODUTO_NOME} preto, tamanho Grande, com conexão para torneira`}
            width={1100}
            height={1100}
            loading="lazy"
            className="aspect-[4/5] w-full object-cover object-[40%_center]"
          />
        </Fade>
        <div className="lg:col-span-6 lg:pl-6">
          <Fade>
            <h2 className="pm-h2 text-[36px] sm:text-[48px] lg:text-[56px]">Feito para ficar anos no mesmo lugar.</h2>
            <p className="mt-6 max-w-md text-[17px] leading-[1.6] text-[var(--pm-mute)]">
              Tapete higiênico é de um dia só. O banheiro é uma peça da casa: firme, lavável e do tamanho certo para o
              seu cão.
            </p>
          </Fade>
          <dl className="mt-12 grid gap-x-10 sm:grid-cols-2">
            {DETALHES.map(([t, d], i) => (
              <Fade key={t} delay={i * 60} className="border-t border-[var(--pm-line-2)] py-6">
                <dt className="text-[16px] font-semibold">{t}</dt>
                <dd className="mt-1.5 text-[15px] leading-[1.6] text-[var(--pm-mute)]">{d}</dd>
              </Fade>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

/** Os três tamanhos, com foto, medidas, porte e preço inicial. */
export function Tamanhos({ onEscolher }: { onEscolher: (t: TamanhoId) => void }) {
  return (
    <section id="tamanhos" className="scroll-mt-24 bg-white">
      <div className="pm-wrap py-24 sm:py-32">
        <CabecalhoSecao
          titulo="Um tamanho para cada porte."
          texto="Todos têm 10 cm de altura. Com mais de um cão em casa, escolha um tamanho acima do ideal para o maior."
        />
        <div className="mt-14 grid gap-x-6 gap-y-14 md:grid-cols-3 lg:mt-20">
          {TAMANHOS.map((t, i) => (
            <Fade key={t.id} delay={i * 80}>
              <button type="button" onClick={() => onEscolher(t.id)} className="group block w-full text-left">
                <div className="overflow-hidden rounded-[6px] bg-[var(--pm-stone)]">
                  <img
                    src={fotoDe(idDe(t.id, "sem", "branco"))}
                    alt={`${PRODUTO_NOME} ${t.nome}`}
                    width={1100}
                    height={1100}
                    loading="lazy"
                    className="aspect-square w-full object-cover transition duration-700 ease-out group-hover:scale-[1.025]"
                  />
                </div>
                <div className="mt-6 flex items-baseline justify-between gap-4 border-b border-[var(--pm-line)] pb-5">
                  <h3 className="pm-h3 text-[26px]">{t.nome}</h3>
                  <span className="text-[15px] tabular-nums text-[var(--pm-mute)]">{t.medidas}</span>
                </div>
                <p className="mt-5 text-[15px] font-medium">{t.porte}</p>
                <p className="mt-1 text-[15px] leading-[1.6] text-[var(--pm-mute)]">{t.racas}</p>
                <p className="mt-5 flex items-center justify-between text-[15px]">
                  <span>
                    <span className="text-[var(--pm-mute)]">A partir de </span>
                    <b className="font-semibold tabular-nums">{brl(precoMinimoTamanho(t.id))}</b>
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold transition-transform group-hover:translate-x-1">
                    Escolher <ArrowRight className="h-4 w-4" strokeWidth={1.8} />
                  </span>
                </p>
              </button>
            </Fade>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Tabela das três limpezas (o que cada uma faz e o preço inicial no tamanho Pequeno). */
export function Limpezas() {
  const linhas: [string, boolean, boolean, boolean][] = [
    ["Xixi direto para o ralo", true, true, true],
    ["Grade elevada e removível", true, true, true],
    ["Descarga pela torneira", false, true, true],
    ["Descarga automática nos horários que você programar", false, false, true],
  ];
  return (
    <section className="bg-white">
      <div className="pm-wrap pb-24 sm:pb-32">
        <div className="border-t border-[var(--pm-line)] pt-24 sm:pt-32">
          <CabecalhoSecao
            titulo="Três jeitos de limpar."
            texto="Do manual, com um pouco de água, ao automático, com timer na torneira. O escoamento é igual nos três."
          />
        </div>
        <Fade className="mt-14 overflow-x-auto lg:mt-20">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="align-bottom">
                <th className="w-[34%] pb-6" />
                {DESCARGAS.map((d) => (
                  <th key={d.id} className="px-4 pb-6 align-bottom font-normal">
                    <img
                      src={fotoDe(idDe("p", d.id, "branco"))}
                      alt=""
                      width={400}
                      height={400}
                      loading="lazy"
                      className="mb-5 aspect-square w-full max-w-[220px] rounded-[6px] object-cover"
                    />
                    <span className="block text-[17px] font-semibold">{nomeLimpeza(d.id)}</span>
                    <span className="mt-1 block text-[14px] text-[var(--pm-mute)]">{d.nome}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {linhas.map(([nome, ...v]) => (
                <tr key={nome} className="border-t border-[var(--pm-line)]">
                  <td className="py-5 pr-4 text-[15px]">{nome}</td>
                  {v.map((ok, i) => (
                    <td key={i} className="px-4 py-5">
                      {ok ? (
                        <Check className="h-5 w-5" strokeWidth={1.8} aria-label="Sim" />
                      ) : (
                        <Minus className="h-5 w-5 text-[var(--pm-line-2)]" strokeWidth={1.5} aria-label="Não" />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="border-t border-[var(--pm-ink)]">
                <td className="py-5 pr-4 text-[15px] text-[var(--pm-mute)]">A partir de</td>
                {DESCARGAS.map((d) => (
                  <td key={d.id} className="px-4 py-5 text-[17px] font-semibold tabular-nums">
                    {brl(getKit(idDe("p", d.id, "branco")).price)}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </Fade>
      </div>
    </section>
  );
}

/** Nome da limpeza como a página do produto pergunta ("Como prefere fazer a limpeza?"). */
export const nomeLimpeza = (id: (typeof DESCARGAS)[number]["id"]) =>
  ({ sem: "Limpeza manual", torneira: "Limpeza conectada", timer: "Limpeza programada" })[id];

/** Antes e depois, em duas colunas de texto. */
export function AntesDepois() {
  const antes = [
    "Tapete encharcado que vaza para o piso",
    "Cheiro de xixi acumulado pela casa",
    "Patinhas molhadas e pegadas no chão",
    "Pacote novo todo mês e lixo cheio",
  ];
  const depois = [
    "O xixi sai pela mangueira assim que cai",
    "Nada parado, nada para cheirar",
    "Grade elevada: patinhas secas",
    "Compra uma vez e fica anos",
  ];
  return (
    <section className="bg-[var(--pm-stone)]">
      <div className="pm-wrap py-24 sm:py-32">
        <CabecalhoSecao titulo="Antes e depois do banheiro." />
        <div className="mt-14 grid gap-12 md:grid-cols-2 md:gap-10 lg:mt-20">
          {[
            { t: "Com tapete higiênico", l: antes, ok: false },
            { t: `Com o ${PRODUTO_NOME.replace("Banheiro Inteligente ", "")}`, l: depois, ok: true },
          ].map((c, i) => (
            <Fade key={c.t} delay={i * 80}>
              <h3 className={`pm-h3 text-[22px] ${c.ok ? "" : "text-[var(--pm-mute)]"}`}>{c.t}</h3>
              <ul className="mt-6">
                {c.l.map((x) => (
                  <li
                    key={x}
                    className={`flex items-start gap-3 border-t border-[var(--pm-line-2)] py-4 text-[16px] ${
                      c.ok ? "" : "text-[var(--pm-mute)]"
                    }`}
                  >
                    {c.ok ? (
                      <Check className="mt-0.5 h-[18px] w-[18px] shrink-0" strokeWidth={1.8} />
                    ) : (
                      <Minus className="mt-0.5 h-[18px] w-[18px] shrink-0" strokeWidth={1.5} />
                    )}
                    {x}
                  </li>
                ))}
              </ul>
            </Fade>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Duvidas({ limite, id = "duvidas" }: { limite?: number; id?: string }) {
  const itens = limite ? FAQ.slice(0, limite) : FAQ;
  return (
    <section id={id} className="scroll-mt-24 bg-white">
      <div className="pm-wrap grid gap-12 py-24 sm:py-32 lg:grid-cols-12 lg:gap-10">
        <Fade className="lg:col-span-5">
          <h2 className="pm-h2 text-[36px] sm:text-[48px] lg:text-[56px]">Perguntas frequentes.</h2>
          <p className="mt-6 max-w-sm text-[16px] leading-[1.6] text-[var(--pm-mute)]">
            Não achou a sua? Fale com a gente pela página de contato.
          </p>
          {limite && (
            <a href="/faq" className="pm-link mt-6 inline-block text-[15px]">
              Ver todas as perguntas
            </a>
          )}
        </Fade>
        <div className="border-t border-[var(--pm-line)] lg:col-span-7">
          {itens.map((f) => (
            <Acordeao key={f.q} titulo={f.q}>
              {f.a}
            </Acordeao>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Fechamento: foto grande e chamada simples. */
export function Fechamento({ onComprar, rotulo = "Escolher o meu" }: { onComprar: () => void; rotulo?: string }) {
  return (
    <section className="bg-[var(--pm-ink)] text-white">
      <div className="pm-wrap grid gap-12 py-20 sm:py-28 lg:grid-cols-12 lg:items-center lg:gap-16">
        <div className="lg:col-span-6">
          <h2 className="pm-h2 text-[40px] sm:text-[56px] lg:text-[68px]" style={{ color: "#fff" }}>Chega de tapete higiênico.</h2>
          <p className="mt-6 max-w-md text-[17px] leading-[1.6] text-white/65">
            A partir de {brl(PRECO_UNIDADE)}, com frete grátis para todo o Brasil, 7 dias para desistir e 90 dias de
            garantia.
          </p>
          <button
            type="button"
            onClick={onComprar}
            className="mt-10 inline-flex h-[3.25rem] items-center gap-2 rounded-[6px] bg-white px-7 text-[15px] font-semibold text-[var(--pm-ink)] transition-colors hover:bg-[var(--pm-stone-2)]"
          >
            {rotulo} <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>
        <div className="overflow-hidden rounded-[6px] lg:col-span-6">
          <img
            src={FOTOS.destaqueBranco}
            alt={`${PRODUTO_NOME} branco, tamanho Grande, com um golden retriever`}
            width={1600}
            height={1600}
            loading="lazy"
            className="aspect-[5/4] w-full object-cover object-[35%_60%]"
          />
        </div>
      </div>
    </section>
  );
}

/** Aviso de revenda: a Weasy é o fabricante, a loja revende. */
export function AvisoRevenda() {
  return (
    <div className="border-t border-[var(--pm-line)] bg-white">
      <p className="pm-wrap py-6 text-[12.5px] leading-relaxed text-[var(--pm-faint)]">
        Weasy e Weasy Cão são marcas do fabricante. A Lumbease Pro é uma loja independente que revende o produto
        original, com garantia e atendimento próprios.
      </p>
    </div>
  );
}
