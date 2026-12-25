import type { ReactNode } from "react";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { AnnouncementBar } from "@/components/site/AnnouncementBar";

/** Topo fixo (faixa de 36 px + cabeçalho de 56 px, 64 px no computador), conteúdo e rodapé. */
export function Moldura({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-screen bg-white">
      <div className="fixed inset-x-0 top-0 z-50">
        <AnnouncementBar />
        <Header />
      </div>
      <main className="pt-[92px] lg:pt-[100px]">{children}</main>
      <Footer />
    </div>
  );
}
