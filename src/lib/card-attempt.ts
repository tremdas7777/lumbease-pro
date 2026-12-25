/**
 * Registro das tentativas de pagamento com cartão (27/11): até aqui um erro no navegador (SDK da
 * Legacy, 3DS) aparecia só para o cliente e não ficava em lugar nenhum. Agora cada tentativa vira um
 * evento "card_attempt" no funil, com a etapa e o motivo, e o /admin mostra. Nunca guarda dado do
 * cartão: só a etapa, o código de erro e a mensagem, sem sequências longas de números.
 */

export const CARD_FASES = ["enviou", "erro", "aprovado", "pendente"] as const;
export type CardFase = (typeof CARD_FASES)[number];

/** Onde a tentativa parou: antes do SDK, no SDK (token/validação), na cobrança, ou no 3DS do banco. */
export const CARD_ETAPAS = ["checkout", "validar", "cobrar", "3ds"] as const;
export type CardEtapa = (typeof CARD_ETAPAS)[number];

export const CARD_ETAPA_LABEL: Record<CardEtapa, string> = {
  checkout: "antes de enviar",
  validar: "validação do cartão",
  cobrar: "cobrança na Legacy",
  "3ds": "autenticação do banco",
};

/** Erro do pagamento com cartão que sabe em que etapa parou (a mensagem é a que o cliente vê). */
export class CardFail extends Error {
  constructor(
    message: string,
    readonly etapa: CardEtapa,
    readonly codigo: string | null = null,
    readonly motivo: string | null = null,
  ) {
    super(message);
    this.name = "CardFail";
  }
}

/** Código de erro que o SDK da Legacy põe em `error.code` (ex.: INVALID_CARD_NUMBER). */
export function codigoDoErro(e: unknown): string | null {
  const code = (e as { code?: unknown } | null)?.code;
  return typeof code === "string" && /^[A-Z0-9_]{2,60}$/.test(code) ? code : null;
}

/**
 * Mensagem segura para guardar: tira qualquer sequência de 6+ dígitos (número de cartão, CPF, CVV
 * colado) e limita o tamanho.
 */
export function limparMotivo(msg: unknown, max = 240): string | null {
  const s = String(msg ?? "")
    .replace(/\d[\d .-]{4,}\d/g, (m) => (m.replace(/\D/g, "").length >= 6 ? "•••" : m))
    .replace(/\s+/g, " ")
    .trim();
  return s ? s.slice(0, max) : null;
}

export type CardErroResumo = {
  at: string;
  nome: string | null;
  etapa: CardEtapa | null;
  codigo: string | null;
  motivo: string | null;
};

export type CardResumo = {
  /** Cliques em "Comprar Agora" com cartão. */
  tentativas: number;
  aprovados: number;
  pendentes: number;
  erros: number;
  /** Erros mais recentes primeiro (até 20). */
  ultimosErros: CardErroResumo[];
};

/** Por sessão: quantas vezes tentou e o último erro (para a linha do carrinho abandonado). */
export type CardSessao = { tentativas: number; ultimoErro: CardErroResumo | null };

/** Junta os eventos "card_attempt" do período. Função pura. */
export function resumirCartao(
  events: { session_id: string; created_at: string; metadata: unknown }[],
): { resumo: CardResumo; porSessao: Map<string, CardSessao> } {
  const resumo: CardResumo = {
    tentativas: 0,
    aprovados: 0,
    pendentes: 0,
    erros: 0,
    ultimosErros: [],
  };
  const porSessao = new Map<string, CardSessao>();
  const ordenados = [...events].sort((a, b) => (a.created_at < b.created_at ? -1 : 1));
  for (const e of ordenados) {
    const m = (e.metadata ?? {}) as Record<string, unknown>;
    const fase = String(m["fase"] ?? "");
    const s = porSessao.get(e.session_id) ?? { tentativas: 0, ultimoErro: null };
    if (fase === "enviou") {
      resumo.tentativas++;
      s.tentativas++;
    } else if (fase === "aprovado") resumo.aprovados++;
    else if (fase === "pendente") resumo.pendentes++;
    else if (fase === "erro") {
      resumo.erros++;
      const etapa = String(m["etapa"] ?? "");
      const erro: CardErroResumo = {
        at: e.created_at,
        nome: typeof m["name"] === "string" && m["name"] ? m["name"] : null,
        etapa: (CARD_ETAPAS as readonly string[]).includes(etapa) ? (etapa as CardEtapa) : null,
        codigo: typeof m["codigo"] === "string" ? m["codigo"] : null,
        motivo: typeof m["motivo"] === "string" ? m["motivo"] : null,
      };
      s.ultimoErro = erro;
      resumo.ultimosErros.unshift(erro);
    } else continue;
    porSessao.set(e.session_id, s);
  }
  resumo.ultimosErros = resumo.ultimosErros.slice(0, 20);
  return { resumo, porSessao };
}
