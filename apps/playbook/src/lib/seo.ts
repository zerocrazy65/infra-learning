const SITE_URL = 'https://infra-learning.katapat.dev';

export function setPageMeta(input: {
  title: string;
  description: string;
  path?: string;
}) {
  document.title = input.title;

  const pathname =
    input.path ??
    (typeof window !== 'undefined' ? window.location.pathname : '/');
  const canonicalUrl = `${SITE_URL}${pathname === '/' ? '/' : pathname}`;

  const updates: Array<[string, string, string]> = [
    ['meta[name="description"]', 'content', input.description],
    ['meta[property="og:title"]', 'content', input.title],
    ['meta[property="og:description"]', 'content', input.description],
    ['meta[property="og:url"]', 'content', canonicalUrl],
    ['meta[name="twitter:title"]', 'content', input.title],
    ['meta[name="twitter:description"]', 'content', input.description],
    ['link[rel="canonical"]', 'href', canonicalUrl],
  ];

  for (const [selector, attr, value] of updates) {
    const el = document.querySelector(selector);
    if (el) {
      el.setAttribute(attr, value);
    }
  }
}
