import React, { useState, useMemo, useCallback } from "react";
import { motion } from "framer-motion";
import { useTranslations } from "@/i18n/compat/client";

import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { useAIConfiguration } from "@/hooks/useAIConfiguration";
import { loadRichTextEditor } from "@/lib/loadRichTextEditor";
import { RichEditorSkeleton } from "@/components/skeletons/WorkbenchSkeleton";

const loadUnifiedDateInput = () =>
  import("../ui/unified-date-input").then((mod) => ({
    default: mod.UnifiedDateInput,
  }));
const loadUnifiedDateRangeInput = () =>
  import("../ui/unified-date-range-input").then((mod) => ({
    default: mod.UnifiedDateRangeInput,
  }));

const UnifiedDateInput = React.lazy(loadUnifiedDateInput);
const UnifiedDateRangeInput = React.lazy(loadUnifiedDateRangeInput);
const AIPolishDialog = React.lazy(
  () => import("../shared/ai/AIPolishDialog")
);

export function preloadDateInputs() {
  void loadUnifiedDateInput().catch(() => {});
  void loadUnifiedDateRangeInput().catch(() => {});
}

export { preloadRichTextEditor } from "@/lib/loadRichTextEditor";

// Encapsulate React.lazy + ErrorBoundary so retrying creates a brand-new lazy
// wrapper (React permanently caches a rejected React.lazy instance).
class RichEditorSlot extends React.Component<
  {
    fallbackMessage: string;
    retryLabel: string;
    content: string;
    onChange: (value: string) => void;
    placeholder?: string;
    onPolish: () => void;
  },
  {
    hasError: boolean;
    Editor: React.LazyExoticComponent<
      Awaited<ReturnType<typeof loadRichTextEditor>>["default"]
    >;
  }
> {
  state = {
    hasError: false,
    Editor: React.lazy(loadRichTextEditor),
  };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  handleRetry = () => {
    // Browsers cache rejected static ESM dynamic imports in the module map for the
    // lifetime of the document, so a full reload is required to re-fetch the chunk.
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="min-h-[160px] rounded-lg border border-border bg-card/50 p-4 flex flex-col items-center justify-center gap-3 text-center text-sm text-muted-foreground"
        >
          <p>{this.props.fallbackMessage}</p>
          <Button type="button" variant="outline" size="sm" onClick={this.handleRetry}>
            {this.props.retryLabel}
          </Button>
        </div>
      );
    }

    const { Editor } = this.state;
    return (
      <React.Suspense fallback={<RichEditorSkeleton />}>
        <Editor
          content={this.props.content}
          onChange={this.props.onChange}
          placeholder={this.props.placeholder}
          onPolish={this.props.onPolish}
        />
      </React.Suspense>
    );
  }
}

interface FieldProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "textarea" | "date" | "editor" | "date-range";
  placeholder?: string;
  required?: boolean;
  className?: string;
  showPresentSwitch?: boolean;
}

const Field = ({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  required,
  className,
  showPresentSwitch,
}: FieldProps) => {
  const [showPolishDialog, setShowPolishDialog] = useState(false);
  const { checkConfiguration } = useAIConfiguration();
  const t = useTranslations();

  const handlePolish = useCallback(() => {
    if (checkConfiguration()) {
      setShowPolishDialog(true);
    }
  }, [checkConfiguration]);

  const isPresentValue = useMemo(() => {
    return (
      value === t("field.toPresent") ||
      value.endsWith(` - ${t("field.toPresent")}`)
    );
  }, [value, t]);

  const handlePresentToggle = (checked: boolean) => {
    if (type === "date") {
      onChange(checked ? t("field.toPresent") : "");
    } else if (type === "date-range") {
      const [start] = value.split(" - ");
      onChange(
        checked
          ? [start, t("field.toPresent")].filter(Boolean).join(" - ")
          : start || ""
      );
    }
  };

  const renderLabel = () => {
    if (!label) return null;
    return (
      <div className="flex items-center justify-between mb-1.5 font-medium">
        <span className="text-sm text-foreground">{label}</span>
        {showPresentSwitch && (
          <div className="flex items-center gap-2">
            <Switch
              checked={isPresentValue}
              onCheckedChange={handlePresentToggle}
            />
            <span className="text-xs text-muted-foreground">
              {t("field.toPresent")}
            </span>
          </div>
        )}
      </div>
    );
  };

  const inputStyles = cn(
    "block w-full rounded-md border-0 py-1.5 px-3",
    "text-foreground bg-background",
    "shadow-sm ring-1 ring-inset ring-input",
    "placeholder:text-muted-foreground",
    "focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary",
    "sm:text-sm sm:leading-6",
    className
  );

  if (type === "date") {
    return (
      <div className="block">
        {renderLabel()}
        <React.Suspense
          fallback={<div className="skeleton-shimmer h-9 w-full rounded-md bg-secondary/70" />}
        >
          <UnifiedDateInput
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            isRequired={required}
            className={className}
          />
        </React.Suspense>
      </div>
    );
  }

  if (type === "date-range") {
    return (
      <div className="block">
        {renderLabel()}
        <React.Suspense
          fallback={<div className="skeleton-shimmer h-9 w-full rounded-md bg-secondary/70" />}
        >
          <UnifiedDateRangeInput
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            className={className}
          />
        </React.Suspense>
      </div>
    );
  }

  if (type === "textarea") {
    return (
      <label className="block">
        {renderLabel()}
        <motion.textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={inputStyles}
          required={required}
          rows={4}
          whileHover={{ scale: 1.005 }}
          whileTap={{ scale: 0.995 }}
        />
      </label>
    );
  }

  if (type === "editor") {
    return (
      <motion.div className="block">
        {renderLabel()}
        <div className="mt-1.5">
          <RichEditorSlot
            fallbackMessage={t("common.editorLoadFailed")}
            retryLabel={t("common.reloadEditor")}
            content={value || ""}
            onChange={onChange}
            placeholder={placeholder}
            onPolish={handlePolish}
          />
        </div>

        {showPolishDialog && (
          <React.Suspense fallback={null}>
            <AIPolishDialog
              open={showPolishDialog}
              onOpenChange={setShowPolishDialog}
              content={value || ""}
              onApply={(content) => {
                onChange(content);
              }}
            />
          </React.Suspense>
        )}
      </motion.div>
    );
  }

  return (
    <label className="block">
      {renderLabel()}
      <motion.input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={inputStyles}
        required={required}
        whileHover={{ scale: 1.005 }}
        whileTap={{ scale: 0.995 }}
      />
    </label>
  );
};

export default React.memo(Field);
