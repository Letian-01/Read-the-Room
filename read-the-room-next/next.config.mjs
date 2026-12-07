/** @type {import('next').NextConfig} */
const nextConfig = {
  // The 3D scenes attach listeners once and are not written to be torn
  // down and re-run, which Strict Mode does in development.
  reactStrictMode: false,
};

export default nextConfig;
