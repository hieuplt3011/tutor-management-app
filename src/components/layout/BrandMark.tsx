import { GraduationCap } from "lucide-react";
import { cn } from "@/lib/utils";

/** Flat app mark: a blue tile with a cap icon. */
export function BrandMark({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center rounded-lg bg-primary text-white", className)}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <GraduationCap size={Math.round(size * 0.58)} strokeWidth={2} />
    </span>
  );
}
