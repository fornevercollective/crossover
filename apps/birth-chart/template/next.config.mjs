/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Keep birth config server-side; do not expose env to the client bundle.
  serverExternalPackages: ["@zodiacs/engine"],
};

export default nextConfig;
