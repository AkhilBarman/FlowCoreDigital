import { cn } from "@/lib/utils";

const sizeMap = {
  sm: "size-8 rounded-lg p-1.5",
  md: "size-10 rounded-xl p-2",
  lg: "size-12 rounded-xl p-2.5",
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
        "relative flex shrink-0 items-center justify-center bg-card border border-border/80 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors duration-200 dark:bg-card/40 dark:border-border/40",
        sizeMap[size],
        className
      )}
      aria-hidden
    >
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
      >
        <defs>
          <linearGradient
            id="flow-logo-grad"
            x1="4"
            y1="16"
            x2="28"
            y2="16"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="var(--primary)" />
            <stop offset="100%" stopColor="oklch(0.65 0.16 230)" />
          </linearGradient>
        </defs>

        {/* Dynamic connection track background */}
        <path
          d="M10 22c-3.314 0-6-2.686-6-6s2.686-6 6-6c3.5 0 4.5 4 6 6s2.5 6 6 6c3.314 0 6-2.686 6-6s-2.686-6-6-6"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-muted/30 dark:text-muted/10"
        />

        {/* Flowing connector line */}
        <path
          d="M10 22c-3.314 0-6-2.686-6-6s2.686-6 6-6c3.5 0 4.5 4 6 6s2.5 6 6 6c3.314 0 6-2.686 6-6s-2.686-6-6-6"
          stroke="url(#flow-logo-grad)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Source Node (Capture) */}
        <circle cx="10" cy="16" r="2.5" fill="var(--primary)" />

        {/* Target Node (Conversion) */}
        <circle cx="22" cy="16" r="2.5" fill="oklch(0.65 0.16 230)" />
      </svg>
    </div>
  );
}
