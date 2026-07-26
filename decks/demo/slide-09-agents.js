// 09 · CLOSING — `content` preset + a callout element via extraElements.
import { theme } from "podium-pptx";

const t = theme.colors;

export default {
  id: "agents",
  title: "Built for agents",
  layout: "content",
  layoutProps: {
    title: "Why this is built for AI",
    subtitle: "A slide is a data structure — and models are very good at writing data structures.",
    bodyElements: [
      {
        type: "list",
        x: 0.75, y: 0.3, w: 8.5,
        items: [
          "No GUI to drive, no pixels to guess: an agent writes the same JS objects you just saw",
          "The dev server gives instant visual feedback; the CLI gives scriptable export",
          "docs/authoring-guide.md is written to be read by humans AND pasted into an agent's context",
        ],
        fontSize: 12.5, color: t.warmGray, lineHeight: 1.5,
      },
    ],
  },
  extraElements: [
    {
      type: "callout",
      x: 0.75, y: 3.3, w: 8.5, h: 1.1,
      backgroundColor: t.lightGray,
      borderColor: t.accent,
      content:
        "Point your coding agent at this repo, describe the deck you need, and review the result in the browser.",
      fontSize: 14, color: t.primary,
    },
  ],
};
