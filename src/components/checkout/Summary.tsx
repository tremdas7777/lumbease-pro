import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { Bundle } from "@/lib/bundles";
import { bumpsTotal, getBumps, type BumpId } from "@/lib/order-bump";
import type { CartLine } from "@/lib/cart";
import { brl } from "./parts";
import { FreeShippingProgress } from "./FreeShippingProgress";

/** `variant`: opções escolhidas, já formatadas (ex.: "Cor: Preto"). */
type Props = {
  bundle: Bundle;
  frete: number;
  discount: number;
  bumps?: BumpId[];
  /** Demais produtos do carrinho. */
  itens?: CartLine[];
  variant?: string;
  /** Cupom de frete grátis aplicado no checkout. */
  freeShippingCoupon?: boolean;
};

const productsOf = ({ bundle, bumps = [], itens = [] }: Props) =>
  bundle.price + bumpsTotal(bumps) + itens.reduce((s, l) => s + l.price, 0);
const totalOf = (p: Props) => productsOf(p) - p.discount + p.frete;

/** Foto da cor escolhida (ex.: Titânio), quando o produto tem foto por opção. */
const fotoDe = ({ bundle, variant }: Props) =>
  Object.entries(bundle.optionImages ?? {}).find(([v]) => variant?.includes(v))?.[1] ?? bundle.img;

function Body(p: Props) {
  const { bundle, frete, discount, bumps = [], variant } = p;
  const foto = fotoDe(p);
  const total = totalOf(p);
  return (
    <>
      <FreeShippingProgress
        subtotal={productsOf(p)}
        coupon={p.freeShippingCoupon}
        className="mb-5"
      />
      <div className="space-y-2 text-[13px]">
        <div className="flex justify-between">
          <span>Produtos</span>
          <span>{brl(productsOf(p))}</span>
        </div>
        <div className="flex justify-between">
          <span>Frete</span>
          <span className="text-[var(--ck-ok)]">{frete ? brl(frete) : "Grátis"}</span>
        </div>
        {discount > 0 && (
          <div className="flex justify-between">
            <span>Desconto Pix</span>
            <span className="text-[var(--ck-ok)]">-{brl(discount)}</span>
          </div>
        )}
        <div className="flex justify-between pt-1 text-base font-semibold">
          <span>Total</span>
          <span>{brl(total)}</span>
        </div>
      </div>
      <div className="mt-6 flex gap-3 border-t border-border pt-6">
        <img
          src={foto}
          alt=""
          width={56}
          height={56}
          className="h-14 w-14 rounded-md border border-border bg-white object-contain"
        />
        <div className="flex-1 text-[13px]">
          <p>{bundle.checkoutProductName}</p>
          <p className="mt-1 text-muted-foreground">
            {variant ? `${variant} · ` : ""}
            {bundle.unidades ?? 1} {bundle.unidades === 1 ? "unidade" : "unidades"}
          </p>
        </div>
        <span className="text-[13px]">{brl(bundle.price)}</span>
      </div>
      {(p.itens ?? []).map((l) => (
        <div key={l.key} className="mt-4 flex gap-3">
          <img
            src={l.bundle.img}
            alt=""
            width={56}
            height={56}
            className="h-14 w-14 rounded-md border border-border object-cover"
          />
          <div className="flex-1 text-[13px]">
            <p>{l.title}</p>
            <p className="mt-1 text-muted-foreground">
              {l.detail ? `${l.detail} · ` : ""}
              {l.qtd} {l.qtd === 1 ? "unidade" : "unidades"}
            </p>
          </div>
          <span className="text-[13px]">{brl(l.price)}</span>
        </div>
      ))}
      {getBumps(bumps).map((b) => (
        <div key={b.id} className="mt-4 flex gap-3">
          <img
            src={b.img}
            alt=""
            width={56}
            height={56}
            className="h-14 w-14 rounded-md border border-border object-cover"
          />
          <div className="flex-1 text-[13px]">
            <p>{b.fullName}</p>
            <p className="mt-1 text-muted-foreground">1 unidade · oferta do checkout</p>
          </div>
          <span className="text-[13px]">{brl(b.price)}</span>
        </div>
      ))}
    </>
  );
}

export function SummaryDesktop(p: Props) {
  return (
    <aside className="hidden h-fit rounded-lg border border-border p-6 lg:block">
      <h2 className="mb-6 text-[15px]">Resumo do pedido</h2>
      <Body {...p} />
    </aside>
  );
}

export function SummaryMobile(p: Props) {
  const [open, setOpen] = useState(false);
  const total = totalOf(p);
  const extras = getBumps(p.bumps ?? []).length + (p.itens ?? []).reduce((s, l) => s + l.qtd, 0);
  // Preço "de" riscado só soma o produto principal; os extras entram pelo preço normal.
  const riscado = p.bundle.compareAtPrice
    ? p.bundle.compareAtPrice + (productsOf(p) - p.bundle.price) - p.discount + p.frete
    : 0;
  return (
    <div className="border-y border-border bg-muted/60 lg:hidden">
      {/* Foto, cor, preço e frete sempre à vista no celular: o cliente vê o que está comprando
          antes de digitar os dados. Tocar abre o resumo completo. */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label="Ver resumo do pedido"
        className="flex w-full items-center gap-3 px-4 py-3 text-left"
      >
        <img
          src={fotoDe(p)}
          alt=""
          width={52}
          height={52}
          className="h-[52px] w-[52px] shrink-0 rounded-md border border-border bg-white object-contain"
        />
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 block text-[13px] font-medium leading-snug">
            {p.bundle.checkoutProductName}
          </span>
          <span className="mt-0.5 block text-[12px] text-muted-foreground">
            {p.variant
              ? `${p.variant}`
              : `${p.bundle.unidades ?? 1} ${p.bundle.unidades === 1 || !p.bundle.unidades ? "unidade" : "unidades"}`}
            {extras > 0 ? ` · +${extras} ${extras === 1 ? "item" : "itens"}` : ""}
          </span>
          {!p.frete && (
            <span className="mt-0.5 block text-[12px] font-semibold text-[var(--ck-ok)]">
              Frete grátis
            </span>
          )}
        </span>
        <span className="shrink-0 text-right">
          {riscado > total && (
            <span className="block text-[12px] text-muted-foreground line-through">
              {brl(riscado)}
            </span>
          )}
          <span className="flex items-center justify-end gap-1 text-lg font-semibold leading-tight">
            {brl(total)}
            <ChevronDown
              className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
            />
          </span>
        </span>
      </button>
      {open && (
        <div className="ck-surface px-5 py-5">
          <Body {...p} />
        </div>
      )}
    </div>
  );
}
