import { Button } from "@/components/ui/button";
import { APP_BASE } from "@/lib/base";
import { useEffect } from "react";
import { useLocation } from "wouter";

// Hosting answers this path with HTTP 404 while still serving the app.
const NOT_FOUND_PATH = "/404";

// Render for unknown routes and for items the server confirmed missing (e.g. `/page/:id`).
// The redirect is irreversible: never render while loading, on other errors, or before auth resolves.
export default function NotFound() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex";
    document.head.appendChild(robots);

    // Full-page navigation: a client-side route change sends no request, so no 404 status.
    const target = `${APP_BASE}${NOT_FOUND_PATH}`;
    if (window.location.pathname.replace(/\/$/, "") !== target) {
      window.location.replace(target);
    }

    return () => robots.remove();
  }, []);

  const handleGoHome = () => {
    setLocation("/");
  };

  return (
    <div className="stage-bg grain relative flex min-h-screen w-full items-center justify-center px-4">
      <div className="relative z-10 w-full max-w-md text-center">
        <p className="text-[11px] font-medium tracking-[0.3em] text-white/40">NOT FOUND</p>
        <h1 className="mt-3 text-8xl font-black tracking-tight">
          404<span className="text-[#C6FF3D]">.</span>
        </h1>
        <h2 className="mt-4 text-xl font-bold">ページが見つかりません</h2>
        <p className="mt-3 text-sm leading-relaxed text-white/50">
          このページは存在しないか、移動した可能性があります。
        </p>
        <Button onClick={handleGoHome} className="mt-8 h-12 rounded-xl px-8 font-bold">
          ホームに戻る
        </Button>
      </div>
    </div>
  );
}
