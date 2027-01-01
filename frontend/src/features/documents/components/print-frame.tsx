"use client";

import { Printer, RectangleHorizontal, RectangleVertical } from "lucide-react";
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { PaperContext } from "@/features/documents/components/paper-context";
import { usePaperChoice } from "@/features/documents/lib/use-paper-choice";
import { findPaper, pageRule, PAPER_SIZES, paperGeometry, rollHeight } from "@/features/documents/lib/paper";

const CONTROL = "h-10 border-2 border-fg px-3 text-sm font-bold";

/** Measures a roll's content so its page is exactly as tall as the document. */
function useContentHeight(active: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [heightPx, setHeightPx] = useState(0);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!active || !node) return;
    const measure = () => setHeightPx(node.getBoundingClientRect().height);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [active]);
  return { ref, heightPx };
}

/**
 * The printable sheet in the chosen paper size, with a toolbar that is hidden on paper.
 * `@page` is generated from the same geometry as the on-screen sheet, so "Save as PDF" produces exactly this size.
 * The sheet always renders black on white.
 */
export function PrintFrame({ children, hint }: { children: ReactNode; hint?: string }) {
  const { paperId, orientation, setPaperId, setOrientation } = usePaperChoice();
  const geometry = useMemo(() => paperGeometry(findPaper(paperId), orientation), [paperId, orientation]);
  const isRoll = geometry.heightMm === null;
  const { ref, heightPx } = useContentHeight(isRoll);
  const rule = pageRule(geometry, rollHeight(heightPx, geometry.size.marginMm));

  const sheetStyle: CSSProperties & Record<`--${string}`, string> = {
    "--paper-scale": String(geometry.size.scale),
    width: `${geometry.widthMm}mm`,
    minHeight: isRoll ? undefined : `${geometry.heightMm}mm`,
    padding: `${geometry.size.marginMm}mm`,
  };

  return (
    <div className="paper paper-root min-h-screen bg-surface-sunken">
      <style>{rule}</style>
      <div className="no-print sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b-2 border-fg bg-surface px-4 py-2">
        <p className="text-sm">{hint ?? "اندازه‌ی کاغذ را انتخاب کنید، سپس در پنجره چاپ مقصد را «Save as PDF» بگذارید."}</p>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-sm font-bold">
            اندازه‌ی کاغذ
            <select aria-label="اندازه‌ی کاغذ" value={geometry.size.id} onChange={(event) => setPaperId(findPaper(event.target.value).id)} className={`${CONTROL} bg-surface`}>
              {PAPER_SIZES.map((size) => <option key={size.id} value={size.id}>{size.label}</option>)}
            </select>
          </label>
          {!isRoll && (
            <div role="group" aria-label="جهت کاغذ" className="flex">
              {([["portrait", "عمودی", RectangleVertical], ["landscape", "افقی", RectangleHorizontal]] as const).map(([value, label, Icon]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={orientation === value}
                  onClick={() => setOrientation(value)}
                  className={`${CONTROL} inline-flex items-center gap-1 first:border-e-0 ${orientation === value ? "bg-fg text-surface" : "bg-surface"}`}
                >
                  <Icon className="size-4" aria-hidden />{label}
                </button>
              ))}
            </div>
          )}
          <Button onClick={() => window.print()}><Printer className="size-4" aria-hidden />چاپ / ذخیره PDF</Button>
        </div>
      </div>
      <div className="paper-stage overflow-x-auto px-2 py-4">
        <PaperContext.Provider value={geometry}>
          <main data-paper={geometry.size.id} data-orientation={geometry.orientation} className="paper-sheet" style={sheetStyle}>
            <div ref={ref} className={geometry.size.frame ? "paper-framed" : ""}>{children}</div>
          </main>
        </PaperContext.Provider>
      </div>
    </div>
  );
}
