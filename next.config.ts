import path from "path";
import { fileURLToPath } from "url";
import type { NextConfig } from "next";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const nextConfig: NextConfig = {
  experimental: {
    optimizePackageImports: ["lucide-react", "recharts", "framer-motion", "date-fns"],
    /** Softer client-router refetch for dynamic routes (perceived faster back/forward nav). */
    staleTimes: {
      dynamic: 30,
      static: 180,
    },
  },
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
