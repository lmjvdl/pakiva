import "server-only";
import { notFound } from "next/navigation";

import { ApiError } from "@/lib/api/server";

/** Awaits a backend read and turns an API 404 (e.g. an out-of-range page) into the real 404 page instead of a 500. */
export async function orNotFound<T>(request: Promise<T>): Promise<T> {
  try {
    return await request;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}
