import { brand } from "@/lib/brand";

/**
 * Símbolo: "L" branco no quadrado preto com uma gota azul (o xixi indo embora).
 * tone="dark" (padrão) para fundo claro; "light" inverte para fundo escuro.
 * O mesmo desenho está em public/favicon.svg, scripts/icones.ts e scripts/og-image.ts.
 */
export function LogoMark({ className = "h-9 w-9", tone = "dark" }: { className?: string; tone?: "light" | "dark" }) {
  const fundo = tone === "light" ? "#fff" : "#111";
  const letra = tone === "light" ? "#111" : "#fff";
  const gota = tone === "light" ? "#1d6fb8" : "#3b9bff";
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <rect x="2" y="2" width="44" height="44" rx="11" fill={fundo} />
      <path
        d="M14 11.5a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2V30h13a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H16a2 2 0 0 1-2-2Z"
        fill={letra}
      />
      <path d="M31 10c-2.9 3.7-5.2 6.3-5.2 9a5.2 5.2 0 0 0 10.4 0c0-2.7-2.3-5.3-5.2-9Z" fill={gota} />
    </svg>
  );
}

/**
 * Logo completa: símbolo + "Lumbease PRO" (o nome da loja é o do domínio, lumbeasepro.com).
 * tone="dark" para fundo claro (loja, checkout, admin); "light" para fundo escuro.
 */
export function Logo({
  tone = "dark",
  size = "md",
}: {
  tone?: "light" | "dark";
  size?: "sm" | "md" | "lg";
}) {
  const s = {
    sm: { m: "h-7 w-7", t: "text-[19px]", p: "text-[9.5px]", g: "gap-2" },
    md: { m: "h-8 w-8", t: "text-[22px]", p: "text-[10.5px]", g: "gap-2.5" },
    lg: { m: "h-10 w-10", t: "text-[28px]", p: "text-[12px]", g: "gap-3" },
  }[size];
  const claro = tone === "light";
  return (
    <span className={`inline-flex select-none items-center ${s.g}`} aria-label={brand.name}>
      <LogoMark className={s.m} tone={tone} />
      <span className="inline-flex items-baseline gap-[0.35em] leading-none">
        <span
          className={`${s.t} font-semibold tracking-[-0.035em] ${claro ? "text-white" : "text-[#111]"}`}
          style={{ fontFamily: "var(--font-display)" }}
        >
          Lumbease
        </span>
        <span className={`${s.p} font-semibold tracking-[0.16em] ${claro ? "text-white/60" : "text-[#6b6a66]"}`}>
          PRO
        </span>
      </span>
    </span>
  );
}
