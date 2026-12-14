export const STUDENT_COLORS = [
  // Blues, greens, yellows, teals and slate only: the app avoids pink and purple.
  // Row 1
  { hex: "#93C5FD", bg: "#93C5FD", shadow: "rgba(147,197,253,0.30)" },
  { hex: "#60A5FA", bg: "#60A5FA", shadow: "rgba(96,165,250,0.30)" },
  { hex: "#2563EB", bg: "#2563EB", shadow: "rgba(37,99,235,0.30)" },
  { hex: "#BFDBFE", bg: "#BFDBFE", shadow: "rgba(191,219,254,0.30)" },
  // Row 2
  { hex: "#86EFAC", bg: "#86EFAC", shadow: "rgba(134,239,172,0.30)" },
  { hex: "#4ADE80", bg: "#4ADE80", shadow: "rgba(74,222,128,0.30)" },
  { hex: "#16A34A", bg: "#16A34A", shadow: "rgba(22,163,74,0.30)" },
  // Row 3
  { hex: "#FDE68A", bg: "#FDE68A", shadow: "rgba(253,230,138,0.30)" },
  { hex: "#FCD34D", bg: "#FCD34D", shadow: "rgba(252,211,77,0.30)" },
  { hex: "#F59E0B", bg: "#F59E0B", shadow: "rgba(245,158,11,0.30)" },
  // Row 4
  { hex: "#5EEAD4", bg: "#5EEAD4", shadow: "rgba(94,234,212,0.30)" },
  { hex: "#14B8A6", bg: "#14B8A6", shadow: "rgba(20,184,166,0.30)" },
  { hex: "#A5F3FC", bg: "#A5F3FC", shadow: "rgba(165,243,252,0.30)" },
  // Row 5
  { hex: "#22D3EE", bg: "#22D3EE", shadow: "rgba(34,211,238,0.30)" },
  { hex: "#CBD5E1", bg: "#CBD5E1", shadow: "rgba(203,213,225,0.30)" },
  { hex: "#64748B", bg: "#64748B", shadow: "rgba(100,116,139,0.30)" },
] as const;

export type StudentColor = (typeof STUDENT_COLORS)[number];

export function findColor(hex: string | null): StudentColor {
  return STUDENT_COLORS.find((c) => c.hex === hex) ?? STUDENT_COLORS[0];
}

export function hashColor(name: string): StudentColor {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) & 0x7fffffff;
  }
  return STUDENT_COLORS[hash % STUDENT_COLORS.length];
}
