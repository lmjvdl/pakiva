import "server-only";

import { apiGet } from "@/lib/api/server";
import { pageSchema } from "@/features/community/schemas";
import { buyerPhotoSchema } from "@/features/buyer-photos/schemas";

export const getBuyerPhotos = (slug: string) =>
  apiGet(`/buyer-photos/products/${encodeURIComponent(slug)}/`, pageSchema(buyerPhotoSchema), { query: { page_size: 40 }, tags: ["buyer-photos"] });
