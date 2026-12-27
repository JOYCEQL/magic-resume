
import React, { useState, useEffect, useLayoutEffect, useCallback, useRef, memo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, Edit2, Menu, PanelLeft, Minimize2 } from "lucide-react";
import { EditorHeader } from "@/components/editor/EditorHeader";
import { SidePanel } from "@/components/editor/SidePanel";
import { EditPanel } from "@/components/editor/EditPanel";
import PreviewPanel from "@/components/preview";
import PreviewDock from "@/components/preview/PreviewDock";
import { PanelResizeHandle } from "react-resizable-panels";

const LazyMobileWorkbench = React.lazy(() =>
  import("@/components/mobile/MobileWorkbench").then((mod) => ({
    default: mod.MobileWorkbench,
  }))
);
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const LAYOUT_CONFIG = {
  DEFAULT: [20, 32, 48],
  SIDE_COLLAPSED: [50, 50],
  EDIT_FOCUSED: [20, 80],
  PREVIEW_FOCUSED: [20, 80],
};

const DragHandle = ({ show = true }) => {
  if (!show) return null;

  return (
    <PanelResizeHandle className="relative flex w-px items-center justify-center outline-none group cursor-col-resize">
      {/* 垂直分割线 - 最底层 */}
      <div
        className={cn(
          "absolute inset-y-0 left-1/2 z-0 w-[1px] -translate-x-1/2 bg-border",
          "transition-colors duration-200",
          "group-hover:bg-primary/40 group-active:bg-primary/60 data-[resize-handle-state=drag]:bg-primary/60"
        )}
      />
      {/* 扩大拖拽区域热区 */}
      <div className="absolute inset-y-0 left-1/2 z-10 w-5 -translate-x-1/2 bg-transparent" />
      {/* 小椭圆胶囊 - 适当加宽 (w-2: 8px) 以便更加显眼 */}
      <div
        className={cn(
          "absolute top-1/2 left-1/2 z-20 h-7 w-2 -translate-x-1/2 -translate-y-1/2",
          "rounded-full border border-border/80 bg-white dark:bg-card shadow-sm", // 强制实体背景
          "transition-all duration-200",
          "group-hover:border-primary/50 group-hover:scale-110",
          "group-active:border-primary group-active:scale-105"
        )}
      />
    </PanelResizeHandle>
  );
};

