/** Marks reads made by this server to render a page: the API does not count them against the per-visitor rate limit. */
export const PAGE_RENDER_HEADERS = { "X-Page-Render": "1" } as const;
