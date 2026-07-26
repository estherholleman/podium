import { positionStyle, hex, ptToPx } from "./position";

export default function TextElement({ element: el, scale, theme }) {
  const fontSize = ptToPx(el.fontSize || theme?.defaults?.fontSize?.body || 14, scale);
  // Vertical alignment is only meaningful when the box has a fixed height.
  // The PPTX renderer already honors el.valign; mirror it here via flexbox so the
  // browser preview matches the export.
  const vAlign = el.h != null ? el.valign : undefined;

  return (
    <div
      style={{
        ...positionStyle(el, scale),
        ...(vAlign === "middle" || vAlign === "bottom"
          ? {
              display: "flex",
              flexDirection: "column",
              justifyContent: vAlign === "middle" ? "center" : "flex-end",
            }
          : {}),
        fontSize,
        fontWeight: el.fontWeight || 400,
        fontStyle: el.fontStyle || "normal",
        color: hex(el.color) || "#000000",
        textAlign: el.align || "left",
        lineHeight: el.lineHeight || 1.4,
        opacity: el.opacity != null ? el.opacity : 1,
        letterSpacing: el.letterSpacing,
        textTransform: el.textTransform,
        overflow: el.h != null ? "hidden" : "visible",
        wordWrap: "break-word",
      }}
    >
      {Array.isArray(el.content) ? (
        <span>
          {el.content.map((run, i) =>
            run.text === "\n" ? (
              <br key={i} />
            ) : (
              <span
                key={i}
                style={{
                  fontWeight: run.fontWeight,
                  fontStyle: run.fontStyle,
                  color: run.color ? hex(run.color) : undefined,
                }}
              >
                {run.text}
              </span>
            )
          )}
        </span>
      ) : (
        el.content
      )}
    </div>
  );
}
