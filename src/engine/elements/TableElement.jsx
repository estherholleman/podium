import { positionStyle, hex, ptToPx } from "./position";

export default function TableElement({ element: el, scale, theme }) {
  const fontSize = ptToPx(el.fontSize || theme?.defaults?.fontSize?.body || 14, scale);
  const headerFontSize = ptToPx(el.headerFontSize || el.fontSize || 14, scale);
  // Cell padding (inches) — overridable for dense tables. Defaults preserve prior look.
  const padY = el.cellPadY != null ? el.cellPadY : 0.06;
  const padX = el.cellPadX != null ? el.cellPadX : 0.1;
  const cellPad = `${padY * scale.y}px ${padX * scale.x}px`;
  const colTotal = el.colW ? el.colW.reduce((a, b) => a + b, 0) : 0;

  return (
    <div style={positionStyle(el, scale)}>
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize,
          tableLayout: el.colW ? "fixed" : "auto",
        }}
      >
        {el.colW && (
          <colgroup>
            {el.colW.map((w, i) => (
              <col key={i} style={{ width: `${(w / colTotal) * 100}%` }} />
            ))}
          </colgroup>
        )}
        {el.headers && (
          <thead>
            <tr>
              {el.headers.map((h, i) => {
                const isRich = typeof h === "object" && h !== null && h.text != null;
                const text = isRich ? h.text : h;
                const opts = isRich ? h.options || {} : {};
                const hasFill = !!opts.fill?.color;
                return (
                  <th
                    key={i}
                    style={{
                      textAlign: "left",
                      padding: cellPad,
                      borderBottom: hasFill ? "none" : `2px solid #${el.headerBorderColor || theme?.colors?.primary || "000000"}`,
                      color: hex(opts.color || el.headerColor || theme?.colors?.primary),
                      backgroundColor: hasFill ? hex(opts.fill.color) : undefined,
                      fontWeight: 700,
                      fontSize: opts.fontSize ? ptToPx(opts.fontSize, scale) : headerFontSize,
                    }}
                  >
                    {text}
                  </th>
                );
              })}
            </tr>
          </thead>
        )}
        <tbody>
          {(el.rows || []).map((row, ri) => (
            <tr key={ri}>
              {row.map((cell, ci) => {
                const isRich = typeof cell === "object" && cell !== null && cell.text != null;
                const text = isRich ? cell.text : cell;
                const opts = isRich ? cell.options || {} : {};
                return (
                  <td
                    key={ci}
                    colSpan={opts.colspan || undefined}
                    rowSpan={opts.rowspan || undefined}
                    style={{
                      padding: cellPad,
                      borderBottom: opts.dividerBottom
                        ? `1.5px solid #${opts.dividerBottom}`
                        : `1px solid #${el.rowBorderColor || theme?.colors?.lightGray || "F7F8FA"}`,
                      color: opts.color ? hex(opts.color) : hex(ci === 0 ? (el.firstColColor || theme?.colors?.primary) : (el.color || theme?.colors?.warmGray)),
                      fontWeight: opts.bold ? 700 : (ci === 0 ? 600 : 400),
                      fontStyle: opts.italic ? "italic" : undefined,
                      backgroundColor: opts.fill?.color ? hex(opts.fill.color) : undefined,
                      verticalAlign: opts.valign || "top",
                      fontSize: opts.fontSize ? ptToPx(opts.fontSize, scale) : undefined,
                      lineHeight: 1.4,
                      overflowWrap: "break-word",
                    }}
                  >
                    {Array.isArray(text)
                      ? text.map((part, pi) => {
                          const s = typeof part === "string" ? part : (part.text || "");
                          const po = typeof part === "object" ? part.options || {} : {};
                          // Hanging-indent bullet (cellLines): pijl in een vaste linkerkolom,
                          // tekst wrapt in de rest en lijnt zo uit onder de eerste letter.
                          if (po.bullet && po.bullet.characterCode) {
                            const glyph = String.fromCodePoint(parseInt(po.bullet.characterCode, 16));
                            return (
                              <div key={pi} style={{
                                display: "flex", gap: "0.3em", lineHeight: 1.35,
                                marginTop: pi > 0 ? "0.2em" : 0,
                              }}>
                                <span style={{ flexShrink: 0 }}>{glyph}</span>
                                <span>{s}</span>
                              </div>
                            );
                          }
                          return s.split("\n").map((seg, si) => (
                            <span key={`${pi}.${si}`} style={{
                              fontWeight: po.bold ? 700 : undefined,
                              color: po.color ? hex(po.color) : undefined,
                              fontSize: po.fontSize ? ptToPx(po.fontSize, scale) : undefined,
                            }}>
                              {si > 0 && <br />}{seg}
                            </span>
                          ));
                        })
                      : text}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
