const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Prefix a root-relative path with the configured base path. */
export function href(path = '/'): string {
  return `${base}/${path.replace(/^\//, '')}`;
}

/** Absolute URL for canonical links, feeds and social previews. */
export function absolute(path: string, origin: URL | undefined): string {
  return new URL(href(path), origin).href;
}
