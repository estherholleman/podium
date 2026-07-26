// 06 · POSITIONING MODELS — the `comparison` layout preset.
export default {
  id: "absolute-vs-stacks",
  title: "Absolute vs stacks",
  layout: "comparison",
  layoutProps: {
    title: "Two positioning models",
    leftLabel: "Absolute",
    rightLabel: "Stacks",
    leftSub: "x / y / w / h in inches",
    rightSub: "flexbox-style auto-layout",
    rows: [
      { left: "You place every element yourself", right: "Children flow with padding and gap" },
      { left: "Pixel-precise control", right: "Text growth never overlaps" },
      { left: "Best for chrome, grids, overlaps", right: "Best for cards, lists, panels" },
      { left: "What you type is what you get", right: "Measured in the browser, then flattened" },
    ],
    bridge:
      "Both end up as absolute coordinates in the PPTX — stacks are measured in the browser first, then flattened.",
  },
};
