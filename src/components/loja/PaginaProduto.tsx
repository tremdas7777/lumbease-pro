import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight } from "lucide-react";
import { brl } from "@/lib/bundles";
import { brand } from "@/lib/brand";
import { getCardConfig } from "@/lib/pix.functions";
import { PIX_DISCOUNT, pixPrice } from "@/lib/payment-pricing";
import {
  CORES,
  DESCARGAS,
  PRODUTO_NOME,
  TAMANHOS,
  galeriaDe,
  getKit,
  idDe,
  naCaixa,
  partesDe,
  type CorId,
  type DescargaId,
  type FotoGaleria,
  type KitId,
  type TamanhoId,
} from "@/lib/banheiro";
import {
  Acordeao,
  AntesDepois,
  AvisoRevenda,
  ComoFunciona,
  Detalhes,
  Duvidas,
  Fechamento,
  Limpezas,
  Tamanhos,
  nomeLimpeza,
  useComprar,
  usePrevisao,
} from "@/components/loja/ui";

/* ----------------------------------------------------------------- galeria */

/** Foto grande arrastável (no celular) com miniaturas embaixo e setas no computador. */
function Galeria({ fotos }: { fotos: readonly FotoGaleria[] }) {
  const trilho = useRef<HTMLDivElement>(null);
  const [atual, setAtual] = useState(0);

  const ir = (i: number) => {
    const el = trilho.current;
    if (!el) return;
    const alvo = (i + fotos.length) % fotos.length;
    el.scrollTo({ left: alvo * el.clientWidth, behavior: "smooth" });
  };

  // Trocou a combinação (fotos novas): volta para a 1ª foto.
  useEffect(() => {
    trilho.current?.scrollTo({ left: 0 });
    setAtual(0);
  }, [fotos[0]?.src]);

  useEffect(() => {
    const el = trilho.current;
    if (!el) return;
    const onScroll = () => setAtual(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div>
      <div className="group relative overflow-hidden rounded-[6px] bg-[var(--pm-stone)]">
        <div ref={trilho} className="pm-scroll flex snap-x snap-mandatory overflow-x-auto">
          {fotos.map((f, i) => (
            <img
              key={f.src}
              src={f.src}
              alt={f.alt}
              width={1100}
              height={1100}
              loading={i === 0 ? "eager" : "lazy"}
              fetchPriority={i === 0 ? "high" : "auto"}
              className="aspect-square w-full shrink-0 snap-center object-cover"
              style={f.pos ? { objectPosition: f.pos } : undefined}
            />
          ))}
        </div>
        <span className="absolute bottom-4 left-4 rounded-[4px] bg-white/90 px-2 py-1 text-[12px] font-medium tabular-nums text-[var(--pm-ink-2)]">
          {atual + 1} / {fotos.length}
        </span>
        <button
          type="button"
          onClick={() => ir(atual - 1)}
          aria-label="Foto anterior"
          className="absolute left-4 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-[6px] bg-white text-[var(--pm-ink)] opacity-0 transition group-hover:opacity-100 lg:flex"
        >
          <ChevronLeft className="h-5 w-5" strokeWidth={1.6} />
        </button>
        <button
          type="button"
          onClick={() => ir(atual + 1)}
          aria-label="Próxima foto"
          className="absolute right-4 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-[6px] bg-white text-[var(--pm-ink)] opacity-0 transition group-hover:opacity-100 lg:flex"
        >
          <ChevronRight className="h-5 w-5" strokeWidth={1.6} />
        </button>
      </div>
      <div className="pm-scroll mt-3 flex gap-2 overflow-x-auto p-1">
        {fotos.map((f, i) => (
          <button
            key={f.src}
            type="button"
            onClick={() => ir(i)}
            aria-label={`Ver foto ${i + 1}`}
            className={`relative h-[68px] w-[68px] shrink-0 overflow-hidden rounded-[4px] bg-[var(--pm-stone)] transition sm:h-[84px] sm:w-[84px] ${
              i === atual ? "opacity-100 ring-1 ring-[var(--pm-ink)] ring-offset-2" : "opacity-60 hover:opacity-100"
            }`}
          >
            <img src={f.src} alt="" loading="lazy" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------- monte o seu */

const ETAPAS = ["Tamanho", "Limpeza", "Cor"] as const;

/** Preço da combinação, com o valor no Pix quando o desconto estiver ligado (cartão no ar). */
function Preco({ preco, pixOn }: { preco: number; pixOn: boolean }) {
  return (
    <div className="rounded-[8px] bg-[var(--pm-stone)] px-5 py-5 sm:px-6">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1" aria-live="polite">
        <span key={preco} className="pm-h2 animate-[pmPreco_0.35s_ease-out] text-[40px] tabular-nums sm:text-[44px]">
          {brl(pixOn ? pixPrice(preco) : preco)}
        </span>
        {pixOn && <span className="text-[14px] font-semibold">no Pix</span>}
      </div>
      <p className="mt-1.5 text-[14px] text-[var(--pm-mute)]">
        {pixOn
          ? `ou ${brl(preco)} no cartão · ${Math.round(PIX_DISCOUNT * 100)}% de desconto no Pix`
          : "Pix ou cartão de crédito · frete grátis"}
      </p>
    </div>
  );
}

/** Uma opção em linha, com título, linha de apoio, preço e (opcionalmente) foto. */
function Opcao({
  on,
  onClick,
  titulo,
  sub,
  texto,
  preco,
  foto,
}: {
  on: boolean;
  onClick: () => void;
  titulo: string;
  sub?: string;
  texto?: string;
  preco?: string;
  foto?: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      data-on={on}
      onClick={onClick}
      className="pm-opt flex w-full items-center gap-4 p-3.5 text-left sm:p-4"
    >
      {foto && <img src={foto} alt="" loading="lazy" className="h-[68px] w-[68px] shrink-0 rounded-[4px] object-cover" />}
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span className="text-[16px] font-semibold">{titulo}</span>
          {preco && <span className="shrink-0 text-[15px] font-medium tabular-nums">{preco}</span>}
        </span>
        {sub && <span className="mt-0.5 block text-[14px] text-[var(--pm-mute)]">{sub}</span>}
        {texto && on && <span className="mt-2 block text-[13.5px] leading-[1.55] text-[var(--pm-ink-2)]">{texto}</span>}
      </span>
      <span
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
          on ? "border-[var(--pm-ink)] bg-[var(--pm-ink)] text-white" : "border-[var(--pm-line-2)]"
        }`}
        aria-hidden
      >
        {on && <Check className="h-3 w-3" strokeWidth={3} />}
      </span>
    </button>
  );
}

/** Caixa de compra: título, preço que muda e as três etapas (Tamanho → Limpeza → Cor), como na Lumbease. */
function MonteOSeu({ id, onId, onComprar }: { id: KitId; onId: (k: KitId) => void; onComprar: () => void }) {
  const k = getKit(id);
  const { t, d, c } = partesDe(id);
  const [etapa, setEtapa] = useState(0);
  const previsao = usePrevisao();
  const cardFn = useServerFn(getCardConfig);
  const { data: card } = useQuery({
    queryKey: ["card-config"],
    queryFn: () => cardFn({ data: {} }),
    staleTime: 5 * 60_000,
  });
  const pixOn = Boolean(card?.pixDiscount) && PIX_DISCOUNT > 0;
  const exibir = (kid: KitId) => {
    const p = getKit(kid).price;
    return brl(pixOn ? pixPrice(p) : p);
  };
  const tam = TAMANHOS.find((x) => x.id === t)!;
  const cor = CORES.find((x) => x.id === c)!;
  const ultima = etapa === ETAPAS.length - 1;
  const resumo = [tam.nome, nomeLimpeza(d).replace("Limpeza ", ""), cor.nome.split(" ")[0]];

  return (
    <div>
      <p className="pm-label">Fabricado pela Lumbease · vendido pela {brand.name}</p>
      <h1 className="pm-h2 mt-3 text-[32px] sm:text-[40px]">{PRODUTO_NOME}</h1>
      <p className="mt-3 text-[16px] leading-[1.6] text-[var(--pm-ink-2)]">
        O xixi vai direto para o ralo e o cocô fica em cima da grade. Chega de tapete higiênico.
      </p>

      <div className="mt-7">
        <Preco preco={k.price} pixOn={pixOn} />
      </div>

      {/* Abas das etapas (dá para ir direto a qualquer uma). */}
      <div className="mt-7 grid grid-cols-3 border-b border-[var(--pm-line)]" role="tablist">
        {ETAPAS.map((e, i) => (
          <button
            key={e}
            type="button"
            role="tab"
            aria-selected={i === etapa}
            onClick={() => setEtapa(i)}
            className={`-mb-px border-b-2 pb-3 text-left text-[14px] font-medium transition-colors ${
              i === etapa
                ? "border-[var(--pm-ink)] text-[var(--pm-ink)]"
                : "border-transparent text-[var(--pm-faint)] hover:text-[var(--pm-ink-2)]"
            }`}
          >
            <span className="tabular-nums">{i + 1}.</span> {e}
            <span className="mt-0.5 block truncate text-[12.5px] font-normal text-[var(--pm-mute)]">{resumo[i]}</span>
          </button>
        ))}
      </div>

      <div className="mt-6" role="radiogroup" aria-label={ETAPAS[etapa]}>
        {etapa === 0 && (
          <>
            <h2 className="pm-h3 text-[22px]">Qual o tamanho do seu cão?</h2>
            <p className="mt-1 text-[14px] text-[var(--pm-mute)]">Use o porte como ponto de partida.</p>
            <div className="mt-5 space-y-2.5">
              {TAMANHOS.map((x) => {
                const kid = idDe(x.id as TamanhoId, d, c);
                return (
                  <Opcao
                    key={x.id}
                    on={x.id === t}
                    onClick={() => onId(kid)}
                    titulo={x.nome}
                    sub={`${x.medidas} · ${x.porte}`}
                    texto={x.racas}
                    preco={exibir(kid)}
                  />
                );
              })}
            </div>
          </>
        )}
        {etapa === 1 && (
          <>
            <h2 className="pm-h3 text-[22px]">Como prefere fazer a limpeza?</h2>
            <p className="mt-1 text-[14px] text-[var(--pm-mute)]">O xixi vai para o ralo nos três.</p>
            <div className="mt-5 space-y-2.5">
              {DESCARGAS.map((x) => {
                const kid = idDe(t, x.id as DescargaId, c);
                return (
                  <Opcao
                    key={x.id}
                    on={x.id === d}
                    onClick={() => onId(kid)}
                    titulo={nomeLimpeza(x.id)}
                    sub={x.nome}
                    texto={x.texto}
                    preco={exibir(kid)}
                    foto={`/produto/${kid}.webp`}
                  />
                );
              })}
            </div>
          </>
        )}
        {etapa === 2 && (
          <>
            <h2 className="pm-h3 text-[22px]">Qual cor combina com a sua casa?</h2>
            <p className="mt-1 text-[14px] text-[var(--pm-mute)]">As duas têm o mesmo material e o mesmo acabamento.</p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              {CORES.map((x) => {
                const kid = idDe(t, d, x.id as CorId);
                const on = x.id === c;
                return (
                  <button
                    key={x.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    data-on={on}
                    onClick={() => onId(kid)}
                    className="pm-opt overflow-hidden text-left"
                  >
                    <img src={`/produto/${kid}.webp`} alt="" loading="lazy" className="aspect-square w-full object-cover" />
                    <span className="flex items-center justify-between gap-2 p-3.5">
                      <span className="flex items-center gap-2.5">
                        <span
                          className="h-4 w-4 shrink-0 rounded-full border border-black/10"
                          style={{ background: `linear-gradient(135deg, ${x.amostra[0]} 50%, ${x.amostra[1]} 50%)` }}
                          aria-hidden
                        />
                        <span className="text-[14.5px] font-semibold">{x.nome}</span>
                      </span>
                      <span className="text-[13.5px] tabular-nums text-[var(--pm-mute)]">{exibir(kid)}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      <div className="mt-6 flex gap-2.5">
        {etapa > 0 && (
          <button type="button" onClick={() => setEtapa(etapa - 1)} className="pm-btn-line !px-4" aria-label="Voltar">
            <ArrowLeft className="h-4 w-4" strokeWidth={1.8} />
          </button>
        )}
        {ultima ? (
          <button type="button" onClick={onComprar} className="pm-btn flex-1">
            Comprar · {exibir(id)}
          </button>
        ) : (
          <button type="button" onClick={() => setEtapa(etapa + 1)} className="pm-btn flex-1">
            Continuar <ArrowRight className="h-4 w-4" strokeWidth={1.8} />
          </button>
        )}
      </div>
      {!ultima && (
        <button
          type="button"
          onClick={onComprar}
          className="mt-3 w-full text-center text-[13.5px] font-medium text-[var(--pm-mute)] underline-offset-4 hover:text-[var(--pm-ink)] hover:underline"
        >
          Comprar assim: {tam.nome.toLowerCase()}, {nomeLimpeza(d).toLowerCase()}, {cor.nome.toLowerCase()}
        </button>
      )}

      <dl className="mt-8 divide-y divide-[var(--pm-line)] border-y border-[var(--pm-line)] text-[14px]">
        <div className="flex justify-between gap-4 py-3.5">
          <dt className="text-[var(--pm-mute)]">Entrega</dt>
          <dd className="text-right font-medium">
            Frete grátis{previsao ? `, chega entre ${previsao}` : " para todo o Brasil"}
          </dd>
        </div>
        <div className="flex justify-between gap-4 py-3.5">
          <dt className="text-[var(--pm-mute)]">Envio</dt>
          <dd className="text-right font-medium">Em até 1 dia útil, com rastreio</dd>
        </div>
        <div className="flex justify-between gap-4 py-3.5">
          <dt className="text-[var(--pm-mute)]">Garantia</dt>
          <dd className="text-right font-medium">90 dias · 7 dias para desistir</dd>
        </div>
      </dl>

      <div className="mt-2">
        <Acordeao titulo="Descrição">
          {(k.description ?? []).map((p) => (
            <p key={p} className="mb-3 last:mb-0">
              {p}
            </p>
          ))}
        </Acordeao>
        <Acordeao titulo="O que vem na caixa">
          <ul className="space-y-1.5">
            {naCaixa(d).map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        </Acordeao>
        <Acordeao titulo="Ficha técnica" id="ficha">
          <dl className="divide-y divide-[var(--pm-line)]">
            {(k.specs ?? []).map(([a, b]) => (
              <div key={a} className="grid grid-cols-[110px_1fr] gap-3 py-2.5 text-[14px]">
                <dt className="text-[var(--pm-mute)]">{a}</dt>
                <dd>{b}</dd>
              </div>
            ))}
          </dl>
        </Acordeao>
        <Acordeao titulo="Precisa de ralo?">
          <p>
            Sim. O banheiro não tem reservatório: ele fica perto de um ralo com esgoto (área de serviço, varanda,
            banheiro ou quintal) e a mangueira de 1,5 m leva o xixi até lá. A mangueira pode ser cortada no tamanho
            certo.
          </p>
        </Acordeao>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- página */

export function PaginaProduto({ kitInicial }: { kitInicial?: string }) {
  const [id, setId] = useState<KitId>(getKit(kitInicial).id as KitId);
  const comprar = useComprar("produto");
  const irTopo = () => document.getElementById("comprar")?.scrollIntoView({ behavior: "smooth", block: "start" });
  const escolherTamanho = (t: TamanhoId) => {
    const { d, c } = partesDe(id);
    setId(idDe(t, d, c));
    irTopo();
  };

  return (
    <div className="pm">
      <section id="comprar" className="scroll-mt-24 bg-white">
        <div className="pm-wrap pb-20 pt-5 sm:pt-8">
          <nav className="mb-6 text-[13px] text-[var(--pm-faint)]" aria-label="Você está em">
            <a href="/" className="hover:text-[var(--pm-ink)]">
              Início
            </a>
            <span className="mx-2">/</span>
            <span className="text-[var(--pm-ink-2)]">{PRODUTO_NOME}</span>
          </nav>
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14 xl:gap-20">
            <div className="min-w-0 lg:sticky lg:top-28 lg:col-span-7 lg:self-start">
              <Galeria fotos={galeriaDe(id)} />
            </div>
            <div className="min-w-0 lg:col-span-5">
              <MonteOSeu id={id} onId={setId} onComprar={() => comprar(id)} />
            </div>
          </div>
        </div>
      </section>
      <ComoFunciona />
      <Detalhes />
      <Tamanhos onEscolher={escolherTamanho} />
      <Limpezas />
      <AntesDepois />
      <Duvidas />
      <Fechamento onComprar={irTopo} />
      <AvisoRevenda />
    </div>
  );
}
