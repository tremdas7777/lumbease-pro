import { createFileRoute, redirect } from "@tanstack/react-router";

/** Sem coleções (produto único): qualquer coleção leva para a home. */
export const Route = createFileRoute("/colecao/$id")({
  beforeLoad: () => {
    throw redirect({ to: "/", replace: true });
  },
});
