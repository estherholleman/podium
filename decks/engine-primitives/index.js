// Engine-primitives deck — exercises the trickier engine primitives (paths,
// stack borders) so regressions show up in the golden fixtures. Plain slide
// objects, no layout presets needed.
import slide01 from "./slide-01-paths";
import slide02 from "./slide-02-stack-borders";

export const name = "Engine primitives";
export const description =
  "Paths (Béziers, polylines, arrowheads) and full stack borders — the golden-guard coverage deck";
export const slides = [slide01, slide02];
