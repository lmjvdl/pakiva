import { adminList, withQuery, type Row } from "@/features/admin/lib/api";

const PAGE_SIZE = 100;

/** Every row of an admin collection, page by page; null when any page fails, so callers never work with a partial list. */
export async function adminListAll(path: string, query: Record<string, string> = {}): Promise<Row[] | null> {
  const rows: Row[] = [];
  for (let page = 1; ; page += 1) {
    const result = await adminList(withQuery(path, { ...query, page_size: String(PAGE_SIZE), page: String(page) }));
    if (!result.ok) return null;
    rows.push(...result.data.results);
    if (rows.length >= result.data.count || result.data.results.length === 0) return rows;
  }
}
