// Run with node --experimental-strip-types scripts/skin-previews.mjs after changing skins.
import sharp from "sharp";
import { skins } from "../src/lib/pocketpod.ts";

const width = 162;
const height = 360;
const frames = await Promise.all(skins.map(async ([id], i) => ({
  input: await sharp(`public/pod/${id}.webp`).resize(width, height).png().toBuffer(),
  left: i * width,
  top: 0,
})));
await sharp({ create: { width: width * frames.length, height, channels: 3, background: "black" } })
  .composite(frames)
  .webp({ quality: 72 })
  .toFile("public/pod/skin-previews.webp");
