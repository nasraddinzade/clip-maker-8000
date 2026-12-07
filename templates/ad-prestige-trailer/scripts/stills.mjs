// Стоп-кадры одной сборкой: node scripts/stills.mjs <папка> <кадр:имя>... [--props JSON]
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
import fs from "node:fs";
const args = process.argv.slice(2);
const pi = args.indexOf("--props"); const props = pi >= 0 ? JSON.parse(args.splice(pi, 2)[1]) : {};
const ci = args.indexOf("--comp"); const compId = ci >= 0 ? args.splice(ci, 2)[1] : "Film";
const [out, ...items] = args;
fs.mkdirSync(out, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const composition = await selectComposition({ serveUrl, id: compId, inputProps: props });
for (const it of items) {
  const [frame, name] = it.split(":");
  await renderStill({ composition, serveUrl, output: path.join(out, `${name}.png`), frame: Number(frame), inputProps: props });
  console.log("still", frame, name);
}
