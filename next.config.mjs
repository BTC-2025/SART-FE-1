/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  typescript: {
    ignoreBuildErrors: true,
  },
  async rewrites() {
    const adminOrigin =
      process.env.ADMIN_ORIGIN ||
      (process.env.VERCEL ? '' : 'http://127.0.0.1:3000');

    if (!adminOrigin) {
      return { beforeFiles: [] };
    }

    return {
      beforeFiles: [
        {
          source: '/AdminSart',
          destination: `${adminOrigin}/AdminSart`,
        },
        {
          source: '/AdminSart/:path*',
          destination: `${adminOrigin}/AdminSart/:path*`,
        },
        {
          source: '/superadmin',
          destination: `${adminOrigin}/AdminSart/superadmin`,
        },
        {
          source: '/superadmin/:path*',
          destination: `${adminOrigin}/AdminSart/superadmin/:path*`,
        },
      ],
    };
  },
};

export default nextConfig;