const LayoutControls = memo(
  ({
    sidePanelCollapsed,
    editPanelCollapsed,
    previewPanelCollapsed,
    toggleSidePanel,
    toggleEditPanel,
    togglePreviewPanel,
  }: {
    sidePanelCollapsed: boolean;
    editPanelCollapsed: boolean;
    previewPanelCollapsed: boolean;
    toggleSidePanel: () => void;
    toggleEditPanel: () => void;
    togglePreviewPanel: () => void;
  }) => (
    <div
      className={cn(
        "absolute bottom-6 left-1/2 -translate-x-1/2",
        "flex items-center gap-2 z-10 p-2 rounded-full",
        "flex items-center gap-2 z-10 p-2 rounded-full",
        "bg-background/80 border border-border",
        "backdrop-blur-sm shadow-lg"
      )}
    >
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant={sidePanelCollapsed ? "secondary" : "ghost"}
              size="icon"
              className="h-9 w-9 rounded-full"
              onClick={toggleSidePanel}
            >
              <PanelLeft className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p className="text-xs">
              {sidePanelCollapsed ? "展开侧边栏" : "收起侧边栏"}
            </p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <div className={cn("h-5 w-px mx-1", "bg-border")} />

      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant={editPanelCollapsed ? "secondary" : "ghost"}
              size="icon"
              className="h-9 w-9 rounded-full"
              onClick={toggleEditPanel}
            >
              {editPanelCollapsed ? (
                <Edit2 className="h-4 w-4" />
              ) : (
                <Minimize2 className="h-4 w-4" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p className="text-xs">
              {editPanelCollapsed ? "展开编辑面板" : "收起编辑面板"}
            </p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant={previewPanelCollapsed ? "secondary" : "ghost"}
              size="icon"
              className="h-9 w-9 rounded-full"
              onClick={togglePreviewPanel}
            >
              {previewPanelCollapsed ? (
                <Eye className="h-4 w-4" />
              ) : (
                <Minimize2 className="h-4 w-4" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p className="text-xs">
              {previewPanelCollapsed ? "展开预览面板" : "收起预览面板"}
            </p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  )
);

LayoutControls.displayName = "LayoutControls";

export const runtime = "edge";

export default function Home() {
  const [sidePanelCollapsed, setSidePanelCollapsed] = useState(false);
  const [editPanelCollapsed, setEditPanelCollapsed] = useState(false);
  const [previewPanelCollapsed, setPreviewPanelCollapsed] = useState(false);
  const [panelSizes, setPanelSizes] = useState<number[]>(LAYOUT_CONFIG.DEFAULT);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(min-width: 768px)").matches
      : true
  );
  const mainRef = useRef<HTMLElement>(null);
  const pendingFocusRef = useRef<{
    kind: "input" | "tiptap";
    index: number;
    selectionStart: number | null;
    selectionEnd: number | null;
  } | null>(null);

  const resumeContentRef = React.useRef<HTMLDivElement>(null);

  const toggleSidePanel = useCallback(() => {
    setSidePanelCollapsed((prev) => !prev);
  }, []);

  const toggleEditPanel = useCallback(() => {
    setEditPanelCollapsed((prev) => !prev);
  }, []);

  const togglePreviewPanel = useCallback(() => {
    setPreviewPanelCollapsed((prev) => !prev);
  }, []);

  const updateLayout = useCallback((sizes: number[]) => {
    setPanelSizes(sizes);
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 768px)");
    const syncViewportLayout = () => {
      const nextIsDesktop = mediaQuery.matches;
      setIsDesktop((prevIsDesktop) => {
        if (prevIsDesktop === nextIsDesktop) {
          return prevIsDesktop;
        }
        const mainEl = mainRef.current;
        const activeEl = document.activeElement as HTMLElement | null;
        if (mainEl && activeEl && mainEl.contains(activeEl)) {
          if (
            activeEl instanceof HTMLInputElement ||
            activeEl instanceof HTMLTextAreaElement
          ) {
            const inputs = Array.from(
              mainEl.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
                "input, textarea"
              )
            );
            const idx = inputs.indexOf(activeEl);
            if (idx >= 0) {
              pendingFocusRef.current = {
                kind: "input",
                index: idx,
                selectionStart: activeEl.selectionStart,
                selectionEnd: activeEl.selectionEnd,
              };
            }
          } else if (activeEl.matches('.tiptap[contenteditable="true"]')) {
            const editors = Array.from(
              mainEl.querySelectorAll<HTMLElement>(
                '.tiptap[contenteditable="true"]'
              )
            );
            const idx = editors.indexOf(activeEl);
            if (idx >= 0) {
              pendingFocusRef.current = {
                kind: "tiptap",
                index: idx,
                selectionStart: null,
                selectionEnd: null,
              };
            }
          }
        }
        return nextIsDesktop;
      });
    };

    syncViewportLayout();
    mediaQuery.addEventListener("change", syncViewportLayout);
    window.addEventListener("resize", syncViewportLayout);
    return () => {
      mediaQuery.removeEventListener("change", syncViewportLayout);
      window.removeEventListener("resize", syncViewportLayout);
    };
  }, []);

  useLayoutEffect(() => {
    const pending = pendingFocusRef.current;
    if (!pending || !mainRef.current) return;
    pendingFocusRef.current = null;

    if (pending.kind === "input") {
      const inputs = Array.from(
        mainRef.current.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
          "input, textarea"
        )
      );
      const target = inputs[pending.index];
      if (target) {
        target.focus({ preventScroll: true });
        if (
          pending.selectionStart !== null &&
          pending.selectionEnd !== null &&
          typeof target.setSelectionRange === "function"
        ) {
          try {
            target.setSelectionRange(
              pending.selectionStart,
              pending.selectionEnd
            );
          } catch {
            // Some input types do not support selection ranges
          }
        }
      }
    } else if (pending.kind === "tiptap") {
      const editors = Array.from(
        mainRef.current.querySelectorAll<HTMLElement>(
          '.tiptap[contenteditable="true"]'
        )
      );
      const target = editors[pending.index] || editors[0];
      target?.focus({ preventScroll: true });
    }
  }, [isDesktop]);

  useEffect(() => {
    // 如果预览面板已经收起，则不需要自动收起侧边栏，因为空间足够
    if (previewPanelCollapsed) return;

    // 初始化检查屏幕宽度
    if (window.innerWidth < 1440) {
      setSidePanelCollapsed(true);
    }

    // 监听 resize
    const handleResize = () => {
      // 屏幕改变时，如果此时预览面板收起，也可以让侧边栏展开
      if (previewPanelCollapsed) return;

      if (window.innerWidth < 1440) {
        setSidePanelCollapsed(true);
      } else {
        setSidePanelCollapsed(false);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [previewPanelCollapsed]);

  useEffect(() => {
    document.body.classList.add("workbench-body-lock");
    return () => {
      document.body.classList.remove("workbench-body-lock");
    };
  }, []);

  useEffect(() => {
    let newSizes = [];

    // 侧边栏尺寸
    newSizes.push(sidePanelCollapsed ? 0 : 20);

    // 编辑区尺寸
    if (editPanelCollapsed) {
      newSizes.push(0);
    } else {
      if (sidePanelCollapsed) {
        newSizes.push(36);
      } else {
        if (previewPanelCollapsed) {
          newSizes.push(80);
        } else {
          newSizes.push(32);
        }
      }
    }

    // 预览区尺寸
    if (previewPanelCollapsed) {
      newSizes.push(0);
    } else {
      if (editPanelCollapsed && sidePanelCollapsed) {
        newSizes.push(100);
      } else {
        if (editPanelCollapsed) {
          newSizes.push(80);
        } else {
          // 如果侧边栏收起且编辑区展开，预览区占64，编辑区占36
          if (sidePanelCollapsed) {
            newSizes.push(64);
          } else {
            newSizes.push(48);
          }
        }
      }
    }

    // 确保总和为 100
    const total = newSizes.reduce((a, b) => a + b, 0);
    if (total < 100) {
      const lastNonZeroIndex = newSizes
        .map((size, index) => ({ size, index }))
        .filter(({ size }) => size > 0)
        .pop()?.index;

      if (lastNonZeroIndex !== undefined) {
        newSizes[lastNonZeroIndex] += 100 - total;
      }
    }
    updateLayout([...newSizes]);
  }, [sidePanelCollapsed, editPanelCollapsed, previewPanelCollapsed]);

  return (
    <main
      ref={mainRef}
      className={cn(
        "flex h-screen h-[100dvh] w-full flex-col overflow-hidden",
        "bg-background text-foreground"
      )}
    >
      <EditorHeader />
      {isDesktop ? (
        /* 桌面端布局 */
        <div className="relative hidden min-h-0 flex-1 w-full md:block">
          <div
            className={cn(
              "h-full transition-all duration-300",
              previewPanelCollapsed ? "w-[calc(100%-4rem)]" : "w-full"
            )}
          >
            <ResizablePanelGroup
              key={panelSizes?.join("-")}
              direction="horizontal"
              className={cn(
                "h-full",
                "border border-border bg-background"
              )}
            >
              {/* 侧边栏面板 */}
              {!sidePanelCollapsed && (
                <>
                  <ResizablePanel
                    id="side-panel"
                    order={1}
                    defaultSize={panelSizes?.[0]}
                    className="bg-background"
                  >
                    <div className="h-full overflow-y-auto">
                      <SidePanel />
                    </div>
                  </ResizablePanel>
                  <DragHandle />
                </>
              )}

              {/* 编辑面板 */}
              {!editPanelCollapsed && (
                <>
                  <ResizablePanel
                    id="edit-panel"
                    order={2}
                    defaultSize={panelSizes?.[1]}
                    className="bg-background"
                  >
                    <div className="h-full">
                      <EditPanel />
                    </div>
                  </ResizablePanel>
                  <DragHandle />
                </>
              )}
              {/* 预览面板 - 使用 CSS 隐藏而非条件渲染，确保导出时 #resume-preview 始终在 DOM 中 */}
              <ResizablePanel
                id="preview-panel"
                order={3}
                collapsible={false}
                defaultSize={panelSizes?.[2]}
                className={cn(
                  "bg-gray-100 dark:bg-background",
                  previewPanelCollapsed && "hidden"
                )}
              >
                <div
                  className="h-full overflow-y-auto"
                  data-preview-scroll-container="true"
                >
                  <PreviewPanel
                    sidePanelCollapsed={sidePanelCollapsed}
                    editPanelCollapsed={editPanelCollapsed}
                    previewPanelCollapsed={previewPanelCollapsed}
                    toggleSidePanel={toggleSidePanel}
                    toggleEditPanel={toggleEditPanel}
                    togglePreviewPanel={togglePreviewPanel}
                  />
                </div>
              </ResizablePanel>
            </ResizablePanelGroup>
          </div>

          <PreviewDock
            sidePanelCollapsed={sidePanelCollapsed}
            editPanelCollapsed={editPanelCollapsed}
            previewPanelCollapsed={previewPanelCollapsed}
            toggleSidePanel={toggleSidePanel}
            toggleEditPanel={toggleEditPanel}
            togglePreviewPanel={togglePreviewPanel}
            resumeContentRef={resumeContentRef}
          />
        </div>
      ) : (
        /* 移动端布局 */
        <div className="min-h-0 flex-1 md:hidden">
          <React.Suspense fallback={<div className="h-full w-full bg-background" />}>
            <LazyMobileWorkbench />
          </React.Suspense>
        </div>
      )}
    </main>
  );
}
