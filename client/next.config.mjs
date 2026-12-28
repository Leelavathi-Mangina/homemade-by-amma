const backendOrigin = (
  process.env.BACKEND_ORIGIN || "http://localhost:5000"
).replace(/\/+$/, "");

const parsedOrigin = new URL(backendOrigin);

if (
  !["http:", "https:"].includes(parsedOrigin.protocol) ||
  parsedOrigin.origin !== backendOrigin
) {
  throw new Error("BACKEND_ORIGIN must be a valid HTTP origin");
}

if (process.env.VERCEL && !process.env.BACKEND_ORIGIN) {
  throw new Error("BACKEND_ORIGIN must be configured on Vercel");
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${backendOrigin}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
