import type { NextConfig } from "next";

const GOOGLE_VERIFY = "googleafa510eae3a8a436.html";

const nextConfig: NextConfig = {
  // sharp 含原生 libvips 动态库，需保持外部加载，否则 Vercel 上会报 libvips-cpp.so 缺失
  serverExternalPackages: ["sharp"],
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
