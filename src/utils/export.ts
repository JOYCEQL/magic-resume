import { toast } from "sonner";
import type { jsPDF as JsPDF } from "jspdf";
import { PDF_EXPORT_CONFIG } from "@/config";
import { getFontFaceCss, normalizeFontFamily } from "@/utils/fonts";
import { cloneResumeForExport, waitForResumeAssets } from "@/utils/resumeLayout";
import { ResumeData } from "@/types/resume";
import { generateResumeMarkdown, ResumeMarkdownOptions } from "@/utils/markdown";

const INVALID_FILE_NAME_CHAR_REGEX = /[\\/:*?"<>|]/g;

const getSafeFileName = (title?: string) => {
  const normalized = (title || "resume")
    .trim()
    .replace(INVALID_FILE_NAME_CHAR_REGEX, "_")
    .replace(/\s+/g, " ");

  return normalized || "resume";
};

const downloadBlob = (blob: Blob, fileName: string) => {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  window.URL.revokeObjectURL(url);
};

const downloadTextFile = (content: string, fileName: string, mimeType: string) => {
  const blob = new Blob([content], { type: mimeType });
  downloadBlob(blob, fileName);
};

export const getOptimizedStyles = () => {
  const styleCache = new Map();
  const startTime = performance.now();

  const styles = Array.from(document.styleSheets)
    .map((sheet) => {
      try {
        return Array.from(sheet.cssRules)
          .filter((rule) => {
            const ruleText = rule.cssText;
            const normalizedRuleText = ruleText.toLowerCase();
            if (styleCache.has(ruleText)) return false;
            styleCache.set(ruleText, true);

            if (rule instanceof CSSFontFaceRule) return false;
            if (rule instanceof CSSImportRule) return false;
            if (normalizedRuleText.includes("fonts.googleapis.com")) return false;
            if (normalizedRuleText.includes("fonts.gstatic.com")) return false;
            if (ruleText.includes("@keyframes")) return false;
            if (ruleText.includes("animation")) return false;
            if (ruleText.includes("transition")) return false;
            if (ruleText.includes("hover")) return false;
            return true;
          })
          .map((rule) => rule.cssText)
          .join("\n");
      } catch (e) {
        console.warn("Style processing error:", e);
        return "";
      }
    })
    .join("\n");

  console.log(`Style processing took ${performance.now() - startTime}ms`);
  return styles;
};

const IMAGE_INLINE_TIMEOUT_MS = 8000;

const fetchImageBlobForExport = async (rawSrc: string): Promise<Blob | null> => {
  const tryFetchBlob = async (url: string): Promise<Blob | null> => {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(IMAGE_INLINE_TIMEOUT_MS)
    });
    if (!response.ok) return null;
    const contentType = response.headers.get("content-type") || "";
    if (contentType && !contentType.startsWith("image/") && !contentType.includes("octet-stream")) {
      return null;
    }
    const blob = await response.blob();
    return blob.size > 0 ? blob : null;
  };

  try {
    const directBlob = await tryFetchBlob(rawSrc);
    if (directBlob) return directBlob;
  } catch {
    // 直接请求失败（常见于跨域外链 CORS）时，下面回退走同源代理
  }

  try {
    const parsed = new URL(rawSrc, window.location.href);
    const isHttp = parsed.protocol === "http:" || parsed.protocol === "https:";
    const isSameOriginProxy =
      parsed.origin === window.location.origin &&
      parsed.pathname === "/api/proxy/image";
    if (!isHttp || isSameOriginProxy) {
      return null;
    }
    return await tryFetchBlob(`/api/proxy/image?url=${encodeURIComponent(parsed.href)}`);
  } catch {
    return null;
  }
};

export const optimizeImages = async (element: HTMLElement) => {
  const startTime = performance.now();
  const images = element.getElementsByTagName("img");

  const imagePromises = Array.from(images)
    .filter((img) => Boolean(img.src) && !img.src.startsWith("data:"))
    .map(async (img) => {
      try {
        const blob = await fetchImageBlobForExport(img.src);
        if (!blob) return;

        await new Promise<void>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            if (typeof reader.result === "string" && reader.result.startsWith("data:")) {
              img.src = reader.result;
            }
            resolve();
          };
          reader.onerror = () => resolve();
          reader.readAsDataURL(blob);
        });
      } catch (error) {
        console.error("Image conversion error:", error);
      }
    });

  await Promise.all(imagePromises);
  console.log(`Image processing took ${performance.now() - startTime}ms`);
};

