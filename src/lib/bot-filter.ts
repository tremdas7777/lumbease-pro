/**
 * Visitas que não são clientes: robôs (navegador sem tela, rastreadores, medidores de velocidade)
 * e testes internos (navegador do app Claude, servidor local, utm_source=teste).
 * Usado para não gravar a visita e para tirar da conta do /admin o que já foi gravado.
 */
// "[a-z]bot/" pega Googlebot/2.1, bingbot/2.0… sem pegar celular da marca Cubot.
const BOT_UA =
  /headless|lighthouse|pagespeed|gtmetrix|pingdom|[a-z]bot\/|adsbot|crawler|spider|slurp|facebookexternalhit|meta-externalagent|facebookcatalog|python-|curl\/|wget|axios|node-fetch|go-http|okhttp/i;

export function isBotUserAgent(ua: string | null | undefined): boolean {
  if (!ua) return true; // navegador de verdade sempre manda user-agent
  return BOT_UA.test(ua);
}

type EventoVisita = {
  user_agent?: string | null;
  referrer?: string | null;
  utm_source?: string | null;
};

/** Teste nosso: navegador do app Claude, página aberta no servidor local ou link marcado "teste". */
export function isInternalVisit(e: EventoVisita): boolean {
  if (e.user_agent && /\bClaude\//.test(e.user_agent)) return true;
  if (e.referrer && /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?\//i.test(e.referrer))
    return true;
  if (e.utm_source && e.utm_source.trim().toLowerCase() === "teste") return true;
  return false;
}

/** Visita que não entra na contagem do /admin. */
export function isNotCustomer(e: EventoVisita): boolean {
  return isBotUserAgent(e.user_agent) || isInternalVisit(e);
}
