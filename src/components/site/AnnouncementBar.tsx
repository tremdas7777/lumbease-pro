/** Faixa fina no topo (36 px): as garantias da loja, em uma linha (no celular, só a primeira). */
export function AnnouncementBar() {
  return (
    <div className="h-9 bg-[var(--pm-ink)] text-white/85">
      <div className="pm-wrap flex h-full items-center justify-center gap-3 text-[12.5px] font-medium">
        <span>Frete grátis para todo o Brasil</span>
        <span className="hidden text-white/35 sm:inline" aria-hidden>
          ·
        </span>
        <span className="hidden sm:inline">Envio em até 1 dia útil</span>
        <span className="hidden text-white/35 md:inline" aria-hidden>
          ·
        </span>
        <span className="hidden md:inline">90 dias de garantia</span>
      </div>
    </div>
  );
}