export interface ExportToPdfOptions {
  elementId: string;
  title: string;
  pagePadding: number;
  fontFamily?: string;
  onStart?: () => void;
  onEnd?: () => void;
  successMessage?: string;
  errorMessage?: string;
}

const A4_WIDTH_MM = 210;
const PX_PER_MM = 96 / 25.4;
const LONG_PAGE_HEIGHT_BUFFER_MM = 2;
const LONG_PAGE_CAPTURE_BUFFER_PX = 8;
const LONG_PAGE_BOTTOM_SAFE_AREA_PX = 8;

const keepOnlyFirstPage = (pdf: JsPDF) => {
  const pdfWithPageControl = pdf as JsPDF & {
    getNumberOfPages?: () => number;
    deletePage?: (pageNumber: number) => void;
  };

  const totalPages = pdfWithPageControl.getNumberOfPages?.() ?? 1;
  if (totalPages <= 1 || !pdfWithPageControl.deletePage) {
    return;
  }

  for (let pageNumber = totalPages; pageNumber > 1; pageNumber -= 1) {
    pdfWithPageControl.deletePage(pageNumber);
  }
};

interface ExportResumeFileOptions {
  resume?: ResumeData | null;
  title?: string;
  onStart?: () => void;
  onEnd?: () => void;
  successMessage?: string;
  errorMessage?: string;
}

interface ExportResumeMarkdownOptions extends ExportResumeFileOptions {
  markdownOptions?: ResumeMarkdownOptions;
}

export const exportResumeAsJson = ({
  resume,
  title,
  onStart,
  onEnd,
  successMessage,
  errorMessage
}: ExportResumeFileOptions) => {
  onStart?.();

  try {
    if (!resume) {
      throw new Error("No active resume");
    }

    const json = JSON.stringify(resume, null, 2);
    const fileName = `${getSafeFileName(title || resume.title)}.json`;
    downloadTextFile(json, fileName, "application/json;charset=utf-8");
    if (successMessage) toast.success(successMessage);
  } catch (error) {
    console.error("JSON export error:", error);
    if (errorMessage) toast.error(errorMessage);
  } finally {
    onEnd?.();
  }
};

export const exportResumeAsMarkdown = ({
  resume,
  title,
  onStart,
  onEnd,
  successMessage,
  errorMessage,
  markdownOptions
}: ExportResumeMarkdownOptions) => {
  onStart?.();

  try {
    if (!resume) {
      throw new Error("No active resume");
    }

    const markdown = generateResumeMarkdown(resume, markdownOptions);
    const fileName = `${getSafeFileName(title || resume.title)}.md`;
    downloadTextFile(markdown, fileName, "text/markdown;charset=utf-8");
    if (successMessage) toast.success(successMessage);
  } catch (error) {
    console.error("Markdown export error:", error);
    if (errorMessage) toast.error(errorMessage);
  } finally {
    onEnd?.();
  }
};

const hidePageBreakLines = (element: HTMLElement) => {
  const pageBreakLines = element.querySelectorAll<HTMLElement>(".page-break-line");
  pageBreakLines.forEach((line) => {
    line.remove();
  });
};

const removeLongPageHeightConstraints = (element: HTMLElement) => {
  // 保留内层的最终宽度和缩放，不在长图导出时重新排版。
  element.style.setProperty("width", "100%", "important");

  const constrainedElements = element.querySelectorAll<HTMLElement>(".min-h-screen, .min-h-full, .editorial-print-container");
  constrainedElements.forEach((node) => {
    node.style.setProperty("height", "auto", "important");
    node.style.setProperty("min-height", "0", "important");
  });
};

const waitForImages = async (element: HTMLElement) => {
  const images = Array.from(element.getElementsByTagName("img"));
  await Promise.all(
    images
      .filter((img) => !img.complete)
      .map(
        (img) =>
          new Promise<void>((resolve) => {
            img.onload = () => resolve();
            img.onerror = () => resolve();
          })
      )
  );
};

