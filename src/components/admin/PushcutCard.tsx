import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { BellRing } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getPushcutAdmin, savePushcutAdmin, testPushcutAdmin } from "@/lib/pushcut.functions";
import { Pill, SettingCard, SettingHeader } from "./kit";

/** Webhook do Pushcut: uma URL que recebe as vendas pendentes e aprovadas com o valor. */
export function PushcutCard({ password }: { password: string }) {
  const loadFn = useServerFn(getPushcutAdmin);
  const saveFn = useServerFn(savePushcutAdmin);
  const testFn = useServerFn(testPushcutAdmin);
  const [configured, setConfigured] = useState(false);
  const [masked, setMasked] = useState("");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const refresh = () =>
    loadFn({ data: { password } })
      .then((r) => {
        setConfigured(r.configured);
        setMasked(r.masked);
      })
      .catch(() => setMsg("Não foi possível carregar."));

  useEffect(() => {
    if (!password) return;
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [password]);

  const save = async (valor: string) => {
    setBusy(true);
    setMsg(null);
    try {
      await saveFn({ data: { password, url: valor } });
      setUrl("");
      setMsg(valor ? "Salvo. As próximas vendas já chegam no Pushcut." : "Webhook removido.");
      await refresh();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Erro ao salvar.");
    } finally {
      setBusy(false);
    }
  };

  const test = async (kind: "pendente" | "aprovada") => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await testFn({ data: { password, kind } });
      setMsg(
        r.ok ? "Notificação de teste enviada. Confira o celular." : `Falhou: ${r.error ?? "erro"}`,
      );
    } catch {
      setMsg("Falhou ao enviar o teste.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SettingCard>
      <SettingHeader
        icon={<BellRing />}
        title="Notificação de venda (Pushcut)"
        description="Cole a URL do webhook de uma notificação do Pushcut. A loja avisa quando um Pix ou cartão é gerado (venda pendente) e quando o pagamento é aprovado, sempre com o valor."
        status={configured ? <Pill tone="green">Ligado</Pill> : <Pill tone="gray">Desligado</Pill>}
      />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (url.trim()) save(url.trim());
        }}
        className="flex flex-col gap-3"
      >
        <label className="space-y-1.5 text-xs font-medium text-[#344054]">
          <span>URL do webhook {configured && `(atual ${masked})`}</span>
          <Input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://api.pushcut.io/.../notifications/Venda"
            autoComplete="off"
            inputMode="url"
          />
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" size="sm" disabled={busy || !url.trim()}>
            Salvar
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy || !configured}
            onClick={() => test("aprovada")}
          >
            Testar aprovada
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy || !configured}
            onClick={() => test("pendente")}
          >
            Testar pendente
          </Button>
          {configured && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() => save("")}
            >
              Remover
            </Button>
          )}
          {msg && <span className="text-xs text-[#344054]">{msg}</span>}
        </div>
      </form>
    </SettingCard>
  );
}
