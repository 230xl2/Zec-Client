import logoAsset from "@/assets/zec-client-zc.png.asset.json";

/** The icon-only logo for compact spots. */
export function LogoMark({ className }: { className?: string }) {
  return <img src={logoAsset.url} alt="" aria-hidden="true" width={768} height={768} className={className} />;
}

/** The supplied ZC mark beside the Zec Client name. */
export function LogoFull({ className }: { className?: string }) {
  return (
    <span className={`flex items-center gap-3 ${className ?? ""}`}>
      <img src={logoAsset.url} alt="Zec Client" width={768} height={768} fetchPriority="high" className="size-12 shrink-0" />
      <span className="whitespace-nowrap font-display text-3xl">Zec Client</span>
    </span>
  );
}

const ICONS = {
  node: ["01111110", "01000010", "01011010", "01000010", "01111110", "00011000", "01111110", "11111111"],
  shield: ["01111110", "11111111", "11011011", "11111111", "11100111", "01111110", "00111100", "00011000"],
  scan: ["00000000", "00000011", "00000011", "00011011", "00011011", "11011011", "11011011", "11011011"],
  agent: ["00011000", "01111110", "11111111", "10011001", "11111111", "11100111", "01111110", "01000010"],
} as const;

export type PixelIconName = keyof typeof ICONS;

export function PixelIcon({ name, className }: { name: PixelIconName; className?: string }) {
  const rows = ICONS[name];
  return (
    <svg viewBox="0 0 8 8" className={className} shapeRendering="crispEdges" aria-hidden="true">
      {rows.flatMap((row, y) =>
        row
          .split("")
          .map((cell, x) =>
            cell === "1" ? (
              <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="currentColor" />
            ) : null,
          ),
      )}
    </svg>
  );
}
