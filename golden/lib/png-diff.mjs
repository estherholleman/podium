// Minimal, dependency-free PNG decode + pixel diff.
//
// Chrome/CDP screenshots (what agent-browser produces) are 8-bit, non-interlaced,
// color type 2 (RGB) or 6 (RGBA). We decode those to RGBA and compare per-pixel.
// Two PNGs with identical pixels can differ byte-for-byte (different zlib/filter
// choices), so a byte compare is unreliable — we always decode.
import zlib from "node:zlib";

const SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function decodePng(buf) {
  if (!buf.subarray(0, 8).equals(SIG)) throw new Error("not a PNG");
  let pos = 8;
  let width = 0, height = 0, bitDepth = 0, colorType = 0, interlace = 0;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString("latin1", pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      interlace = data[12];
    } else if (type === "IDAT") {
      idat.push(data);
    } else if (type === "IEND") {
      break;
    }
    pos += 12 + len; // length(4) + type(4) + data + crc(4)
  }

  if (bitDepth !== 8) throw new Error(`unsupported bit depth ${bitDepth} (only 8)`);
  if (interlace !== 0) throw new Error("interlaced PNG not supported");
  const channels = colorType === 2 ? 3 : colorType === 6 ? 4 : colorType === 0 ? 1 : colorType === 4 ? 2 : 0;
  if (!channels) throw new Error(`unsupported color type ${colorType}`);

  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const out = Buffer.alloc(height * stride); // unfiltered, `channels`-per-pixel
  const bpp = channels;

  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const inOff = y * (stride + 1) + 1;
    const outOff = y * stride;
    for (let x = 0; x < stride; x++) {
      const rawByte = raw[inOff + x];
      const a = x >= bpp ? out[outOff + x - bpp] : 0;          // left
      const b = y > 0 ? out[outOff - stride + x] : 0;          // up
      const c = x >= bpp && y > 0 ? out[outOff - stride + x - bpp] : 0; // up-left
      let val;
      switch (filter) {
        case 0: val = rawByte; break;
        case 1: val = rawByte + a; break;
        case 2: val = rawByte + b; break;
        case 3: val = rawByte + ((a + b) >> 1); break;
        case 4: val = rawByte + paeth(a, b, c); break;
        default: throw new Error(`bad filter ${filter}`);
      }
      out[outOff + x] = val & 0xff;
    }
  }

  // Expand to RGBA for a uniform compare.
  const rgba = Buffer.alloc(width * height * 4);
  for (let i = 0, p = 0; i < width * height; i++) {
    if (channels === 3) {
      rgba[p++] = out[i * 3]; rgba[p++] = out[i * 3 + 1]; rgba[p++] = out[i * 3 + 2]; rgba[p++] = 255;
    } else if (channels === 4) {
      rgba[p++] = out[i * 4]; rgba[p++] = out[i * 4 + 1]; rgba[p++] = out[i * 4 + 2]; rgba[p++] = out[i * 4 + 3];
    } else if (channels === 1) {
      const g = out[i]; rgba[p++] = g; rgba[p++] = g; rgba[p++] = g; rgba[p++] = 255;
    } else { // 2 = gray+alpha
      const g = out[i * 2]; rgba[p++] = g; rgba[p++] = g; rgba[p++] = g; rgba[p++] = out[i * 2 + 1];
    }
  }
  return { width, height, rgba };
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

/**
 * Compare two PNG buffers.
 * @param {Buffer} goldBuf
 * @param {Buffer} candBuf
 * @param {{channelThreshold?:number}} opts  per-channel abs diff below which a
 *        pixel counts as "same" (absorbs anti-aliasing jitter). Default 12.
 * @returns {{ok:boolean, reason?:string, width?, height?, diffPixels?, totalPixels?, diffFraction?, maxChannelDelta?}}
 */
export function comparePng(goldBuf, candBuf, opts = {}) {
  const channelThreshold = opts.channelThreshold ?? 12;
  let g, c;
  try { g = decodePng(goldBuf); } catch (e) { return { ok: false, reason: `golden decode: ${e.message}` }; }
  try { c = decodePng(candBuf); } catch (e) { return { ok: false, reason: `candidate decode: ${e.message}` }; }
  if (g.width !== c.width || g.height !== c.height) {
    return { ok: false, reason: `dimension mismatch ${g.width}x${g.height} vs ${c.width}x${c.height}` };
  }
  const total = g.width * g.height;
  let diffPixels = 0;
  let maxDelta = 0;
  for (let i = 0; i < total; i++) {
    const o = i * 4;
    const dr = Math.abs(g.rgba[o] - c.rgba[o]);
    const dg = Math.abs(g.rgba[o + 1] - c.rgba[o + 1]);
    const db = Math.abs(g.rgba[o + 2] - c.rgba[o + 2]);
    const da = Math.abs(g.rgba[o + 3] - c.rgba[o + 3]);
    const m = Math.max(dr, dg, db, da);
    if (m > maxDelta) maxDelta = m;
    if (m > channelThreshold) diffPixels++;
  }
  return {
    ok: true,
    width: g.width,
    height: g.height,
    diffPixels,
    totalPixels: total,
    diffFraction: diffPixels / total,
    maxChannelDelta: maxDelta,
  };
}
