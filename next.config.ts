import type { NextConfig } from "next";

const GOOGLE_VERIFY = "googleafa510eae3a8a436.html";

const nextConfig: NextConfig = {
  // sharp 含原生 libvips 动态库，需保持外部加载并显式打入 serverless 追踪文件
  serverExternalPackages: ["sharp"],
  outputFileTracingIncludes: {
    "/api/upload": ["./node_modules/@img/sharp-libvips-*/**/*"],
  },
  async rewrites() {
    return [
      {
        source: `/ja/${GOOGLE_VERIFY}`,
        destination: `/${GOOGLE_VERIFY}`,
      },
    ];
  },
};

export default nextConfig;
