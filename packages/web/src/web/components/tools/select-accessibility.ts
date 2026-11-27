import { useEffect } from "react";

// Radix Select hides the background from assistive technology and traps focus.
// Native inert also removes that hidden background from the browser's focus tree.
// Restore exactly the previous inert state when the menu closes.
export function useSelectAccessibility(open: boolean) {
  useEffect(() => {
    if (!open) return;
    const previous = new Map<HTMLElement, boolean>();
    const synchronize = () => {
      // The Select menu is portalled outside the app root. Radix preserves
      // aria-live ancestors, so also suspend the root's background tab stops.
      const root = document.getElementById("root");
      if (
        root &&
        document.querySelector('[role="listbox"]') &&
        !root.querySelector('[role="listbox"]')
      ) {
        if (!previous.has(root)) previous.set(root, root.inert);
        root.inert = true;
      }
      document
        .querySelectorAll<Element>('[data-aria-hidden="true"][aria-hidden="true"]')
        .forEach((element) => {
          if (element instanceof HTMLElement) {
            if (!previous.has(element)) previous.set(element, element.inert);
            element.inert = true;
          }
        });
    };
    const observer = new MutationObserver(synchronize);
    observer.observe(document.body, {
      subtree: true,
      attributes: true,
      attributeFilter: ["aria-hidden", "data-aria-hidden"],
    });
    const frame = requestAnimationFrame(synchronize);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      previous.forEach((value, element) => {
        element.inert = value;
      });
    };
  }, [open]);
}
