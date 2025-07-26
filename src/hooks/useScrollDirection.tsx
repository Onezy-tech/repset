import { useState, useEffect } from "react";

export function useScrollDirection(threshold = 10, debounce = 60) {
  const [scrollDir, setScrollDir] = useState<"up" | "down" | "top">("top");

  useEffect(() => {
    let lastScrollY = window.scrollY;
    let ticking = false;
    let timeout: NodeJS.Timeout;

    const updateScrollDir = () => {
      const scrollY = window.scrollY;
      if (scrollY < threshold) {
        setScrollDir("top");
      } else if (scrollY > lastScrollY) {
        setScrollDir("down");
      } else if (scrollY < lastScrollY) {
        setScrollDir("up");
      }
      lastScrollY = scrollY > 0 ? scrollY : 0;
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        timeout && clearTimeout(timeout);
        timeout = setTimeout(() => {
          window.requestAnimationFrame(updateScrollDir);
          ticking = true;
        }, debounce);
      }
    };

    window.addEventListener("scroll", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      timeout && clearTimeout(timeout);
    };
  }, [threshold, debounce]);

  return scrollDir;
}
