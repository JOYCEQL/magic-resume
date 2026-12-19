import React, { useCallback, useEffect, useState } from "react";
import { useTranslations } from "@/i18n/compat/client";
import {
  AlertCircle,
  ShieldCheck,
  ShieldAlert,
  Edit2,
  Undo2,
  Redo2,
  RefreshCw,
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { useRouter } from "@/lib/navigation";
import { Input } from "@/components/ui/input";
import PdfExport from "../shared/PdfExport";
import {
  cancelPendingResumeSync,
  hasPendingResumeSync,
  useResumeStore,
} from "@/store/useResumeStore";
import { useGrammarStore } from "@/store/useGrammarStore";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { getFileHandle, getConfig } from "@/utils/fileSystem";
import { checkResumeFileChanged, primeResumeFileVersion, reloadResumeFromFile } from "@/utils/resumeFileSync";
import ConfirmDialog from "../shared/ConfirmDialog";

const LazyGrammarCheckDrawer = React.lazy(() =>
  import("./grammar/GrammarCheckDrawer").then((mod) => ({
    default: mod.GrammarCheckDrawer,
  }))
);

interface EditorHeaderProps {
  isMobile?: boolean;
}

export function EditorHeader({ isMobile }: EditorHeaderProps) {
  const resumeId = useResumeStore((state) => state.activeResume?.id);
  const resumeTitle = useResumeStore((state) => state.activeResume?.title);
  const updateResumeTitle = useResumeStore((state) => state.updateResumeTitle);
  const undo = useResumeStore((state) => state.undo);
  const redo = useResumeStore((state) => state.redo);
  const hasUndo = useResumeStore((state) =>
    Boolean(
      state.activeResumeId &&
        (state.history[state.activeResumeId]?.length ?? 0) > 0
    )
  );
  const hasRedo = useResumeStore((state) =>
    Boolean(
      state.activeResumeId &&
        (state.future[state.activeResumeId]?.length ?? 0) > 0
    )
  );
  const errorCount = useGrammarStore((state) => state.errors.length);
  const updateResumeFromFile = useResumeStore(
    (state) => state.updateResumeFromFile
  );
  const [grammarDrawerMounted, setGrammarDrawerMounted] = useState(false);
  const router = useRouter();
  const t = useTranslations();
  const undoLabel = t("richEditor.undo");
  const redoLabel = t("richEditor.redo");

  useEffect(() => {
    if (errorCount > 0) {
      setGrammarDrawerMounted(true);
    }
  }, [errorCount]);

  useEffect(() => {
    const handleOpenDrawer = () => setGrammarDrawerMounted(true);
    document.addEventListener("open-grammar-drawer", handleOpenDrawer);
    return () => {
      document.removeEventListener("open-grammar-drawer", handleOpenDrawer);
    };
  }, []);

  const [backupConfigured, setBackupConfigured] = useState<boolean | null>(null);
  const [backupPath, setBackupPath] = useState<string>("");
  const [isReloading, setIsReloading] = useState(false);
  const [reloadConfirmMode, setReloadConfirmMode] = useState<"default" | "unsaved" | null>(null);

  const performReload = useCallback(async () => {
    const currentResume = useResumeStore.getState().activeResume;
    if (!currentResume) return;

    setIsReloading(true);
    cancelPendingResumeSync(currentResume.id);
    try {
      const result = await reloadResumeFromFile(
        currentResume,
        updateResumeFromFile,
        { getCurrentResume: (id) => useResumeStore.getState().resumes[id] }
      );
      if (result.status === "updated") {
        toast.success(t("previewDock.reload.success"));
      } else if (result.status === "unchanged") {
        toast.info(t("previewDock.reload.unchanged"));
      } else {
        toast.error(t(`previewDock.reload.${result.status}`));
      }
    } finally {
      setIsReloading(false);
    }
  }, [t, updateResumeFromFile]);

  const requestReloadFromToolbar = useCallback(() => {
    const currentResume = useResumeStore.getState().activeResume;
    if (!currentResume || isReloading) return;
    setReloadConfirmMode(hasPendingResumeSync(currentResume.id) ? "unsaved" : "default");
  }, [isReloading]);

  const requestReloadFromToast = useCallback(() => {
    const currentResume = useResumeStore.getState().activeResume;
    if (!currentResume || isReloading) return;
    if (hasPendingResumeSync(currentResume.id)) {
      setReloadConfirmMode("unsaved");
      return;
    }
    void performReload();
  }, [isReloading, performReload]);

  useEffect(() => {
    if (!backupConfigured || !resumeId) return;

    const initialResume = useResumeStore.getState().activeResume;
    if (initialResume && initialResume.id === resumeId) {
      void primeResumeFileVersion(initialResume);
    }

    const checkForExternalChange = async () => {
      const currentResume = useResumeStore.getState().activeResume;
      if (
        !currentResume ||
        document.visibilityState !== "visible" ||
        hasPendingResumeSync(currentResume.id)
      ) return;

      if (await checkResumeFileChanged(currentResume)) {
        toast(t("previewDock.reload.changed"), {
          id: `resume-file-changed-${currentResume.id}`,
          action: {
            label: t("previewDock.reload.action"),
            onClick: requestReloadFromToast,
          },
        });
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") void checkForExternalChange();
    };
    window.addEventListener("focus", checkForExternalChange);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.removeEventListener("focus", checkForExternalChange);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [backupConfigured, resumeId, resumeTitle, requestReloadFromToast, t]);

  useEffect(() => {
    const checkBackup = async () => {
      try {
        const handle = await getFileHandle("syncDirectory");
        const path = await getConfig("syncDirectoryPath");
        setBackupConfigured(!!handle);
        setBackupPath(path || "");
      } catch {
        setBackupConfigured(false);
      }
    };
    checkBackup();
  }, []);

  useEffect(() => {
    const isEditableTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) {
        return false;
      }

      return (
        target.isContentEditable ||
        target.closest("[contenteditable='true']") ||
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement
      );
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      const isModifierPressed = event.metaKey || event.ctrlKey;
      if (!isModifierPressed || isEditableTarget(event.target)) {
        return;
      }

      const key = event.key.toLowerCase();
      if (key === "z" && !event.shiftKey) {
        event.preventDefault();
        undo();
        return;
      }

      if (key === "y" || (key === "z" && event.shiftKey)) {
        event.preventDefault();
        redo();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [undo, redo]);

  return (
    <>
    <motion.header
      className="sticky top-0 z-10 h-16 shrink-0 border-b bg-background"
      initial={{ y: -100 }}
      animate={{ y: 0 }}
    >
      <div className="flex items-center justify-between px-6 h-full pr-2">
        <div className="flex items-center space-x-4 scrollbar-hide">
          <motion.div
            className="flex items-center space-x-2 shrink-0 cursor-pointer"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => {
              router.push("/app/dashboard/resumes");
            }}
          >
            <span className="text-lg font-semibold">{t("common.title")}</span>
          </motion.div>

          <span className="text-muted-foreground/30 hidden md:inline-block font-light">/</span>

          <div className="relative hidden md:flex items-center group">
            <Input
              key={resumeId || "resume-title"}
              defaultValue={resumeTitle || ""}
              onBlur={(e) => {
                updateResumeTitle(e.target.value || "未命名简历");
              }}
              className="w-56 text-sm h-8 bg-muted/30 border-transparent hover:bg-muted/60 focus:bg-background transition-colors px-2.5 py-1 pr-8 shadow-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:border-border rounded-md font-medium text-foreground/90 hover:text-foreground"
              placeholder="简历名称"
            />
            <Edit2 className="w-3.5 h-3.5 absolute right-2.5 text-muted-foreground/40 pointer-events-none transition-colors group-hover:text-muted-foreground/80" />
          </div>

          {/* Backup Status Badge */}
          {backupConfigured !== null && (
            <TooltipProvider delayDuration={100}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <motion.div
                    className={`
                      hidden md:flex items-center gap-1.5 px-2 py-1 rounded-md cursor-pointer
                      text-xs font-medium transition-colors ml-2
                      ${backupConfigured
                        ? "text-emerald-600/80 hover:bg-emerald-100/50 dark:text-emerald-500/80 dark:hover:bg-emerald-900/30"
                        : "text-amber-600/80 hover:bg-amber-100/50 dark:text-amber-500/80 dark:hover:bg-amber-900/30"
                      }
                    `}
                    initial={{ opacity: 0, x: -5 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3, duration: 0.3 }}
                    onClick={() => router.push("/app/dashboard/settings")}
                  >
                    {backupConfigured ? (
                      <>
                        <ShieldCheck className="w-4 h-4" />
                        <span>{t("previewDock.backup.configured")}</span>
                      </>
                    ) : (
                      <>
                        <motion.div
                          animate={{ scale: [1, 1.15, 1] }}
                          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                          className="relative"
                        >
                          <ShieldAlert className="w-4 h-4" />
                          <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-amber-500" />
                        </motion.div>
                        <span>{t("previewDock.backup.notConfigured")}</span>
                      </>
                    )}
                  </motion.div>
                </TooltipTrigger>
                <TooltipContent side="bottom" sideOffset={8} className="max-w-[240px]">
                  {backupConfigured ? (
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs font-medium">{t("previewDock.backup.configured")}</span>
                      <span className="text-[10px] text-muted-foreground truncate">{backupPath}</span>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs font-medium">{t("previewDock.backup.notConfigured")}</span>
                      <span className="text-[10px] text-muted-foreground">{t("previewDock.backup.clickToConfigure")}</span>
                    </div>
                  )}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>

        <div className="flex items-center space-x-3">
          {backupConfigured && (
            <TooltipProvider delayDuration={100}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={requestReloadFromToolbar}
                    disabled={!resumeId || isReloading}
                    aria-label={t("previewDock.reload.action")}
                  >
                    <RefreshCw className={`h-4 w-4 ${isReloading ? "animate-spin" : ""}`} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">{t("previewDock.reload.tooltip")}</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
          <div className="hidden md:flex items-center gap-1">
            <TooltipProvider delayDuration={100}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={undo}
                    disabled={!hasUndo}
                    aria-label={undoLabel}
                  >
                    <Undo2 className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">{undoLabel}</TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <TooltipProvider delayDuration={100}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={redo}
                    disabled={!hasRedo}
                    aria-label={redoLabel}
                  >
                    <Redo2 className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">{redoLabel}</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          {grammarDrawerMounted && (
            <React.Suspense fallback={null}>
              <LazyGrammarCheckDrawer />
            </React.Suspense>
          )}
          {errorCount > 0 && (
             <div 
                className="flex items-center space-x-1 cursor-pointer animate-pulse"
                onClick={() => document.dispatchEvent(new CustomEvent('open-grammar-drawer'))}
             >
                  <AlertCircle className="w-4 h-4 text-red-500" />
                  <span className="text-sm text-red-500">
                    {t("grammarCheck.found_issues", { count: errorCount })}
                  </span>
             </div>
          )}

          <div className="md:flex items-center ">
            <PdfExport />
          </div>
        </div>
      </div>
    </motion.header>
    <ConfirmDialog
      open={reloadConfirmMode !== null}
      onOpenChange={(open) => {
        if (!open) setReloadConfirmMode(null);
      }}
      title={t(
        reloadConfirmMode === "unsaved"
          ? "previewDock.reload.unsavedConfirmTitle"
          : "previewDock.reload.confirmTitle"
      )}
      description={t(
        reloadConfirmMode === "unsaved"
          ? "previewDock.reload.unsavedConfirmDescription"
          : "previewDock.reload.confirmDescription"
      )}
      cancelLabel={t("common.cancel")}
      confirmLabel={t("previewDock.reload.confirm")}
      destructive={reloadConfirmMode === "unsaved"}
      onConfirm={() => {
        setReloadConfirmMode(null);
        void performReload();
      }}
    />
    </>
  );
}
