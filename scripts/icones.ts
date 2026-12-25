import sharp from "sharp";
const svg = await Bun.file("public/favicon.svg").arrayBuffer();
for (const [n, s] of [["favicon.png", 64], ["favicon-144.png", 144], ["apple-touch-icon.png", 180]] as const)
  await sharp(Buffer.from(svg), { density: 400 }).resize(s, s).png().toFile(`public/${n}`);
console.log("ok");