const bakeObjectFitCoverImages = async (element: HTMLElement) => {
  const images = Array.from(element.getElementsByTagName("img"));

  await Promise.all(images.map(async (image) => {
    const style = window.getComputedStyle(image);
    if (style.objectFit !== "cover" || !image.naturalWidth || !image.naturalHeight) {
      return;
    }

    const rect = image.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const targetAspectRatio = rect.width / rect.height;
    const sourceAspectRatio = image.naturalWidth / image.naturalHeight;
    let sourceX = 0;
    let sourceY = 0;
    let sourceWidth = image.naturalWidth;
    let sourceHeight = image.naturalHeight;

    if (sourceAspectRatio > targetAspectRatio) {
      sourceWidth = image.naturalHeight * targetAspectRatio;
      sourceX = (image.naturalWidth - sourceWidth) / 2;
    } else if (sourceAspectRatio < targetAspectRatio) {
      sourceHeight = image.naturalWidth / targetAspectRatio;
      sourceY = (image.naturalHeight - sourceHeight) / 2;
    }

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(sourceWidth));
    canvas.height = Math.max(1, Math.round(sourceHeight));
    const context = canvas.getContext("2d");
    if (!context) return;

    context.drawImage(
      image,
      sourceX,
      sourceY,
      sourceWidth,
      sourceHeight,
      0,
      0,
      canvas.width,
      canvas.height
    );

    const bakedSource = canvas.toDataURL("image/png");
    await new Promise<void>((resolve) => {
      image.onload = () => resolve();
      image.onerror = () => resolve();
      image.src = bakedSource;
      image.style.setProperty("object-fit", "fill", "important");
      if (image.complete) resolve();
    });

    canvas.width = 0;
    canvas.height = 0;
  }));
};

interface LongPageCapture {
  container: HTMLDivElement;
  clonedElement: HTMLElement;
  contentWidthPx: number;
  contentHeightPx: number;
  pageHeightMm: number;
}

const prepareLongPageCapture = async ({
  elementId,
  pagePadding,
  fontFamily
}: Pick<ExportToPdfOptions, "elementId" | "pagePadding" | "fontFamily">): Promise<LongPageCapture> => {
  let container: HTMLDivElement | null = null;

  try {
    const pdfElement = document.querySelector<HTMLElement>(`#${elementId}`);
    if (!pdfElement) {
      throw new Error(`PDF element #${elementId} not found`);
    }

    const selectedFontFamily = normalizeFontFamily(fontFamily);
    const clonedElement = cloneResumeForExport(pdfElement);
    hidePageBreakLines(clonedElement);
    removeLongPageHeightConstraints(clonedElement);
    await optimizeImages(clonedElement);

    clonedElement.style.setProperty("padding", `${pagePadding}px`, "important");
    clonedElement.style.setProperty("box-sizing", "border-box", "important");
    clonedElement.style.setProperty("background", "white", "important");
    clonedElement.style.setProperty("font-family", selectedFontFamily, "important");

    const bottomSpacer = document.createElement("div");
    bottomSpacer.setAttribute("aria-hidden", "true");
    bottomSpacer.style.width = "100%";
    bottomSpacer.style.height = `${LONG_PAGE_BOTTOM_SAFE_AREA_PX}px`;
    bottomSpacer.style.pointerEvents = "none";
    clonedElement.appendChild(bottomSpacer);

    container = document.createElement("div");
    container.style.position = "fixed";
    container.style.left = "-10000px";
    container.style.top = "0";
    container.style.width = `${A4_WIDTH_MM}mm`;
    container.style.background = "white";
    container.style.pointerEvents = "none";
    container.style.zIndex = "-1";

    const fontStyles = document.createElement("style");
    fontStyles.textContent = await getFontFaceCss(selectedFontFamily);
    container.appendChild(fontStyles);
    container.appendChild(clonedElement);
    document.body.appendChild(container);

    await waitForImages(clonedElement);
    await bakeObjectFitCoverImages(clonedElement);
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });

    const renderedRect = clonedElement.getBoundingClientRect();
    const contentWidthPx =
      renderedRect.width || clonedElement.scrollWidth || A4_WIDTH_MM * PX_PER_MM;
    const contentHeightPx = Math.max(
      renderedRect.height,
      clonedElement.scrollHeight,
      1
    );
    const pageHeightMm = Math.max(
      contentHeightPx * (A4_WIDTH_MM / contentWidthPx) + LONG_PAGE_HEIGHT_BUFFER_MM,
      1
    );

    return {
      container,
      clonedElement,
      contentWidthPx,
      contentHeightPx,
      pageHeightMm
    };
  } catch (error) {
    if (container?.parentNode) {
      container.parentNode.removeChild(container);
    }
    throw error;
  }
};

const renderLongPageCanvas = async ({
  clonedElement,
  contentWidthPx,
  contentHeightPx
}: Pick<LongPageCapture, "clonedElement" | "contentWidthPx" | "contentHeightPx">) => {
  const { default: html2canvas } = await import("html2canvas");

  return html2canvas(clonedElement, {
    scale: 2,
    useCORS: true,
    allowTaint: true,
    backgroundColor: "#ffffff",
    scrollX: 0,
    scrollY: 0,
    windowWidth: Math.ceil(contentWidthPx),
    windowHeight: Math.ceil(contentHeightPx + LONG_PAGE_CAPTURE_BUFFER_PX)
  });
};

