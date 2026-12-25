/**
 * Gera public/produto/*.webp a partir de fotos-originais-lumbease/ (fotos do fabricante, Lumbease).
 * Uma foto por combinação tamanho-descarga-cor, no mesmo id do catálogo (src/lib/banheiro.ts).
 * `bun scripts/fotos.ts`
 */
import sharp from "sharp";
import { readdirSync } from "node:fs";

const O = "fotos-originais-lumbease";
const D = "public/produto";
const arquivos = readdirSync(O);
const achar = (n: string) => {
  const f = arquivos.find((a) => a.startsWith(`${n}-`));
  if (!f) throw new Error(`foto ${n} não encontrada`);
  return `${O}/${f}`;
};

// número da foto na página da Lumbease → id da combinação
const jobs: [string, string][] = [
  ["01", "p-sem-branco"], ["02", "p-sem-preto"], ["05", "m-sem-branco"],
  ["04", "m-sem-preto"], ["06", "g-sem-branco"], ["03", "g-sem-preto"],
  ["07", "p-torneira-branco"], ["08", "p-torneira-preto"], ["09", "m-torneira-branco"],
  ["10", "m-torneira-preto"], ["11", "g-torneira-branco"], ["12", "g-torneira-preto"],
  ["13", "p-timer-branco"], ["14", "p-timer-preto"], ["15", "m-timer-branco"],
  ["16", "m-timer-preto"], ["17", "g-timer-branco"], ["18", "g-timer-preto"],
];
for (const [n, id] of jobs) {
  await sharp(achar(n)).resize(1100, 1100, { fit: "cover" }).webp({ quality: 82 }).toFile(`${D}/${id}.webp`);
}
// Fotos grandes da home (Grande sem conexão, golden retriever). A capa.jpg da Lumbease NÃO entra: ela
// mostra a parede hidrante, acessório que a loja não vende.
const extra: [string, string][] = [["03", "destaque-preto"], ["06", "destaque-branco"]];
for (const [n, id] of extra) {
  await sharp(achar(n)).resize(1600, 1600).webp({ quality: 84 }).toFile(`${D}/${id}.webp`);
}
console.log("ok", jobs.length + extra.length, "fotos");
