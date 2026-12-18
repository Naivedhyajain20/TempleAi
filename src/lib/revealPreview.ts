// Wait for the selected content to mount and the previous row to collapse.
export function revealPreview(id: string, breakpoint = 1024) {
  if (window.innerWidth >= breakpoint) return;
  requestAnimationFrame(() => {
    const target = document.getElementById(id);
    if (!target) return;
    const { top, bottom } = target.getBoundingClientRect();
    const offset = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    if (top < offset || bottom > window.innerHeight - 12) {
      target.scrollIntoView({
        block: "start",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      });
    }
  });
}