const getCanvasPngBlob = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) => {
    try {
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error("PNG conversion failed"));
          return;
        }

        resolve(blob);
      }, "image/png");
    } catch (error) {
      reject(error);
    }
  });

export const exportToLongPagePdf = async ({
  elementId,
  title,
  pagePadding,
  fontFamily,
  onStart,
  onEnd,
  successMessage,
  errorMessage
}: ExportToPdfOptions) => {
  const exportStartTime = performance.now();
  onStart?.();

  let capture: LongPageCapture | null = null;
  let canvas: HTMLCanvasElement | null = null;

  try {
    capture = await prepareLongPageCapture({
      elementId,
      pagePadding,
      fontFamily
    });

    const fileName = `${getSafeFileName(title)}.pdf`;
    const [{ jsPDF }, renderedCanvas] = await Promise.all([
      import("jspdf"),
      renderLongPageCanvas(capture)
    ]);
    canvas = renderedCanvas;

    const imageHeightMm = canvas.height * (A4_WIDTH_MM / canvas.width);
    const canvasPageHeightMm = Math.max(
      imageHeightMm + LONG_PAGE_HEIGHT_BUFFER_MM,
      capture.pageHeightMm
    );
    const pdf = new jsPDF({
      unit: "mm",
      format: [A4_WIDTH_MM, canvasPageHeightMm],
      orientation: "portrait",
      compress: true
    });
    const imageData = canvas.toDataURL("image/png");
    pdf.addImage(imageData, "PNG", 0, 0, A4_WIDTH_MM, imageHeightMm);
    keepOnlyFirstPage(pdf);
    pdf.save(fileName);

    if (successMessage) toast.success(successMessage);
    console.log(`Total long page export took ${performance.now() - exportStartTime}ms`);
  } catch (error) {
    console.error("Long page export error:", error);
    if (errorMessage) toast.error(errorMessage);
  } finally {
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
    if (capture?.container.parentNode) {
      capture.container.parentNode.removeChild(capture.container);
    }
    onEnd?.();
  }
};

export const exportToLongPageImage = async ({
  elementId,
  title,
  pagePadding,
  fontFamily,
  onStart,
  onEnd,
  successMessage,
  errorMessage
}: ExportToPdfOptions) => {
  const exportStartTime = performance.now();
  onStart?.();

  let capture: LongPageCapture | null = null;
  let canvas: HTMLCanvasElement | null = null;

  try {
    capture = await prepareLongPageCapture({
      elementId,
      pagePadding,
      fontFamily
    });

    canvas = await renderLongPageCanvas(capture);
    const blob = await getCanvasPngBlob(canvas);
    const fileName = `${getSafeFileName(title)}.png`;
    downloadBlob(blob, fileName);

    if (successMessage) toast.success(successMessage);
    console.log(`Total long page image export took ${performance.now() - exportStartTime}ms`);
  } catch (error) {
    console.error("Long page image export error:", error);
    if (errorMessage) toast.error(errorMessage);
  } finally {
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
    if (capture?.container.parentNode) {
      capture.container.parentNode.removeChild(capture.container);
    }
    onEnd?.();
  }
};

const getExportFontBaseUrl = (): string | undefined => {
  if (typeof window === "undefined") {
    return undefined;
  }

  const { origin, protocol, hostname } = window.location;
  if (protocol !== "http:" && protocol !== "https:") {
    return undefined;
  }

  // Avoid passing non-routable LAN/private origins to a remote PDF service.
  const isPrivateHost =
    hostname.endsWith(".local") ||
    /^10\./.test(hostname) ||
    /^192\.168\./.test(hostname) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(hostname);

  if (isPrivateHost) {
    try {
      const serverHostname = new URL(PDF_EXPORT_CONFIG.SERVER_URL).hostname;
      if (serverHostname !== hostname) {
        return undefined;
      }
    } catch {
      return undefined;
    }
  }

  return origin;
};

const PDF_RETRY_BASE_DELAY_MS = 800;

const parseServerErrorDetail = async (response: Response): Promise<string> => {
  try {
    const rawText = (await response.text()).trim();
    if (!rawText) return "";
    try {
      const parsed = JSON.parse(rawText) as { error?: unknown; stage?: unknown };
      const stagePart = typeof parsed.stage === "string" ? `[${parsed.stage}] ` : "";
      const errorPart = typeof parsed.error === "string" ? parsed.error : rawText;
      return `${stagePart}${errorPart}`;
    } catch {
      return rawText.slice(0, 300);
    }
  } catch {
    return "";
  }
};

