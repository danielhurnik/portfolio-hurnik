/**
 * Upstream shows the reasons behind a match score in a tooltip. On a touch screen a quick tap ends before it opens.
 * Here a tap opens it and the next tap closes it. The tooltip listens for touches, so that is what it is sent.
 */
const SCORE = /^\s*\d+\s*%\s*match\s*$/;

let openScore: Element | null = null;

const touch = (target: Element, type: "touchstart" | "touchend") => target.dispatchEvent(new Event(type, { bubbles: true }));

function scoreAt(target: EventTarget | null): Element | null {
  for (let element = target instanceof Element ? target : null; element; element = element.parentElement) {
    if (SCORE.test(element.textContent ?? "")) return element;
    if (element.matches("[data-testid=job-card]")) return null;
  }
  return null;
}

function onClick(event: MouseEvent): void {
  if (!(event instanceof PointerEvent) || event.pointerType !== "touch") return;
  const score = scoreAt(event.target);
  if (openScore) touch(openScore, "touchend");
  openScore = score === openScore ? null : score;
  if (openScore) touch(openScore, "touchstart");
}

export const openReasonsOnTap = () => document.addEventListener("click", onClick, true);
