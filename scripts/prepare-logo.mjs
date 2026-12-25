import sharp from "sharp";
import { fileURLToPath } from "node:url";

const input = process.argv[2];
if (!input) throw new Error("Provide the source logo path.");

// Work at a generous resolution while separating the white artwork from the dark background.
const { data, info } = await sharp(input).resize({ width: 2400 }).removeAlpha()
  .raw().toBuffer({ resolveWithObject: true });
const { width, height, channels } = info;
const rgba = Buffer.alloc(width * height * 4);
let left = width, top = height, right = 0, bottom = 0;
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const i = (y * width + x) * channels;
    const j = (y * width + x) * 4;
    const luminance = 0.2126*data[i] + 0.7152*data[i+1] + 0.0722*data[i+2];
    const alpha = Math.max(0, Math.min(255, Math.round((luminance-20) * 255/220)));
    rgba[j] = rgba[j+1] = rgba[j+2] = 255;
    rgba[j+3] = alpha;
    if (alpha > 32) {
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
  }
}
if (left > right) throw new Error("No light artwork found.");
const pad = 4;
left = Math.max(0, left-pad); top = Math.max(0, top-pad);
right = Math.min(width-1, right+pad); bottom = Math.min(height-1, bottom+pad);
const bounds = { left, top, width: right-left+1, height: bottom-top+1 };
const raw = () => sharp(rgba, { raw: { width, height, channels: 4 } });
const logo = await raw().extract(bounds).resize({ width: 1200 }).png().toBuffer();
const publicPath = fileURLToPath(new URL("../public/dott-logo.png", import.meta.url));
await sharp(logo).toFile(publicPath);

// The symbol occupies the left third of this supplied lockup.
const symbol = await raw().extract({ ...bounds, width: Math.floor(bounds.width*0.305) })
  .resize(96, 96, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
await sharp({ create: { width: 128, height: 128, channels: 4, background: "#0b0b0c" } })
  .composite([{ input: symbol, left: 16, top: 16 }])
  .png().toFile(fileURLToPath(new URL("../app/icon.png", import.meta.url)));
console.log(await sharp(logo).metadata());
