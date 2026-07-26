import { positionStyle, hex } from "./position";
import * as LucideIcons from "lucide-react";

export default function IconElement({ element: el, scale }) {
  const Icon = LucideIcons[el.name];
  if (!Icon) return null;

  // Icon size in inches, convert to px
  const sizePx = (el.size || 0.33) * scale.x;

  return (
    <div style={{
      ...positionStyle(el, scale),
      opacity: el.opacity != null ? el.opacity : 1,
    }}>
      <Icon
        size={sizePx}
        color={hex(el.color)}
        strokeWidth={el.strokeWidth || 2}
      />
    </div>
  );
}
