import { createFileRoute, Outlet } from "@tanstack/react-router";
import DashboardLayout from "@/app/app/dashboard/client";
import { useEffect } from "react";
import { preloadRichTextEditor } from "@/lib/loadRichTextEditor";

export const Route = createFileRoute("/app/dashboard")({
  head: () => ({
    meta: [{ name: "robots", content: "noindex,nofollow" }]
  }),
  ssr: false,
  component: DashboardRouteLayout
});

function DashboardRouteLayout() {
  useEffect(() => {
    const warm = () => {
      void import("@/app/app/workbench/[id]/page").catch(() => {});
      preloadRichTextEditor();
    };

    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      const handle = window.requestIdleCallback(warm, { timeout: 2000 });
      return () => window.cancelIdleCallback(handle);
    }

    const timer = setTimeout(warm, 800);
    return () => clearTimeout(timer);
  }, []);

  return (
    <DashboardLayout>
      <Outlet />
    </DashboardLayout>
  );
}
