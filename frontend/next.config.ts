import type { NextConfig } from "next";

const isStaticExport = process.env.NEXT_EXPORT_STATIC === "1";

const nextConfig: NextConfig = {
  ...(isStaticExport
    ? {
        output: "export",
        images: { unoptimized: true },
      }
    : {
        cacheComponents: true,
      }),
};

export default nextConfig;