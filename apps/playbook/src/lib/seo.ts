export function setPageMeta(input: { title: string; description: string }) {
  document.title = input.title;

  const updates: Array<[string, string, string]> = [
    ['meta[name="description"]', 'content', input.description],
    ['meta[property="og:title"]', 'content', input.title],
    ['meta[property="og:description"]', 'content', input.description],
    ['meta[name="twitter:title"]', 'content', input.title],
    ['meta[name="twitter:description"]', 'content', input.description],
  ];

  for (const [selector, attr, value] of updates) {
    const el = document.querySelector(selector);
    if (el) {
      el.setAttribute(attr, value);
    }
  }
}
