import { Suspense, type ReactNode } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { getAmazingOffers, getBestSellers, getBrands, getHomeSections } from "@/features/catalog/api";
import { getArticles } from "@/features/articles/api";
import { AmazingSection } from "@/features/home/components/amazing-section";
import { ArticlesSection } from "@/features/home/components/articles-section";
import { BestSellersSection } from "@/features/home/components/best-sellers-section";
import { BrandsSection } from "@/features/home/components/brands-section";
import { CategoryRowsSection } from "@/features/home/components/category-rows-section";
import { PollSection } from "@/features/home/components/poll-section";
import { getFeaturedSurvey } from "@/features/surveys/api";

/** Reserves the section's height while its data streams in, so the page never jumps. */
function SectionFallback() {
  return (
    <div aria-hidden className="flex flex-col gap-4">
      <Skeleton className="h-7 w-40" />
      <Skeleton className="h-56 w-full" />
    </div>
  );
}

const Streamed = ({ children }: { children: ReactNode }) => <Suspense fallback={<SectionFallback />}>{children}</Suspense>;

async function Amazing() {
  return <AmazingSection products={await getAmazingOffers()} />;
}
async function Brands() {
  return <BrandsSection brands={await getBrands()} />;
}
async function BestSellers() {
  return <BestSellersSection products={await getBestSellers()} />;
}
async function CategoryRows() {
  return <CategoryRowsSection sections={await getHomeSections()} />;
}
async function Articles() {
  return <ArticlesSection articles={(await getArticles({ page_size: 4 })).results} />;
}

async function Poll() {
  const survey = await getFeaturedSurvey().catch(() => null);
  return survey ? <PollSection survey={survey} /> : null;
}

/**
 * Below-the-fold home sections. Each fetches its own data inside a Suspense boundary, so the hero and categories
 * are sent first and the rest stream in as they resolve (instead of every request blocking the whole page).
 */
export function StreamedSections() {
  return (
    <>
      <Streamed><Amazing /></Streamed>
      <Streamed><Brands /></Streamed>
      <Streamed><BestSellers /></Streamed>
      <Streamed><CategoryRows /></Streamed>
      <Streamed><Poll /></Streamed>
      <Streamed><Articles /></Streamed>
    </>
  );
}
