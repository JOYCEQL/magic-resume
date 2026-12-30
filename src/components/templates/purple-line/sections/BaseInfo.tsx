import { getResumePhotoSrc } from "@/lib/resumePhoto";
import React from "react";
import { motion } from "framer-motion";
import { getResumeIcon } from "../../shared/resumeIcons";
import { cn, formatDateString } from "@/lib/utils";
import { BasicInfo, getBorderRadiusValue, GlobalSettings } from "@/types/resume";
import { ResumeTemplate } from "@/types/template";
import SectionWrapper from "../../shared/SectionWrapper";
import { useTranslations, useLocale } from "@/i18n/compat/client";
import GithubContribution from "@/components/shared/GithubContribution";
import { getCustomFieldDisplayText, getCustomFieldHref, shouldShowCustomFieldLabelPrefix } from "@/lib/customField";

interface BaseInfoProps {
    basic: BasicInfo | undefined;
    globalSettings: GlobalSettings | undefined;
    template?: ResumeTemplate;
}

const BaseInfo = ({ basic = {} as BasicInfo, globalSettings, template }: BaseInfoProps) => {
    const t = useTranslations("workbench");
    const locale = useLocale();
    const useIconMode = globalSettings?.useIconMode ?? false;
    const layout = basic?.layout || "center";

    const getIcon = (iconName: string | undefined) => {
        const IconComponent = getResumeIcon(iconName);
        return IconComponent ? (
            <span className="inline-flex h-[1.5em] shrink-0 items-center">
                <IconComponent className="h-4 w-4 shrink-0" />
            </span>
        ) : null;
    };

    const getOrderedFields = React.useMemo(() => {
        if (!basic.fieldOrder) {
            return [{ key: "email", value: basic.email, icon: basic.icons?.email || "Mail", label: "电子邮箱", visible: true, custom: false }]
                .filter((item) => Boolean(item.value && item.visible));
        }
        return basic.fieldOrder
            .filter((field) => field.visible !== false && field.key !== "name" && field.key !== "title")
            .map((field) => ({
                key: field.key, value: field.key === "birthDate" && basic[field.key] ? formatDateString(basic[field.key] as string, locale, globalSettings?.dateFormat) : (basic[field.key] as string),
                icon: basic.icons?.[field.key] || "User", label: field.label, visible: field.visible, custom: field.custom,
            }))
            .filter((item) => Boolean(item.value));
    }, [basic, locale, globalSettings?.dateFormat]);

    const allFields = [
        ...getOrderedFields,
        ...(basic.customFields?.filter((field) => field.visible !== false && Boolean(getCustomFieldDisplayText(field))).map((field) => ({
            key: field.id, value: getCustomFieldDisplayText(field), icon: field.icon, label: field.label, visible: true, custom: true, displayLabel: field.displayLabel, href: getCustomFieldHref(field),
        })) || []),
    ];

    const nameField = basic.fieldOrder?.find((f) => f.key === "name") || { key: "name", label: "姓名", visible: true };
    const titleField = basic.fieldOrder?.find((f) => f.key === "title") || { key: "title", label: "职位", visible: true };

    const photoWidth = basic.photoConfig?.width || 100;
    const showPhoto = Boolean(basic.photo && basic.photoConfig?.visible);
    const photoOnLeft = layout === "right";

    const alignment = {
        left: { text: "text-left", fields: "justify-start" },
        right: { text: "text-right", fields: "justify-end" },
        center: { text: "text-center", fields: "justify-center" },
    };
    const styles = alignment[layout as keyof typeof alignment] || alignment.center;

    // Centered headers reserve the photo width on both sides so the name stays on the page axis.
    const gridTemplateColumns = !showPhoto
        ? "minmax(0, 1fr)"
        : layout === "left"
            ? `minmax(0, 1fr) ${photoWidth}px`
            : photoOnLeft
                ? `${photoWidth}px minmax(0, 1fr)`
                : `${photoWidth}px minmax(0, 1fr) ${photoWidth}px`;

    const photo = showPhoto && (
        <motion.div layout="position" className={cn("row-start-1", photoOnLeft ? "col-start-1" : "col-end-[-1]")}>
            <div style={{ width: `${photoWidth}px`, height: `${basic.photoConfig?.height || 100}px`, borderRadius: getBorderRadiusValue(basic.photoConfig || { borderRadius: "none", customBorderRadius: 0 }), overflow: "hidden" }}>
                <img src={getResumePhotoSrc(basic.photo)} alt={`${basic.name}'s photo`} className="w-full h-full object-cover" />
            </div>
        </motion.div>
    );

    return (
        <SectionWrapper sectionId="basic">
            <div className="grid items-center gap-x-4" style={{ gridTemplateColumns }}>
                {photo}
                <div className={cn("row-start-1 flex min-w-0 flex-col gap-2", styles.text, showPhoto && layout !== "left" && "col-start-2")}>
                    <div className="min-w-0">
                        {nameField.visible !== false && basic[nameField.key] && (
                            <motion.h1 layout="position" className="font-bold [overflow-wrap:anywhere]" style={{ fontSize: "22px" }}>{basic[nameField.key] as string}</motion.h1>
                        )}
                        {titleField.visible !== false && basic[titleField.key] && (
                            <motion.h2 layout="position" className="[overflow-wrap:anywhere]" style={{ fontSize: "18px" }}>{basic[titleField.key] as string}</motion.h2>
                        )}
                    </div>
                    <motion.div layout="position" className={cn("flex min-w-0 flex-wrap gap-x-4 gap-y-1", styles.fields)} style={{ fontSize: `${globalSettings?.baseFontSize || 14}px`, lineHeight: 1.5, color: template?.colorScheme.text }}>
                        {allFields.map((item) => {
                            const customFieldHref = item.custom && "href" in item && typeof item.href === "string" ? item.href : null;

                            return (
                            <motion.div key={item.key} className="flex min-w-0 items-start text-baseFont">
                                {useIconMode ? (
                                    <div className="flex min-w-0 items-start gap-1">
                                        {getIcon(item.icon)}
                                        {item.key === "email" ? <a href={`mailto:${item.value}`} className={cn("min-w-0 [overflow-wrap:anywhere]", basic.emailUnderline ? "underline" : "no-underline")}>{item.value}</a> : customFieldHref ? <a href={customFieldHref} target="_blank" rel="noopener noreferrer" className="min-w-0 underline [overflow-wrap:anywhere]">{item.value}</a> : <span className="min-w-0 [overflow-wrap:anywhere]">{item.value}</span>}
                                    </div>
                                ) : (
                                    <div className="flex min-w-0 items-start gap-2">
                                        {!item.custom && <span className="shrink-0">{t(`basicPanel.basicFields.${item.key}`)}:</span>}
                                        {item.custom && shouldShowCustomFieldLabelPrefix(item) && <span className="shrink-0">{item.label}:</span>}
                                        {customFieldHref ? <a href={customFieldHref} target="_blank" rel="noopener noreferrer" className="min-w-0 underline [overflow-wrap:anywhere]" suppressHydrationWarning>{item.value}</a> : <span className={cn("min-w-0 [overflow-wrap:anywhere]", item.key === "email" && basic.emailUnderline && "underline")} suppressHydrationWarning>{item.value}</span>}
                                    </div>
                                )}
                            </motion.div>
                        )})}
                    </motion.div>
                </div>
            </div>
            {basic.githubContributionsVisible && (
                <GithubContribution className="mt-2" githubKey={basic.githubKey} username={basic.githubUseName} />
            )}
        </SectionWrapper>
    );
};

export default React.memo(BaseInfo);
