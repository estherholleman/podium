import { positionStyle } from "./position";

export default function ImageElement({ element: el, scale }) {
  const sizing = el.sizing || "contain";

  return (
    <div style={positionStyle(el, scale)}>
      <img
        src={el.src}
        alt={el.altText || ""}
        style={{
          width: "100%",
          height: "100%",
          objectFit: sizing,
          borderRadius: el.borderRadius != null ? el.borderRadius * scale.x : undefined,
          opacity: el.opacity != null ? el.opacity : 1,
        }}
      />
    </div>
  );
}
