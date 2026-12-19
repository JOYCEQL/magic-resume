import type { ResumeData } from "@/types/resume";
import { getFileHandle, verifyPermission } from "@/utils/fileSystem";

export type UpdateResumeFromFile = (
  resume: ResumeData,
  sourceModifiedAt?: number,
  options?: { force?: boolean }
) => boolean;

type DirectoryOptions = {
  getDirectoryHandle?: () => Promise<FileSystemDirectoryHandle | null>;
  getCurrentResume?: (resumeId: string) => ResumeData | undefined;
};

export type SyncResult = {
  status: "synced" | "not-configured";
  added: number;
  updated: number;
  skipped: number;
  failed: number;
  failedFiles: string[];
};

export type ReloadResumeResult = {
  status: "updated" | "unchanged" | "not-configured" | "not-found" | "invalid" | "error";
  resume?: ResumeData;
  sourceModifiedAt?: number;
};

const fileVersions = new Map<string, number>();

export const noteResumeFileVersion = (resumeId: string, lastModified: number) => {
  fileVersions.set(resumeId, lastModified);
};

const isResumeData = (value: unknown): value is ResumeData => {
  if (!value || typeof value !== "object") return false;
  const resume = value as Partial<ResumeData>;
  return (
    typeof resume.id === "string" && resume.id.length > 0 &&
    typeof resume.title === "string" &&
    !!resume.basic && typeof resume.basic === "object" &&
    Array.isArray(resume.education) &&
    Array.isArray(resume.experience) &&
    Array.isArray(resume.projects) &&
    Array.isArray(resume.menuSections) &&
    !!resume.globalSettings && typeof resume.globalSettings === "object"
  );
};

class InvalidResumeFileError extends Error {}

const isNotFoundError = (error: unknown) =>
  error instanceof DOMException && error.name === "NotFoundError";

const getDefaultDirectoryHandle = async (requestPermission = true) => {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    return null;
  }

  const handle = await getFileHandle("syncDirectory");
  if (!handle || handle.kind !== "directory") return null;
  if (!(await verifyPermission(handle, "read", requestPermission))) return null;
  return handle as FileSystemDirectoryHandle;
};

const readResumeFile = async (entry: FileSystemFileHandle) => {
  const file = await entry.getFile();
  let value: unknown;
  try {
    value = JSON.parse(await file.text());
  } catch (error) {
    throw new InvalidResumeFileError("Invalid resume JSON", { cause: error });
  }
  if (!isResumeData(value)) throw new InvalidResumeFileError("Invalid resume JSON");
  return { resume: value, sourceModifiedAt: file.lastModified };
};

const getResumeFileHandle = async (
  directoryHandle: FileSystemDirectoryHandle,
  resume: ResumeData
) => directoryHandle.getFileHandle(`${resume.title}.json`);

export const reloadResumeFromFile = async (
  activeResume: ResumeData,
  updateResumeFromFile: UpdateResumeFromFile,
  options: DirectoryOptions = {}
): Promise<ReloadResumeResult> => {
  try {
    const getDirectoryHandle = options.getDirectoryHandle ?? getDefaultDirectoryHandle;
    const directoryHandle = await getDirectoryHandle();
    if (!directoryHandle) return { status: "not-configured" };

    let entry: FileSystemFileHandle;
    try {
      entry = await getResumeFileHandle(directoryHandle, activeResume);
    } catch (error) {
      if (isNotFoundError(error)) return { status: "not-found" };
      throw error;
    }

    let disk: Awaited<ReturnType<typeof readResumeFile>>;
    try {
      disk = await readResumeFile(entry);
    } catch (error) {
      if (error instanceof InvalidResumeFileError) return { status: "invalid" };
      throw error;
    }

    if (disk.resume.id !== activeResume.id) return { status: "invalid" };
    noteResumeFileVersion(activeResume.id, disk.sourceModifiedAt);

    const currentResume = options.getCurrentResume?.(activeResume.id);
    if (currentResume && JSON.stringify(currentResume) === JSON.stringify(disk.resume)) {
      return { status: "unchanged", ...disk };
    }

    const imported = updateResumeFromFile(disk.resume, disk.sourceModifiedAt, { force: true });
    return imported
      ? { status: "updated", ...disk }
      : { status: "unchanged", ...disk };
  } catch (error) {
    console.error(`Error reloading resume file "${activeResume.title}.json":`, error);
    return { status: "error" };
  }
};