const fetchPdfWithRetry = async (payloadJson: string): Promise<Response> => {
  const maxAttempts = Math.max(1, PDF_EXPORT_CONFIG.MAX_RETRY + 1);
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await fetch(PDF_EXPORT_CONFIG.SERVER_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: payloadJson,
        mode: "cors",
        signal: AbortSignal.timeout(PDF_EXPORT_CONFIG.TIMEOUT)
      });

      if (response.ok) {
        return response;
      }

      const detail = await parseServerErrorDetail(response);
      const errorMessage = detail
        ? `PDF generation failed: ${response.status} (${detail})`
        : `PDF generation failed: ${response.status}`;
      lastError = new Error(errorMessage);

      // 仅对 5xx 服务端临时故障重试，4xx 参数/权限/体积错误不重试
      if (response.status < 500 || attempt >= maxAttempts) {
        throw lastError;
      }

      console.warn(
        `[PDF Export] Attempt ${attempt}/${maxAttempts} failed with ${response.status}, retrying...`,
        detail
      );
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      lastError = err;

      // 明确的非 5xx HTTP 错误直接抛出
      const isNonRetryableHttp = /^PDF generation failed: 4\d\d/.test(err.message);
      if (isNonRetryableHttp || attempt >= maxAttempts) {
        throw err;
      }

      console.warn(
        `[PDF Export] Attempt ${attempt}/${maxAttempts} encountered transient error, retrying...`,
        err.message
      );
    }

    await new Promise((resolve) =>
      setTimeout(resolve, PDF_RETRY_BASE_DELAY_MS * attempt)
    );
  }

  throw lastError || new Error("PDF generation failed");
};

export const exportToPdf = async ({
  elementId,
  title,
  pagePadding,
  fontFamily,
  onStart,
  onEnd,
  successMessage,
  errorMessage
}: ExportToPdfOptions) => {
  const exportStartTime = performance.now();
  onStart?.();

  try {
    const pdfElement = document.querySelector<HTMLElement>(`#${elementId}`);
    if (!pdfElement) {
      throw new Error(`PDF element #${elementId} not found`);
    }

    await waitForResumeAssets(pdfElement);
    const clonedElement = cloneResumeForExport(pdfElement, true);
    const selectedFontFamily = normalizeFontFamily(fontFamily);
    // 内层保留预览的 zoom 和排版宽度，仅把外层 padding 转为 PDF 页边距。
    clonedElement.style.setProperty("box-sizing", "border-box");
    clonedElement.style.setProperty("font-family", selectedFontFamily, "important");

    hidePageBreakLines(clonedElement);

    const fontBaseUrl = getExportFontBaseUrl();
    const [capturedStyles, fontFaceCss] = await Promise.all([
      getOptimizedStyles(),
      fontBaseUrl
        ? getFontFaceCss(selectedFontFamily, { baseUrl: fontBaseUrl })
        : Promise.resolve(""),
      optimizeImages(clonedElement)
    ]);

    // 注入 PdfExport.tsx 中的样式增强
    const styles = `
      ${fontFaceCss}
      ${capturedStyles}
      html, body { background: white !important; background-color: white !important; }
      html, body, #${elementId} {
        background: white !important;
        background-color: white !important;
        font-family: ${selectedFontFamily} !important;
      }
    `;

    const normalizedMargin =
      Number.isFinite(pagePadding) && pagePadding >= 0 ? pagePadding : 0;
    const payloadJson = JSON.stringify({
      content: clonedElement.outerHTML,
      styles,
      margin: normalizedMargin
    });

    if (payloadJson.length > PDF_EXPORT_CONFIG.MAX_CONTENT_SIZE) {
      console.warn(
        `[PDF Export] Large payload (${(payloadJson.length / (1024 * 1024)).toFixed(2)}MB) exceeds recommended ${PDF_EXPORT_CONFIG.MAX_CONTENT_SIZE / (1024 * 1024)}MB`
      );
    }

    const response = await fetchPdfWithRetry(payloadJson);

    const blob = await response.blob();
    const fileName = `${getSafeFileName(title)}.pdf`;
    downloadBlob(blob, fileName);

    if (successMessage) toast.success(successMessage);
    console.log(`Total export took ${performance.now() - exportStartTime}ms`);
  } catch (error) {
    console.error("Export error:", error);
    if (errorMessage) toast.error(errorMessage);
  } finally {
    onEnd?.();
  }
};
