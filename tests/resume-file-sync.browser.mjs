import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { initialResumeState } from "../src/config/initialResumeData";

// Run against a production server. The fake directory stays inside an isolated browser.
test("Agent edits can be reloaded in the workbench and from the dashboard", async () => {
  const browser = await chromium.launch({ channel: process.env.TEST_BROWSER_CHANNEL });
  const context = await browser.newContext();
  const origin = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
  const resume = {
    ...initialResumeState,
    id: "file-sync-browser-test",
    title: "file-sync-browser-test",
    createdAt: "2024-01-01T00:00:00.000Z",
    updatedAt: "2024-01-01T00:00:00.000Z",
    basic: { ...initialResumeState.basic, name: "浏览器原始姓名" },
  };

  try {
    await context.addInitScript((initialResume) => {
      if (!localStorage.getItem("resume-storage") && !localStorage.getItem("magic-resume-index")) {
        localStorage.setItem("resume-storage", JSON.stringify({
          state: { resumes: { [initialResume.id]: initialResume }, activeResumeId: initialResume.id },
          version: 0,
        }));
      }

      const disk = { resume: structuredClone(initialResume), lastModified: 1000 };
      Object.assign(window, { __resumeSyncTestDisk: disk });
      const fileHandle = {
        kind: "file",
        name: `${initialResume.title}.json`,
        getFile: async () => ({
          lastModified: disk.lastModified,
          text: async () => JSON.stringify(disk.resume),
        }),
      };
      const directoryHandle = {
        kind: "directory",
        name: "backup",
        queryPermission: async () => "granted",
        requestPermission: async () => "granted",
        getFileHandle: async (name) => {
          if (name !== fileHandle.name) throw new DOMException("Not found", "NotFoundError");
          return fileHandle;
        },
        values: async function* () { yield fileHandle; },
      };
      const fakeDB = {
        objectStoreNames: { contains: () => true },
        transaction: () => ({
          objectStore: () => ({
            get: (key) => {
              const request = {};
              setTimeout(() => {
                request.result = key === "syncDirectoryPath" ? "backup" : directoryHandle;
                request.onsuccess?.();
              }, 0);
              return request;
            },
            put: () => {
              const request = {};
              setTimeout(() => request.onsuccess?.(), 0);
              return request;
            },
          }),
        }),
      };
      indexedDB.open = () => {
        const request = {};
        setTimeout(() => {
          request.result = fakeDB;
          request.onsuccess?.();
        }, 0);
        return request;
      };
    }, resume);

    const page = await context.newPage();
    await page.goto(`${origin}/app/workbench/${resume.id}`);
    const reloadButton = page.getByRole("button", { name: "重新读取", exact: true });
    await reloadButton.waitFor();

    await page.evaluate(() => {
      const disk = window.__resumeSyncTestDisk;
      disk.resume = { ...disk.resume, basic: { ...disk.resume.basic, name: "Agent 工作台修改" } };
      disk.lastModified += 1000;
    });
    await reloadButton.click();
    await page.getByText("从本地文件重新读取当前简历？", { exact: true }).waitFor();
    await page.getByRole("button", { name: "确认重新读取", exact: true }).click();
    await page.getByText("已从磁盘文件重新读取当前简历", { exact: true }).waitFor();
    const readStoredName = () => page.evaluate(() => {
      const raw = localStorage.getItem("magic-resume-doc:file-sync-browser-test");
      return raw ? JSON.parse(raw).basic.name : null;
    });
    await page.waitForFunction(() => {
      const raw = localStorage.getItem("magic-resume-doc:file-sync-browser-test");
      return !!raw && JSON.parse(raw).basic.name === "Agent 工作台修改";
    });
    assert.equal(await readStoredName(), "Agent 工作台修改");

    await page.locator('input[value="Agent 工作台修改"]').first().fill("网页未保存修改");
    await reloadButton.click();
    await page.getByText("以本地文件覆盖未保存的修改？", { exact: true }).waitFor();
    await page.getByRole("button", { name: "确认重新读取", exact: true }).click();
    await page.waitForFunction(() => {
      const raw = localStorage.getItem("magic-resume-doc:file-sync-browser-test");
      return !!raw && JSON.parse(raw).basic.name === "Agent 工作台修改";
    });

    await reloadButton.click();
    await page.getByText("从本地文件重新读取当前简历？", { exact: true }).waitFor();
    await page.getByRole("button", { name: "确认重新读取", exact: true }).click();
    await page.getByText("文件内容没有变化", { exact: true }).waitFor();

    await page.evaluate(() => {
      const disk = window.__resumeSyncTestDisk;
      disk.resume = { ...disk.resume, basic: { ...disk.resume.basic, name: "Agent 聚焦修改" } };
      disk.lastModified += 1000;
      window.dispatchEvent(new Event("focus"));
    });
    await page.getByText("检测到磁盘文件已被修改", { exact: true }).waitFor();

    await page.goto(`${origin}/app/dashboard/resumes`);
    await page.getByRole("button", { name: "重新读取目录", exact: true }).click();
    await page.getByText("重新读取整个本地备份目录？", { exact: true }).waitFor();
    await page.getByRole("button", { name: "确认重新读取", exact: true }).click();
    await page.getByText(/读取完成：新增 0，更新 1，跳过 0，失败 0/).waitFor();
  } finally {
    await context.close();
    await browser.close();
  }
});
