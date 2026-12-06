import "server-only";

import { apiGet } from "@/lib/api/server";
import { contactPageSchema } from "@/features/contact/schemas";

export const CONTACT_TAG = "contact";

export const getContactPage = () => apiGet("/content/contact/", contactPageSchema, { tags: [CONTACT_TAG] });
