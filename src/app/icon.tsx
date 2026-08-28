import { ImageResponse } from "next/og";

export const runtime = "edge";
export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#ffffff",
          border: "1px solid rgba(226, 232, 240, 0.8)",
          borderRadius: 8,
        }}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 32 32"
          fill="none"
        >
          <defs>
            <linearGradient
              id="flow-icon-grad"
              x1="4"
              y1="16"
              x2="28"
              y2="16"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#4f46e5" />
              <stop offset="100%" stopColor="#06b6d4" />
            </linearGradient>
          </defs>

          {/* Connection track background */}
          <path
            d="M10 22c-3.314 0-6-2.686-6-6s2.686-6 6-6c3.5 0 4.5 4 6 6s2.5 6 6 6c3.314 0 6-2.686 6-6s-2.686-6-6-6"
            stroke="#f1f5f9"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Flowing connector line */}
          <path
            d="M10 22c-3.314 0-6-2.686-6-6s2.686-6 6-6c3.5 0 4.5 4 6 6s2.5 6 6 6c3.314 0 6-2.686 6-6s-2.686-6-6-6"
            stroke="url(#flow-icon-grad)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Source Node (Capture) */}
          <circle cx="10" cy="16" r="3" fill="#4f46e5" />

          {/* Target Node (Conversion) */}
          <circle cx="22" cy="16" r="3" fill="#06b6d4" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
