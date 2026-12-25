import { TextSelection } from "@tiptap/pm/state";
import type { Editor } from "@tiptap/react";

/** Distance from the top/bottom of the window, in px, inside which a selection drag scrolls the page. */
const EDGE_PX = 56;
const MAX_STEP_PX = 22;

/** Pixels to scroll per frame for a pointer height: 0 in the middle, faster the deeper it is in (or past) an edge. */
export function edgeScrollStep(pointerY: number, viewportHeight: number): number {
  const depth = pointerY < EDGE_PX ? pointerY - EDGE_PX : Math.max(0, pointerY - (viewportHeight - EDGE_PX));
  return Math.sign(depth) * Math.ceil(Math.min(1, Math.abs(depth) / EDGE_PX) * MAX_STEP_PX);
}

/**
 * Keeps the page scrolling while text is being selected with the mouse near the window's edge. Browsers only do this
 * when the pointer leaves the window, which it cannot when the window touches the edge of the screen. Returns the cleanup.
 */
export function attachDragAutoScroll(editor: Editor): () => void {
  const { dom } = editor.view;
  let pointer: { x: number; y: number } | null = null;
  let frame = 0;

  const extendSelection = ({ x, y }: { x: number; y: number }) => {
    const box = dom.getBoundingClientRect();
    const left = Math.min(Math.max(x, box.left + 1), box.right - 1);
    const top = Math.min(Math.max(y, Math.max(box.top, 0) + 1), Math.min(box.bottom, window.innerHeight) - 1);
    const target = editor.view.posAtCoords({ left, top });
    if (!target) return;
    const { doc, selection, tr } = editor.state;
    if (target.pos !== selection.head) editor.view.dispatch(tr.setSelection(TextSelection.between(doc.resolve(selection.anchor), doc.resolve(target.pos))));
  };
  const tick = () => {
    frame = 0;
    if (!pointer) return;
    const step = edgeScrollStep(pointer.y, window.innerHeight);
    if (step === 0) return;
    const before = window.scrollY;
    window.scrollBy({ top: step, behavior: "instant" });
    if (window.scrollY === before) return;
    extendSelection(pointer);
    frame = requestAnimationFrame(tick);
  };
  const move = (event: PointerEvent) => {
    if ((event.buttons & 1) === 0) return stop();
    pointer = { x: event.clientX, y: event.clientY };
    if (frame === 0) frame = requestAnimationFrame(tick);
  };
  const stop = () => {
    pointer = null;
    cancelAnimationFrame(frame);
    frame = 0;
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", stop);
    window.removeEventListener("pointercancel", stop);
    window.removeEventListener("blur", stop);
  };
  const start = (event: PointerEvent) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    window.addEventListener("blur", stop);
  };
  dom.addEventListener("pointerdown", start);
  return () => {
    stop();
    dom.removeEventListener("pointerdown", start);
  };
}
