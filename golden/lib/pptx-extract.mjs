// Extract a comparable geometry + text signature from a PPTX buffer.
//
// A PPTX is a zip. pptxgenjs writes one XML per slide at ppt/slides/slideN.xml,
// with shape geometry in EMUs (914400 per inch): <a:off x= y=> (position) and
// <a:ext cx= cy=> (size). We pull those plus the shape element counts and the
// visible text runs (<a:t>). We deliberately do NOT byte-compare: timestamps,
// relationship ids, and XML formatting are volatile. Geometry is compared within
// tolerance (measurement is font/layout driven); text is compared exactly.
import JSZip from "jszip";

const EMU_PER_INCH = 914400;

function decodeEntities(s) {
  return s
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'").replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&amp;/g, "&");
}

function extractSlide(xml) {
  const offs = [];
  for (const m of xml.matchAll(/<a:off\s+x="(-?\d+)"\s+y="(-?\d+)"\s*\/?>/g)) {
    offs.push({ x: Number(m[1]), y: Number(m[2]) });
  }
  const exts = [];
  for (const m of xml.matchAll(/<a:ext\s+cx="(-?\d+)"\s+cy="(-?\d+)"\s*\/?>/g)) {
    exts.push({ cx: Number(m[1]), cy: Number(m[2]) });
  }
  const texts = [];
  for (const m of xml.matchAll(/<a:t>([\s\S]*?)<\/a:t>/g)) {
    texts.push(decodeEntities(m[1]));
  }
  return {
    offs,
    exts,
    counts: {
      sp: (xml.match(/<p:sp>/g) || []).length,
      pic: (xml.match(/<p:pic>/g) || []).length,
      graphicFrame: (xml.match(/<p:graphicFrame>/g) || []).length,
    },
    // Normalized concatenation of all visible text (whitespace-collapsed).
    text: texts.join("␟").replace(/\s+/g, " ").trim(),
  };
}

/**
 * @param {Buffer} buf  a .pptx file
 * @returns {Promise<{slideCount:number, slides:Array}>}
 */
export async function extractPptx(buf) {
  const zip = await JSZip.loadAsync(buf);
  const slideNames = Object.keys(zip.files)
    .filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f))
    .sort((a, b) => {
      const na = Number(a.match(/slide(\d+)\.xml$/)[1]);
      const nb = Number(b.match(/slide(\d+)\.xml$/)[1]);
      return na - nb;
    });
  const slides = [];
  for (const name of slideNames) {
    const xml = await zip.file(name).async("string");
    slides.push({ name, ...extractSlide(xml) });
  }
  return { slideCount: slides.length, slides };
}

export { EMU_PER_INCH };
