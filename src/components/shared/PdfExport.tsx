import React, { Suspense, useCallback, useState } from "react";
import { useTranslations } from "@/i18n/compat/client";
import { Download, Loader2, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { ExportLoadingState } from "./PdfExportDialogContent";

const loadPdfExportDialogContent = () => import("./PdfExportDialogContent");
const LazyPdfExportDialogContent = React.lazy(loadPdfExportDialogContent);

const PdfExport = ({ children }: { children?: React.ReactNode }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [loadingState, setLoadingState] = useState<ExportLoadingState>({
    isLoading: false,
    loadingText: "",
  });
  const t = useTranslations("pdfExport");

  const preloadDialog = useCallback(() => {
    void loadPdfExportDialogContent().catch(() => {});
  }, []);

  const handleLoadingChange = useCallback((next: ExportLoadingState) => {
    setLoadingState((prev) =>
      prev.isLoading === next.isLoading && prev.loadingText === next.loadingText
        ? prev
        : next
    );
  }, []);

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(val) => {
        if (loadingState.isLoading) return;
        setIsOpen(val);
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("resume-export-dialog-change", {
              detail: { open: val },
            })
          );
        }
      }}
    >
      <DialogTrigger asChild onPointerEnter={preloadDialog} onFocus={preloadDialog}>
        {children ? (
          children
        ) : (
          <Button
            className="px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 transition-all hover:shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={loadingState.isLoading}
          >
            {loadingState.isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{loadingState.loadingText}</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>{t("button.export")}</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-60 ml-0.5" />
              </>
            )}
          </Button>
        )}
      </DialogTrigger>

      {isOpen && (
        <DialogContent className="max-w-4xl gap-0 p-0 sm:rounded-[2rem] border border-border/60 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.1)] bg-background overflow-hidden">
          <Suspense
            fallback={
              <div className="p-8 space-y-5">
                <div className="skeleton-shimmer h-8 w-44 rounded-md bg-secondary" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <div
                      key={index}
                      className="skeleton-shimmer h-32 rounded-3xl bg-secondary/70"
                    />
                  ))}
                </div>
              </div>
            }
          >
            <LazyPdfExportDialogContent onLoadingChange={handleLoadingChange} />
          </Suspense>
        </DialogContent>
      )}
    </Dialog>
  );
};

export default PdfExport;