export const primeResumeFileVersion = async (
  activeResume: ResumeData,
  options: DirectoryOptions = {}
): Promise<void> => {
  if (fileVersions.has(activeResume.id)) return;
  try {
    const getDirectoryHandle =
      options.getDirectoryHandle ?? (() => getDefaultDirectoryHandle(false));
    const directoryHandle = await getDirectoryHandle();
    if (!directoryHandle) return;

    const entry = await getResumeFileHandle(directoryHandle, activeResume);
    const file = await entry.getFile();
    if (!fileVersions.has(activeResume.id)) {
      noteResumeFileVersion(activeResume.id, file.lastModified);
    }
  } catch (error) {
    if (!isNotFoundError(error)) {
      console.error(`Error reading baseline for "${activeResume.title}.json":`, error);
    }
  }
};

export const checkResumeFileChanged = async (
  activeResume: ResumeData,
  options: DirectoryOptions = {}
): Promise<boolean> => {
  try {
    const getDirectoryHandle =
      options.getDirectoryHandle ?? (() => getDefaultDirectoryHandle(false));
    const directoryHandle = await getDirectoryHandle();
    if (!directoryHandle) return false;

    const entry = await getResumeFileHandle(directoryHandle, activeResume);
    const file = await entry.getFile();
    const previousVersion = fileVersions.get(activeResume.id);
    if (previousVersion === undefined) {
      noteResumeFileVersion(activeResume.id, file.lastModified);
      return false;
    }
    return file.lastModified !== previousVersion;
  } catch (error) {
    if (!isNotFoundError(error)) {
      console.error(`Error checking resume file "${activeResume.title}.json":`, error);
    }
    return false;
  }
};

export const syncResumesFromDirectory = async (
  updateResumeFromFile: UpdateResumeFromFile,
  options: DirectoryOptions & { force?: boolean } = {}
): Promise<SyncResult> => {
  const result: SyncResult = {
    status: "not-configured",
    added: 0,
    updated: 0,
    skipped: 0,
    failed: 0,
    failedFiles: [],
  };

  try {
    const getDirectoryHandle = options.getDirectoryHandle ?? getDefaultDirectoryHandle;
    const dirHandle = await getDirectoryHandle();
    if (!dirHandle) return result;
    result.status = "synced";

    const entries = (dirHandle as any).values?.();
    if (!entries) return result;

    const seenResumeIds = new Set<string>();
    for await (const entry of entries) {
      if (entry.kind !== "file" || !entry.name.endsWith(".json")) {
        result.skipped += 1;
        continue;
      }

      try {
        const { resume, sourceModifiedAt } = await readResumeFile(entry);
        if (seenResumeIds.has(resume.id)) {
          throw new Error(`Duplicate resume ID "${resume.id}"`);
        }
        seenResumeIds.add(resume.id);
        noteResumeFileVersion(resume.id, sourceModifiedAt);

        const currentResume = options.getCurrentResume?.(resume.id);
        if (options.force && currentResume && JSON.stringify(currentResume) === JSON.stringify(resume)) {
          result.skipped += 1;
          continue;
        }

        const imported = updateResumeFromFile(
          resume,
          sourceModifiedAt,
          options.force ? { force: true } : undefined
        );
        if (!imported) {
          result.skipped += 1;
        } else if (currentResume) {
          result.updated += 1;
        } else {
          result.added += 1;
        }
      } catch (error) {
        result.failed += 1;
        result.failedFiles.push(entry.name);
        console.error(`Error reading resume file "${entry.name}":`, error);
      }
    }
  } catch (error) {
    console.error("Error syncing resumes from files:", error);
  }

  return result;
};
