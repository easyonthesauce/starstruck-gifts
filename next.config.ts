import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',
  // Renders star map print files on the server with a native module.
  serverExternalPackages: ['@resvg/resvg-js'],
  // Bundle the star map fonts with the routes that make print files.
  outputFileTracingIncludes: {
    '/api/star-map/print-file': ['./src/lib/starmap/fonts/**'],
  },
};

export default nextConfig;
