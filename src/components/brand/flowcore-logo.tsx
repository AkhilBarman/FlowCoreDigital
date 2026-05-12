import { Layers } from "lucide-react";
import { cn } from "@/lib/utils";

const sizeMap = {
  sm: "size-8 rounded-lg [&_svg]:size-[52%]",
  md: "size-10 rounded-xl [&_svg]:size-[50%]",
  lg: "size-12 rounded-xl [&_svg]:size-[48%]",
} as const;

export function FlowCoreLogo({
  className,
  size = "md",
}: {
  className?: string;
  size?: keyof typeof sizeMap;
}) {
  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center bg-gradient-to-br from-primary via-primary to-primary/85 text-primary-foreground shadow-md shadow-primary/30 ring-1 ring-white/25 dark:ring-white/10",
        sizeMap[size],
        className,
      )}
      aria-hidden
    >
      <div className="pointer-events-none absolute inset-0 rounded-[inherit] bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.35),transparent_55%)]" />
      <Layers className="relative z-[1]" strokeWidth={2.35} />
    </div>
  );
}
