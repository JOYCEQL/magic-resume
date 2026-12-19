import { useId } from "react";
import { useTranslations } from "@/i18n/compat/client";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { PublicationLayout } from "@/types/resume";

interface PublicationLayoutSelectorProps {
  layout: PublicationLayout;
  groupByStatus: boolean;
  onLayoutChange: (layout: PublicationLayout) => void;
  onGroupByStatusChange: (groupByStatus: boolean) => void;
}

const LAYOUT_OPTIONS: { value: PublicationLayout; icon: JSX.Element }[] = [
  {
    value: "stacked",
    icon: (
      <svg viewBox="0 0 44 28" fill="none" className="h-6 w-9 shrink-0" aria-hidden="true">
        <rect x="2" y="3" width="26" height="3.2" rx="1" className="fill-current" />
        <rect x="33" y="3.5" width="9" height="2.2" rx="1" className="fill-current opacity-45" />
        <rect x="2" y="9" width="20" height="2" rx="1" className="fill-current opacity-65" />
        <rect x="2" y="13.5" width="32" height="2" rx="1" className="fill-current opacity-40" />
        <rect x="2" y="18" width="16" height="2" rx="1" className="fill-current opacity-30" />
      </svg>
    ),
  },
  {
    value: "compact",
    icon: (
      <svg viewBox="0 0 44 28" fill="none" className="h-6 w-9 shrink-0" aria-hidden="true">
        <rect x="2" y="4" width="3" height="2.4" rx="0.8" className="fill-current opacity-70" />
        <rect x="7" y="4" width="35" height="2.4" rx="1" className="fill-current" />
        <rect x="7" y="8.5" width="29" height="2.2" rx="1" className="fill-current opacity-55" />
        <rect x="2" y="16" width="3" height="2.4" rx="0.8" className="fill-current opacity-70" />
        <rect x="7" y="16" width="33" height="2.4" rx="1" className="fill-current" />
        <rect x="7" y="20.5" width="24" height="2.2" rx="1" className="fill-current opacity-55" />
      </svg>
    ),
  },
];

export default function PublicationLayoutSelector({
  layout,
  groupByStatus,
  onLayoutChange,
  onGroupByStatusChange,
}: PublicationLayoutSelectorProps) {
  const t = useTranslations("workbench.publicationsPanel.layout");
  const groupSwitchId = useId();

  return (
    <div className="rounded-lg border border-border bg-card p-3 space-y-3">
      <div className="space-y-2">
        <div className="text-xs font-medium text-muted-foreground">{t("title")}</div>
        <div role="radiogroup" aria-label={t("title")} className="grid grid-cols-2 gap-2">
          {LAYOUT_OPTIONS.map((option) => {
            const active = layout === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onLayoutChange(option.value)}
                className={cn(
                  "flex items-center gap-2.5 rounded-md border px-2.5 py-2 text-left transition-all cursor-pointer",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "border-primary bg-primary/5 text-primary shadow-xs"
                    : "border-border/80 bg-background text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                )}
              >
                {option.icon}
                <span className="min-w-0 flex-1">
                  <span className={cn("block truncate text-xs font-medium", active ? "text-foreground" : "text-foreground/90")}>
                    {t(`${option.value}.label`)}
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                    {t(`${option.value}.hint`)}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-border/70 pt-2.5">
        <label htmlFor={groupSwitchId} className="min-w-0 cursor-pointer">
          <span className="block text-xs font-medium text-foreground">{t("groupByStatus")}</span>
          <span className="block text-[11px] text-muted-foreground">{t("groupByStatusHint")}</span>
        </label>
        <Switch
          id={groupSwitchId}
          checked={groupByStatus}
          onCheckedChange={onGroupByStatusChange}
        />
      </div>
    </div>
  );
}
