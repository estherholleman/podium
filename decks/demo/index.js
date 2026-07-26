// Demo deck — a self-describing tour of podium-pptx. Each slide is built with
// the feature it explains, so the deck doubles as living documentation.
// This file is the pattern for any deck: import { theme, resolveSlide } from
// "podium-pptx", list your slides, resolve layout shorthand, export.
import { theme, resolveSlide } from "podium-pptx";

import slide01 from "./slide-01-title";
import slide02 from "./slide-02-how-it-works";
import slide03 from "./slide-03-elements";
import slide04 from "./slide-04-two-ways";
import slide05 from "./slide-05-layout-presets";
import slide06 from "./slide-06-absolute-vs-stacks";
import slide07 from "./slide-07-section";
import slide08 from "./slide-08-pipeline";
import slide09 from "./slide-09-agents";

export const name = "Podium demo";
export const description =
  "Self-describing tour: every slide is built with the feature it explains";

const rawSlides = [
  slide01, // title layout
  slide02, // content layout + list element
  slide03, // cardGrid layout + icons
  slide04, // twoColumn layout
  slide05, // table layout (real PPTX table)
  slide06, // comparison layout
  slide07, // section divider
  slide08, // raw elements: stacks + paths (hand-built diagram)
  slide09, // closing: callout element
];

export const slides = rawSlides.map((s) => resolveSlide(s, theme));
