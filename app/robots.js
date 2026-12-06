export default function robots() {
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: 'https://fiposweb.vercel.app/sitemap.xml',
  };
}
