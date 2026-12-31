/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: '/cookbook',
  // Do NOT set assetPrefix. Setting it (even conditionally for production)
  // causes Vercel to stop emitting the ?dpl=dpl_... deployment-pinning
  // query param on asset URLs. During a deploy the edge propagation
  // window leaves cached HTML pointing at new-hash assets while the
  // Vercel CDN is still serving the previous deployment — without dpl_,
  // those asset requests 404 instead of resolving to the correct build.
  // The origin-host leak in _next/static URLs is a weaker SEO signal
  // than the deploy-safety cost of removing deployment pinning.
  // The recipes moved to the Anam docs, so every page here redirects there.
  async redirects() {
    const docs = 'https://anam.ai/docs/cookbook';
    return [
      { source: '/', destination: `${docs}/overview`, basePath: false, permanent: true },
      { source: '/', destination: `${docs}/overview`, permanent: true },
      { source: '/topic/:slug', destination: `${docs}/overview`, permanent: true },
      // Client-side ElevenLabs recipes were removed in favour of the server-side integration.
      {
        source: '/:slug(elevenlabs-conversational-agents|elevenlabs-expressive-voice-agents)',
        destination: `${docs}/elevenlabs-server-side-agents`,
        permanent: true,
      },
      // Recipe slugs only, so _next, robots.txt and sitemap.xml still work.
      { source: '/:slug([a-z0-9-]+)', destination: `${docs}/:slug`, permanent: true },
    ];
  },
  pageExtensions: ['js', 'jsx', 'ts', 'tsx', 'md', 'mdx'],
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'avatars.githubusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'github.com',
      },
    ],
  },
};

export default nextConfig;
