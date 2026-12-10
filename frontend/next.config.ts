import type { NextConfig } from "next";

const isStaticExport = process.env.NEXT_EXPORT_STATIC === "1";

const nextConfig: NextConfig = {
  ...(isStaticExport
    ? {
        output: "export",
        trailingSlash: true,
        images: { unoptimized: true },
      }
    : {}),
};

export default nextConfig;
