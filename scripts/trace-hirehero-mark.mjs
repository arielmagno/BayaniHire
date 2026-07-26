#!/usr/bin/env node
/**
 * Trace approved HireHero mark PNG → SVG (no invented geometry).
 */
import fs from "fs";
import path from "path";
import { createRequire } from "module";
import { fileURLToPath } from "url";

const require = createRequire(import.meta.url);
const { PNG } = require("/tmp/hh-trace/node_modules/pngjs");
const ImageTracer = require("/tmp/hh-trace/node_modules/imagetracerjs");

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const srcPng = path.join(ROOT, "public/brand/hirehero-mark-1024.png");
const outSvg = path.join(ROOT, "public/brand/hirehero-mark.svg");
const outBrand = path.join(ROOT, "brand/logo/hirehero-mark.svg");

const data = fs.readFileSync(srcPng);
const png = PNG.sync.read(data);

const imagedata = {
  width: png.width,
  height: png.height,
  data: png.data,
};

const options = {
  numberofcolors: 10,
  colorquantcycles: 3,
  scale: 1,
  ltres: 0.8,
  qtres: 0.8,
  pathomit: 8,
  blurradius: 0,
  blurdelta: 20,
  linefilter: false,
  rightangleenhance: false,
  strokewidth: 0,
  viewbox: true,
};

let svg = ImageTracer.imagedataToSVG(imagedata, options);
svg = svg.replace(
  /<svg[^>]*>/,
  '<svg xmlns="http://www.w3.org/2000/svg" width="4096" height="4096" viewBox="0 0 1024 1024" role="img" aria-label="HireHero"><title>HireHero</title>',
);

fs.writeFileSync(outSvg, svg);
fs.writeFileSync(outBrand, svg);
console.log("wrote", outSvg, "bytes", fs.statSync(outSvg).size);
