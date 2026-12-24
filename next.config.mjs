/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  typescript: {
    ignoreBuildErrors: true,
  },
  serverExternalPackages: ['mongodb', 'mongoose', 'bcrypt'],
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: '/AdminSart/api/:path*',
          destination: '/api/:path*',
        },
      ],
    };
  },
};

export default nextConfig;
