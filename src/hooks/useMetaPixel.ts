import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";
import { getMetaPixelId } from "@/lib/meta.functions";
import { loadMetaPixel, metaTrack, setMetaPurchaseEnabled } from "@/lib/meta-pixel";

/** Carrega o pixel com o ID salvo no /admin e envia PageView a cada troca de página. */
export function useMetaPixel() {
  const path = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    getMetaPixelId()
      .then((r) => {
        if (r.pixelId) loadMetaPixel(r.pixelId);
        setMetaPurchaseEnabled(Boolean(r.pixelId && r.purchase));
      })
      .catch(() => setMetaPurchaseEnabled(false));
  }, []);

  useEffect(() => {
    if (path.startsWith("/admin")) return;
    metaTrack("PageView", undefined, path);
  }, [path]);
}
