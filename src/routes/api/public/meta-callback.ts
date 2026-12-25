import { createFileRoute } from "@tanstack/react-router";

// Volta do login do Facebook ("Conectar Facebook" no card Lucro do /admin). O estado anti-CSRF foi
// criado por uma chamada autenticada do admin; aqui só trocamos o código pelo token e voltamos.
export const Route = createFileRoute("/api/public/meta-callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const volta = (q: Record<string, string>) =>
          new Response(null, {
            status: 302,
            headers: { Location: `/admin?${new URLSearchParams(q)}`, "Cache-Control": "no-store" },
          });
        const code = url.searchParams.get("code") ?? "";
        const state = url.searchParams.get("state") ?? "";
        if (url.searchParams.get("error")) {
          return volta({ meta: "erro", motivo: "Você cancelou ou não autorizou o acesso." });
        }
        if (!code || !state || code.length > 2000 || state.length > 200) {
          return volta({ meta: "erro", motivo: "Resposta inválida do Facebook." });
        }
        try {
          const { concluirConexao } = await import("@/lib/meta-oauth.server");
          const { usuario } = await concluirConexao(code, state);
          return volta({ meta: "conectado", usuario });
        } catch (e) {
          const motivo = e instanceof Error ? e.message.slice(0, 200) : "Falhou ao conectar.";
          console.error("meta-callback", motivo);
          return volta({ meta: "erro", motivo });
        }
      },
    },
  },
});
