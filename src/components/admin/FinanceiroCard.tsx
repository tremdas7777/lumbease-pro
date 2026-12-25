import { useEffect, useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Calculator } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FIN_PADRAO, type FinConfig } from "@/lib/financeiro";
import {
  contasMetaAdmin,
  desconectarMetaAdmin,
  getFinanceiroAdmin,
  getGastoManualAdmin,
  getResultadoAdmin,
  iniciarMetaAdmin,
  saveFinanceiroAdmin,
  saveGastoManualAdmin,
  saveMetaAppAdmin,
} from "@/lib/financeiro.functions";

const diaBr = (iso: string) => {
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
};

type Conexao = { appId: string; temSecret: boolean; usuario: string | null; expira: string | null };
type Conta = { id: string; nome: string; ativa: boolean };

const diasAte = (iso: string) => Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);
const dataCurta = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
import { Pill, SettingCard, SettingHeader } from "./kit";

type Campo = { k: keyof FinConfig; label: string; sufixo: "%" | "R$"; dica?: string };

const TAXAS: Campo[] = [
  { k: "pixPct", label: "Taxa do Pix", sufixo: "%", dica: "do gateway, por venda" },
  { k: "pixFixo", label: "Taxa fixa do Pix", sufixo: "R$", dica: "por venda paga" },
  { k: "cartaoPct", label: "Taxa do cartão", sufixo: "%", dica: "da Legacy, por venda" },
  { k: "cartaoFixo", label: "Taxa fixa do cartão", sufixo: "R$", dica: "por venda paga" },
  {
    k: "antecipacaoPct",
    label: "Antecipação do cartão",
    sufixo: "%",
    dica: "sobre o líquido, D+2",
  },
  { k: "impostoPct", label: "Imposto da loja", sufixo: "%", dica: "sobre o faturamento" },
  { k: "impostoAdsPct", label: "Imposto nos anúncios", sufixo: "%", dica: "o Meta cobra ~12,15%" },
];

const CUSTOS: Campo[] = [
  { k: "custoUnidade", label: "Custo do banheiro", sufixo: "R$", dica: "por unidade vendida" },
  { k: "custoExtra", label: "Custo do extra", sufixo: "R$", dica: "por extra do checkout" },
  { k: "custoEnvio", label: "Custo de envio", sufixo: "R$", dica: "por pedido" },
];

