import { MASK_BANDS, type MaskSpec } from "../src/plate-types";

/** Torn masking tape over each band, with a scrawled "?" or two. */
export function maskSvg(w: number, h: number, mask: MaskSpec): Buffer {
  const parts: string[] = [];
  for (const key of mask.split("") as ("t" | "b")[]) {
    const band = MASK_BANDS[key];
    const y0 = Math.round(band.y * h);
    const bh = Math.round(band.h * h);
    const teeth = 24;
    const step = w / teeth;
    // Zigzag the inner edge so it reads as torn tape, not a UI box.
    const pts: string[] = [];
    if (key === "t") {
      pts.push(`0,0`, `${w},0`);
      for (let i = teeth; i >= 0; i--) pts.push(`${(i * step).toFixed(1)},${y0 + bh + (i % 2 ? 4 : -3)}`);
    } else {
      for (let i = 0; i <= teeth; i++) pts.push(`${(i * step).toFixed(1)},${y0 + (i % 2 ? 4 : -3)}`);
      pts.push(`${w},${h}`, `0,${h}`);
    }
    const fs = Math.round(bh * 0.56);
    const cy = key === "t" ? y0 + bh / 2 : y0 + bh / 2 + 2;
    parts.push(
      `<polygon points="${pts.join(" ")}" fill="#efe2b8"/>`,
      `<polygon points="${pts.join(" ")}" fill="url(#grain)" opacity="0.35"/>`,
      `<text x="${w / 2}" y="${cy}" font-family="DejaVu Sans, Arial, sans-serif" font-weight="700" font-size="${fs}" fill="#9b8650" text-anchor="middle" dominant-baseline="central" letter-spacing="${fs * 0.6}">? ? ?</text>`
    );
  }
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
      <defs>
        <pattern id="grain" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <rect width="6" height="6" fill="#efe2b8"/><rect width="2" height="6" fill="#d9c894"/>
        </pattern>
      </defs>
      ${parts.join("\n")}
    </svg>`
  );
}
