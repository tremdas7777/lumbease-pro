import { brl } from "@/lib/bundles";
import { FOTOS, PRECO_UNIDADE, PRODUTO_NOME, idDe, type TamanhoId } from "@/lib/banheiro";
import {
  AntesDepois,
  AvisoRevenda,
  ComoFunciona,
  Detalhes,
  Duvidas,
  Fechamento,
  Limpezas,
  Tamanhos,
  useIrProduto,
} from "@/components/loja/ui";

/* ------------------------------------------------------------------ abertura */

/** Abertura dividida: texto à esquerda, foto grande sangrando até a borda à direita. */
function Abertura({ onComprar }: { onComprar: () => void }) {
  return (
    <section className="bg-[var(--pm-stone)]">
      <div className="grid lg:min-h-[calc(100svh-100px)] lg:grid-cols-12">
        <div className="order-2 flex items-center lg:order-1 lg:col-span-5">
          <div className="pm-wrap py-14 sm:py-20 lg:max-w-none lg:py-16 lg:pl-14 lg:pr-10 xl:pl-20">
            <p className="fade-up pm-label">Banheiro inteligente para cachorro</p>
            <h1
              className="fade-up pm-display mt-5 text-[44px] sm:text-[60px] lg:text-[64px] xl:text-[76px]"
              style={{ animationDelay: "60ms" }}
            >
              Um banheiro de verdade para o seu cão.
            </h1>
            <p
              className="fade-up mt-7 max-w-[30rem] text-[17px] leading-[1.6] text-[var(--pm-ink-2)] sm:text-[18px]"
              style={{ animationDelay: "120ms" }}
            >
              O {PRODUTO_NOME.replace("Banheiro Inteligente ", "")} leva o xixi direto para o ralo. A grade elevada
              mantém as patinhas secas e o cocô é só recolher. Adeus, tapete higiênico.
            </p>
            <div className="fade-up mt-10 flex flex-wrap gap-3" style={{ animationDelay: "180ms" }}>
              <button type="button" onClick={onComprar} className="pm-btn">
                Comprar
              </button>
              <a href="#como-funciona" className="pm-btn-line">
                Como funciona
              </a>
            </div>
            <p className="fade-up mt-8 text-[14px] text-[var(--pm-mute)]" style={{ animationDelay: "220ms" }}>
              A partir de <b className="font-semibold text-[var(--pm-ink)]">{brl(PRECO_UNIDADE)}</b> · Frete grátis para
              todo o Brasil
            </p>
          </div>
        </div>
        <div className="relative order-1 lg:order-2 lg:col-span-7">
          <img
            src={FOTOS.destaquePreto}
            alt={`Golden retriever sentado no ${PRODUTO_NOME} preto, tamanho Grande`}
            width={1600}
            height={1600}
            fetchPriority="high"
            className="aspect-[4/5] h-full w-full object-cover object-[28%_center] sm:aspect-[5/4] lg:absolute lg:inset-0 lg:aspect-auto"
          />
        </div>
      </div>
    </section>
  );
}

/** Três fatos em linha, logo abaixo da abertura. */
function Fatos() {
  const fatos = [
    ["Direto para o ralo", "Mangueira de 1,5 m inclusa, sem obra."],
    ["Três tamanhos", "Do Pug ao Golden, até 80 kg."],
    ["Frete grátis", "Envio em até 1 dia útil, com rastreio."],
    ["90 dias de garantia", "E 7 dias para desistir da compra."],
  ];
  return (
    <section className="border-b border-[var(--pm-line)] bg-white">
      <div className="pm-wrap grid grid-cols-2 gap-x-6 gap-y-8 py-10 lg:grid-cols-4 lg:py-12">
        {fatos.map(([t, d]) => (
          <div key={t}>
            <p className="text-[15px] font-semibold">{t}</p>
            <p className="mt-1 text-[14px] leading-[1.5] text-[var(--pm-mute)]">{d}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function PaginaHome() {
  const irProduto = useIrProduto();
  const escolherTamanho = (t: TamanhoId) => irProduto(idDe(t, "sem", "branco"));
  return (
    <div className="pm">
      <Abertura onComprar={() => irProduto()} />
      <Fatos />
      <ComoFunciona />
      <Detalhes />
      <Tamanhos onEscolher={escolherTamanho} />
      <Limpezas />
      <AntesDepois />
      <Duvidas limite={5} />
      <Fechamento onComprar={() => irProduto()} />
      <AvisoRevenda />
    </div>
  );
}
