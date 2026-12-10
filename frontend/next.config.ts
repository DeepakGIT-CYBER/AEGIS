import type { NextConfig } from "next";

const isStaticExport = process.env.NEXT_EXPORT_STATIC === "1";

const nextConfig: NextConfig = {
  ...(isStaticExport
    ? {
        output: "export",
        basePath: "/AEGIS",
        assetPrefix: "/AEGIS/",
        images: { unoptimized: true },
      }
    : {
        cacheComponents: true,
      }),
};

export default nextConfig;