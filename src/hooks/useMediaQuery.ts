import { useEffect, useState } from "react";
import { BREAKPOINTS } from "@/constants/constant";

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    const mediaQueryList = window.matchMedia(query);
    const handleChange = (event: MediaQueryListEvent) => setMatches(event.matches);

    setMatches(mediaQueryList.matches);
    mediaQueryList.addEventListener("change", handleChange);
    return () => mediaQueryList.removeEventListener("change", handleChange);
  }, [query]);

  return matches;
}

export function useIsMobile(): boolean {
  return useMediaQuery(BREAKPOINTS.MOBILE_QUERY);
}

export function useIsDesktop(): boolean {
  return useMediaQuery(BREAKPOINTS.DESKTOP_QUERY);
}
