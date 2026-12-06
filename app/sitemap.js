const site = 'https://fiposweb.vercel.app';

export default function sitemap() {
  return ['/', '/mentions-legales', '/confidentialite', '/cgv', '/cookies']
    .map((path) => ({ url: `${site}${path}` }));
}
