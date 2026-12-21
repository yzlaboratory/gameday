import { useEffect } from "react";
import { useLocation } from "react-router-dom";

function isTrackedPath(pathname: string): boolean {
  return (
    pathname === "/" ||
    pathname === "/spiele" ||
    pathname === "/training" ||
    pathname === "/news" ||
    pathname.startsWith("/news/")
  );
}

export function useTabTracking() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (!isTrackedPath(pathname)) return;
    fetch("/api/analytics/view", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: pathname }),
      keepalive: true,
    }).catch(() => {});
  }, [pathname]);
}
