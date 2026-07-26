// Layout preset registry
// Each layout is a function: (props) → { background, elements[], textColor? }
import { titleSlide } from "./title";
import { contentSlide } from "./content";
import { sectionSlide } from "./section";
import { twoColumnSlide } from "./twoColumn";
import { tableSlide } from "./table";
import { comparisonSlide } from "./comparison";
import { cardGridSlide } from "./cardGrid";

export const layouts = {
  title: titleSlide,
  content: contentSlide,
  section: sectionSlide,
  twoColumn: twoColumnSlide,
  table: tableSlide,
  comparison: comparisonSlide,
  cardGrid: cardGridSlide,
};

// Resolve a slide config that uses layout shorthand into a full slide with elements[]
export function resolveSlide(slide, theme) {
  let result = slide;

  if (slide.layout && !slide.elements) {
    const preset = layouts[slide.layout];
    if (!preset) throw new Error(`Unknown layout: ${slide.layout}`);
    const resolved = preset({ ...slide.layoutProps, theme });
    result = {
      ...slide,
      background: resolved.background || slide.background,
      textColor: resolved.textColor || slide.textColor,
      elements: resolved.elements,
    };
  }

  // Append any extra elements (e.g., callouts added after layout)
  if (slide.extraElements) {
    result = {
      ...result,
      elements: [...(result.elements || []), ...slide.extraElements],
    };
  }

  return result;
}
