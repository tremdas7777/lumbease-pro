/** Imagem de compartilhamento (WhatsApp, Facebook): public/og-image.jpg, 1200×630. `bun scripts/og-image.ts` */
import sharp from "sharp";

const W = 1200;
const H = 630;
const F = "Helvetica Neue, Helvetica, Arial, sans-serif";
const fundo = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <rect width="100%" height="100%" fill="#f4f3f0"/>
  <g transform="translate(64 64)">
    <rect x="2" y="2" width="44" height="44" rx="11" fill="#111"/>
    <path d="M14 11.5a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2V30h13a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H16a2 2 0 0 1-2-2Z" fill="#fff"/>
    <path d="M31 10c-2.9 3.7-5.2 6.3-5.2 9a5.2 5.2 0 0 0 10.4 0c0-2.7-2.3-5.3-5.2-9Z" fill="#3b9bff"/>
  </g>
  <text x="126" y="99" font-family="${F}" font-size="30" font-weight="700" letter-spacing="-1" fill="#111">Lumbease</text>
  <text x="284" y="98" font-family="${F}" font-size="13" font-weight="700" letter-spacing="2.4" fill="#6b6a66">PRO</text>
  <text x="64" y="262" font-family="${F}" font-size="64" font-weight="700" letter-spacing="-2.4" fill="#111">Um banheiro</text>
  <text x="64" y="334" font-family="${F}" font-size="64" font-weight="700" letter-spacing="-2.4" fill="#111">de verdade para</text>
  <text x="64" y="406" font-family="${F}" font-size="64" font-weight="700" letter-spacing="-2.4" fill="#111">o seu cão.</text>
  <text x="64" y="470" font-family="${F}" font-size="25" fill="#3d3d3b">O xixi vai direto para o ralo.</text>
  <text x="64" y="566" font-family="${F}" font-size="21" font-weight="600" fill="#111">Frete grátis · 3 tamanhos · 90 dias de garantia</text>
</svg>`);
const foto = await sharp("public/produto/destaque-preto.webp").resize(520, 630, { fit: "cover" }).toBuffer();
await sharp(fundo)
  .composite([{ input: foto, left: W - 520, top: 0 }])
  .jpeg({ quality: 86 })
  .toFile("public/og-image.jpg");
console.log("ok og-image.jpg");
