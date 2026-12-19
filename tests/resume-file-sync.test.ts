import test from "node:test";
import assert from "node:assert/strict";
import type { ResumeData } from "../src/types/resume";
import { initialResumeState } from "../src/config/initialResumeData";
import {
  checkResumeFileChanged,
  primeResumeFileVersion,
  reloadResumeFromFile,
  syncResumesFromDirectory,
} from "../src/utils/resumeFileSync";

const resume = (id: string, name = "原始姓名"): ResumeData => ({
  ...initialResumeState,
  id,
  title: id,
  basic: { ...initialResumeState.basic, name },
});

const fileHandle = (value: unknown, lastModified = 1000) => ({
  kind: "file" as const,
  name: "resume.json",
  getFile: async () => ({
    lastModified,
    text: async () => typeof value === "string" ? value : JSON.stringify(value),
  }),
});

const directoryHandle = (files: Record<string, ReturnType<typeof fileHandle>>) => ({
  kind: "directory" as const,
  getFileHandle: async (name: string) => {
    const handle = files[name];
    if (!handle) throw new DOMException("Not found", "NotFoundError");
    return { ...handle, name };
  },
  values: async function* () {
    for (const [name, handle] of Object.entries(files)) {
      yield { ...handle, name };
    }
  },
});

const noEnvironment = async () => {
  const originalWindow = globalThis.window;
  const originalIndexedDB = globalThis.indexedDB;
  // Production checks these browser globals; injected handles keep Node tests isolated.
  Object.defineProperty(globalThis, "window", { value: {}, configurable: true });
  Object.defineProperty(globalThis, "indexedDB", { value: {}, configurable: true });
  return () => {
    if (originalWindow === undefined) Reflect.deleteProperty(globalThis, "window");
    else Object.defineProperty(globalThis, "window", { value: originalWindow, configurable: true });
    if (originalIndexedDB === undefined) Reflect.deleteProperty(globalThis, "indexedDB");
    else Object.defineProperty(globalThis, "indexedDB", { value: originalIndexedDB, configurable: true });
  };
};

test("manual reload forces the matching disk resume into the store", async () => {
  const restore = await noEnvironment();
  try {
    const diskResume = resume("resume-1", "Agent 修改");
    let receivedOptions: unknown;
    const result = await reloadResumeFromFile(
      resume("resume-1"),
      (_resume, _modifiedAt, options) => {
        receivedOptions = options;
        return true;
      },
      {
        getDirectoryHandle: async () => directoryHandle({ "resume-1.json": fileHandle(diskResume) }) as any,
        getCurrentResume: () => resume("resume-1"),
      },
    );

    assert.equal(result.status, "updated");
    assert.deepEqual(receivedOptions, { force: true });
    assert.equal(result.resume?.basic.name, "Agent 修改");
  } finally {
    restore();
  }
});

test("manual reload rejects an ID mismatch without replacing the current resume", async () => {
  const restore = await noEnvironment();
  try {
    let updates = 0;
    const result = await reloadResumeFromFile(
      resume("resume-1"),
      () => { updates += 1; return true; },
      {
        getDirectoryHandle: async () => directoryHandle({ "resume-1.json": fileHandle(resume("another-id")) }) as any,
      },
    );

    assert.equal(result.status, "invalid");
    assert.equal(updates, 0);
  } finally {
    restore();
  }
});

test("manual reload rejects structurally incomplete resumes", async () => {
  const restore = await noEnvironment();
  try {
    let updates = 0;
    const result = await reloadResumeFromFile(
      resume("resume-1"),
      () => { updates += 1; return true; },
      {
        getDirectoryHandle: async () => directoryHandle({
          "resume-1.json": fileHandle({ id: "resume-1", title: "resume-1" }),
        }) as any,
      },
    );

    assert.equal(result.status, "invalid");
    assert.equal(updates, 0);
  } finally {
    restore();
  }
});

test("manual directory sync distinguishes added, updated, unchanged and failed files", async () => {
  const restore = await noEnvironment();
  try {
    const current = { existing: resume("existing") };
    const updates: string[] = [];
    const result = await syncResumesFromDirectory(
      (incoming) => { updates.push(incoming.id); return true; },
      {
        force: true,
        getDirectoryHandle: async () => directoryHandle({
          "new.json": fileHandle(resume("new")),
          "existing.json": fileHandle(resume("existing", "磁盘修改")),
          "unchanged.json": fileHandle(resume("unchanged")),
          "broken.json": fileHandle("{bad json"),
          "notes.txt": fileHandle("ignored"),
        }) as any,
        getCurrentResume: (id) => id === "unchanged" ? resume("unchanged") : current[id as keyof typeof current],
      },
    );

    assert.deepEqual(updates.sort(), ["existing", "new"]);
    assert.equal(result.added, 1);
    assert.equal(result.updated, 1);
    assert.equal(result.skipped, 2); // unchanged JSON and the non-JSON file
    assert.equal(result.failed, 1);
    assert.deepEqual(result.failedFiles, ["broken.json"]);
  } finally {
    restore();
  }
});

test("directory sync does not silently apply a duplicate resume ID", async () => {
  const restore = await noEnvironment();
  try {
    const updates: string[] = [];
    const result = await syncResumesFromDirectory(
      (incoming) => { updates.push(incoming.id); return true; },
      {
        force: true,
        getDirectoryHandle: async () => directoryHandle({
          "first.json": fileHandle(resume("same-id", "第一份")),
          "second.json": fileHandle(resume("same-id", "第二份")),
        }) as any,
      },
    );

    assert.deepEqual(updates, ["same-id"]);
    assert.equal(result.status, "synced");
    assert.equal(result.added, 1);
    assert.equal(result.failed, 1);
    assert.deepEqual(result.failedFiles, ["second.json"]);
  } finally {
    restore();
  }
});

test("priming baseline allows detecting the very first external edit", async () => {
  const restore = await noEnvironment();
  try {
    const active = resume("prime-resume");
    let modified = 1000;
    const getDirectoryHandle = async () =>
      directoryHandle({
        "prime-resume.json": fileHandle(active, modified),
      }) as any;

    await primeResumeFileVersion(active, { getDirectoryHandle });
    assert.equal(await checkResumeFileChanged(active, { getDirectoryHandle }), false);

    modified = 2000;
    assert.equal(await checkResumeFileChanged(active, { getDirectoryHandle }), true);
  } finally {
    restore();
  }
});

test("directory sync reports not-configured when directory handle is unavailable", async () => {
  const restore = await noEnvironment();
  try {
    const result = await syncResumesFromDirectory(() => true, {
      force: true,
      getDirectoryHandle: async () => null,
    });

    assert.equal(result.status, "not-configured");
    assert.equal(result.added, 0);
    assert.equal(result.updated, 0);
    assert.equal(result.skipped, 0);
    assert.equal(result.failed, 0);
  } finally {
    restore();
  }
});