const brl = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Conta de anúncios do Meta (gasto) + taxas e custos: base do lucro na visão geral. */
export function FinanceiroCard({ password }: { password: string }) {
  const loadFn = useServerFn(getFinanceiroAdmin);
  const saveFn = useServerFn(saveFinanceiroAdmin);
  const resultadoFn = useServerFn(getResultadoAdmin);
  const [cfg, setCfg] = useState<FinConfig>(FIN_PADRAO);
  const [texto, setTexto] = useState<Record<string, string>>({});
  const [contas, setContas] = useState("");
  const [token, setToken] = useState("");
  const [tokenHint, setTokenHint] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const appFn = useServerFn(saveMetaAppAdmin);
  const iniciarFn = useServerFn(iniciarMetaAdmin);
  const contasFn = useServerFn(contasMetaAdmin);
  const desconectarFn = useServerFn(desconectarMetaAdmin);
  const [conexao, setConexao] = useState<Conexao | null>(null);
  const [appId, setAppId] = useState("");
  const [appSecret, setAppSecret] = useState("");
  const [msgFb, setMsgFb] = useState<string | null>(null);
  const [contasFb, setContasFb] = useState<Conta[] | null>(null);
  const manualLoadFn = useServerFn(getGastoManualAdmin);
  const manualSaveFn = useServerFn(saveGastoManualAdmin);
  const [diaManual, setDiaManual] = useState(() =>
    new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" }),
  );
  const [valorManual, setValorManual] = useState("");
  const [diasManuais, setDiasManuais] = useState<{ dia: string; cents: number }[]>([]);
  const [msgManual, setMsgManual] = useState<string | null>(null);

  useEffect(() => {
    if (!password) return;
    manualLoadFn({ data: { password } })
      .then((r) => {
        setDiasManuais(r.dias);
      })
      .catch(() => undefined);
  }, [password, manualLoadFn]);

  const salvarManual = async (cents?: number, dia?: string) => {
    const alvo = dia ?? diaManual;
    const valor =
      cents ?? Math.round(Number(valorManual.replace(/\./g, "").replace(",", ".")) * 100);
    if (!alvo || !Number.isFinite(valor) || valor < 0) {
      setMsgManual("Digite o valor gasto no dia.");
      return;
    }
    setBusy(true);
    setMsgManual(null);
    try {
      const r = await manualSaveFn({ data: { password, dia: alvo, cents: valor } });
      setDiasManuais(r.dias);
      setValorManual("");
      setMsgManual(
        valor > 0
          ? `Gasto de ${diaBr(alvo)} salvo: ${brl(valor)}. A visão geral já usa esse valor.`
          : `Gasto de ${diaBr(alvo)} apagado.`,
      );
    } catch (err) {
      setMsgManual(err instanceof Error ? err.message : "Erro ao salvar o gasto.");
    } finally {
      setBusy(false);
    }
  };

  // Volta do login do Facebook: /admin?meta=conectado|erro&usuario=…&motivo=…
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const meta = q.get("meta");
    if (!meta) return;
    setMsgFb(
      meta === "conectado"
        ? `Conectado como ${q.get("usuario") ?? "Facebook"}. Escolha abaixo as contas de anúncio e salve.`
        : `Não conectou: ${q.get("motivo") ?? "erro desconhecido"}`,
    );
    for (const k of ["meta", "usuario", "motivo"]) q.delete(k);
    const resto = q.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${resto ? `?${resto}` : ""}`);
  }, []);

  const carregarContasFb = async () => {
    try {
      const r = await contasFn({ data: { password } });
      setContasFb(r.contas);
    } catch (err) {
      setMsgFb(`Não foi possível listar as contas: ${err instanceof Error ? err.message : "erro"}`);
    }
  };

  useEffect(() => {
    if (!password) return;
    loadFn({ data: { password } })
      .then((r) => {
        setConexao(r.conexao);
        setAppId(r.conexao.appId);
        if (r.conexao.usuario) void carregarContasFb();
        setCfg(r.cfg);
        setTexto(
          Object.fromEntries(
            Object.entries(r.cfg).map(([k, v]) => [k, v ? String(v).replace(".", ",") : ""]),
          ),
        );
        setContas(r.contas);
        setTokenHint(r.tokenHint);
      })
      .catch(() => setMsg("Não foi possível carregar."));
  }, [password, loadFn]);

  const mudar = (k: keyof FinConfig, v: string) => {
    const limpo = v.replace(/[^\d,.]/g, "");
    setTexto((t) => ({ ...t, [k]: limpo }));
    const n = Number(limpo.replace(/\./g, "").replace(",", "."));
    setCfg((c) => ({ ...c, [k]: Number.isFinite(n) ? n : 0 }));
  };

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await saveFn({ data: { password, cfg, contas, token: token || undefined } });
      if (token) setTokenHint(`••••${token.slice(-4)}`);
      setToken("");
      setMsg("Salvo. A visão geral já mostra o lucro com esses valores.");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Erro ao salvar.");
    } finally {
      setBusy(false);
    }
  };

  const testar = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await resultadoFn({ data: { password, days: 1 } });
      if (!r.configurado) setMsg("Salve a conta de anúncios e o token primeiro.");
      else if (r.erros.length && !r.contas.length) setMsg(`Falhou: ${r.erros.join(" · ")}`);
      else
        setMsg(
          `Conectado. Gasto de hoje: ${brl(r.gastoCents)} (${r.contas
            .map((c) => c.nome ?? c.id)
            .join(", ")})${r.erros.length ? ` · ${r.erros.join(" · ")}` : ""}`,
        );
    } catch {
      setMsg("Falhou ao consultar o Meta.");
    } finally {
      setBusy(false);
    }
  };

  const salvarApp = async () => {
    setBusy(true);
    setMsgFb(null);
    try {
      await appFn({ data: { password, appId, appSecret: appSecret || undefined } });
      setConexao((c) => ({
        appId,
        temSecret: Boolean(appSecret) || Boolean(c?.temSecret),
        usuario: c?.usuario ?? null,
        expira: c?.expira ?? null,
      }));
      setAppSecret("");
      setMsgFb("App salvo. Agora clique em Conectar Facebook.");
    } catch (err) {
      setMsgFb(err instanceof Error ? err.message : "Erro ao salvar o app.");
    } finally {
      setBusy(false);
    }
  };

  const conectarFb = async () => {
    setBusy(true);
    setMsgFb(null);
    try {
      const r = await iniciarFn({ data: { password, origin: window.location.origin } });
      window.location.href = r.url;
    } catch (err) {
      setMsgFb(err instanceof Error ? err.message : "Não foi possível abrir o Facebook.");
      setBusy(false);
    }
  };

  const desconectarFb = async () => {
    setBusy(true);
    try {
      await desconectarFn({ data: { password } });
      setConexao((c) => (c ? { ...c, usuario: null, expira: null } : c));
      setTokenHint("");
      setContasFb(null);
      setMsgFb("Desconectado. O gasto do Meta para de entrar no lucro até conectar de novo.");
    } finally {
      setBusy(false);
    }
  };

  const contasMarcadas = new Set(
    contas
      .split(/[\s,;]+/)
      .map((s) => s.replace(/^act_/i, "").replace(/\D/g, ""))
      .filter(Boolean),
  );
  const alternarConta = (id: string) => {
    const s = new Set(contasMarcadas);
    if (s.has(id)) s.delete(id);
    else s.add(id);
    setContas([...s].map((c) => `act_${c}`).join(", "));
  };

  const campo = (c: Campo) => (
    <label key={c.k} className="space-y-1.5 text-xs font-medium text-[#344054]">
      <span>{c.label}</span>
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#98a2b3]">
          {c.sufixo === "R$" ? "R$" : ""}
        </span>
        <Input
          value={texto[c.k] ?? ""}
          onChange={(e) => mudar(c.k, e.target.value)}
          inputMode="decimal"
          placeholder="0"
          className={c.sufixo === "R$" ? "pl-9" : "pr-8"}
        />
        {c.sufixo === "%" && (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#98a2b3]">
            %
          </span>
        )}
      </div>
      {c.dica && <span className="block font-normal text-[#98a2b3]">{c.dica}</span>}
    </label>
  );

  const conectado = Boolean(tokenHint && contas.trim());

  return (
    <SettingCard>
      <SettingHeader
        icon={<Calculator />}
        title="Gasto com anúncios, taxas e custos"
        description="Ligue a conta de anúncios do Meta e informe as taxas e os custos: a visão geral passa a mostrar gasto, ROAS, lucro e margem do período, como na UTMify."
        status={
          conectado ? <Pill tone="green">Meta conectado</Pill> : <Pill tone="gray">Sem conta</Pill>
        }
      />
      <div className="mb-5 rounded-lg border border-[#e4e7ec] bg-[#f9fafb] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#101828]">Conta do Facebook</p>
            {conexao?.usuario ? (
              <p className="text-xs text-[#475467]">
                Conectado como <b>{conexao.usuario}</b>
                {conexao.expira &&
                  (diasAte(conexao.expira) > 0
                    ? ` · vale até ${dataCurta(conexao.expira)}${
                        diasAte(conexao.expira) <= 7 ? " (reconecte logo)" : ""
                      }`
                    : " · acesso vencido, conecte de novo")}
              </p>
            ) : (
              <p className="text-xs text-[#475467]">
                Entre com o Facebook que tem acesso à conta de anúncios, como na UTMify.
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              disabled={busy || !conexao?.appId || !conexao?.temSecret}
              onClick={conectarFb}
              className="bg-[#1877F2] text-white hover:bg-[#166fe5]"
            >
              {conexao?.usuario ? "Reconectar Facebook" : "Conectar Facebook"}
            </Button>
            {conexao?.usuario && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={desconectarFb}
              >
                Desconectar
              </Button>
            )}
          </div>
        </div>

        {contasFb && contasFb.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {contasFb.map((c) => {
              const on = contasMarcadas.has(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => alternarConta(c.id)}
                  className={`rounded-full border px-3 py-1 text-xs ${
                    on
                      ? "border-[#1877F2] bg-[#eaf2fe] text-[#1854b8]"
                      : "border-[#d0d5dd] bg-white text-[#344054]"
                  }`}
                >
                  {on ? "✓ " : ""}
                  {c.nome}
                  {!c.ativa && " (inativa)"}
                </button>
              );
            })}
          </div>
        )}
        {msgFb && <p className="mt-3 text-xs text-[#344054]">{msgFb}</p>}

        <details className="mt-3" open={!conexao?.appId || !conexao?.temSecret}>
          <summary className="cursor-pointer text-xs font-medium text-[#475467]">
            App da Meta {conexao?.appId ? `(${conexao.appId})` : "(configurar uma vez)"}
          </summary>
          <div className="mt-2 grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end">
            <label className="space-y-1.5 text-xs font-medium text-[#344054]">
              <span>App ID</span>
              <Input
                value={appId}
                onChange={(e) => setAppId(e.target.value.trim())}
                inputMode="numeric"
              />
            </label>
            <label className="space-y-1.5 text-xs font-medium text-[#344054]">
              <span>Chave secreta do app {conexao?.temSecret && "(salva)"}</span>
              <Input
                type="password"
                value={appSecret}
                onChange={(e) => setAppSecret(e.target.value)}
                placeholder={conexao?.temSecret ? "Deixe vazio para manter" : ""}
                autoComplete="off"
              />
            </label>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy || !appId}
              onClick={salvarApp}
            >
              Salvar app
            </Button>
          </div>
          <p className="mt-2 text-[11px] text-[#98a2b3]">
            No app (developers.facebook.com): produto Login do Facebook, com este endereço em URIs
            de redirecionamento do OAuth válidos:{" "}
            <code>
              {typeof window !== "undefined" ? window.location.origin : ""}/api/public/meta-callback
            </code>
          </p>
        </details>
      </div>

      <div className="mb-5 rounded-lg border border-[#e4e7ec] p-4">
        <p className="text-sm font-semibold text-[#101828]">Gasto do dia digitado à mão</p>
        <p className="mb-3 text-xs text-[#475467]">
          Use enquanto o Facebook não estiver conectado: copie o “Valor gasto” do dia no Gerenciador
          de Anúncios. Quando o Meta responder, o valor dele passa a valer.
        </p>
        <div className="flex flex-wrap items-end gap-3">
          <label className="space-y-1.5 text-xs font-medium text-[#344054]">
            <span>Dia</span>
            <Input
              type="date"
              value={diaManual}
              onChange={(e) => setDiaManual(e.target.value)}
              className="w-40"
            />
          </label>
          <label className="space-y-1.5 text-xs font-medium text-[#344054]">
            <span>Valor gasto</span>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#98a2b3]">
                R$
              </span>
              <Input
                value={valorManual}
                onChange={(e) => setValorManual(e.target.value.replace(/[^\d,.]/g, ""))}
                inputMode="decimal"
                placeholder="0,00"
                className="w-36 pl-9"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void salvarManual();
                  }
                }}
              />
            </div>
          </label>
          <Button
            type="button"
            size="sm"
            disabled={busy || !valorManual}
            onClick={() => void salvarManual()}
          >
            Salvar gasto
          </Button>
        </div>
        {msgManual && <p className="mt-2 text-xs text-[#344054]">{msgManual}</p>}
        {diasManuais.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {diasManuais.map((d) => (
              <span
                key={d.dia}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#d0d5dd] bg-white px-3 py-1 text-xs text-[#344054]"
              >
                {diaBr(d.dia)} · {brl(d.cents)}
                <button
                  type="button"
                  aria-label={`Apagar gasto de ${diaBr(d.dia)}`}
                  className="text-[#98a2b3] hover:text-[#b42318]"
                  disabled={busy}
                  onClick={() => void salvarManual(0, d.dia)}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <form onSubmit={salvar} className="flex flex-col gap-5">
        <div className="grid gap-3 md:grid-cols-2">
          <label className="space-y-1.5 text-xs font-medium text-[#344054]">
            <span>Contas de anúncio</span>
            <Input
              value={contas}
              onChange={(e) => setContas(e.target.value)}
              placeholder="act_1038278202502530"
              autoComplete="off"
            />
            <span className="block font-normal text-[#98a2b3]">
              Marque acima ou digite, separadas por vírgula. O gasto delas é somado.
            </span>
          </label>
          <details className="text-xs text-[#344054]">
            <summary className="cursor-pointer font-medium">
              Colar token à mão {tokenHint && `(atual ${tokenHint})`}
            </summary>
            <Input
              className="mt-1.5"
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder={tokenHint ? "Deixe vazio para manter" : "EAA..."}
              autoComplete="off"
            />
            <span className="mt-1.5 block font-normal text-[#98a2b3]">
              Só se não usar o Conectar Facebook: token com permissão ads_read.
            </span>
          </details>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#667085]">
            Taxas e impostos
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{TAXAS.map(campo)}</div>
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#667085]">
            Custos
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{CUSTOS.map(campo)}</div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" size="sm" disabled={busy}>
            Salvar
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy || !conectado}
            onClick={testar}
          >
            Testar conexão
          </Button>
          {msg && <span className="text-xs text-[#344054]">{msg}</span>}
        </div>
      </form>
    </SettingCard>
  );
}
