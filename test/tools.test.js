import test from "node:test";
import assert from "node:assert/strict";
import fs from "fs/promises";
import os from "os";
import path from "path";
import { listFiles, readFile, writeFile } from "../src/tools.js";

async function makeTempDir() {
  return fs.mkdtemp(path.join(os.tmpdir(), "autodebugai-"));
}

test("listFiles returns only supported files and skips build-like directories", async () => {
  const tempDir = await makeTempDir();
  await fs.mkdir(path.join(tempDir, "src"), { recursive: true });
  await fs.mkdir(path.join(tempDir, "node_modules"), { recursive: true });
  await fs.mkdir(path.join(tempDir, "dist"), { recursive: true });

  await fs.writeFile(path.join(tempDir, "src", "good.js"), "console.log('ok');");
  await fs.writeFile(path.join(tempDir, "src", "note.txt"), "ignore");
  await fs.writeFile(
    path.join(tempDir, "node_modules", "ignored.js"),
    "console.log('ignore');",
  );
  await fs.writeFile(path.join(tempDir, "dist", "ignored.py"), "print('ignore')");

  const result = await listFiles({ directory: tempDir });

  assert.ok(Array.isArray(result.files));
  assert.equal(result.files.length, 1);
  assert.ok(result.files[0].endsWith(path.join("src", "good.js")));

  await fs.rm(tempDir, { recursive: true, force: true });
});

test("writeFile then readFile round-trip works", async () => {
  const tempDir = await makeTempDir();
  const filePath = path.join(tempDir, "sample.py");
  const content = "print('hello')";

  const writeResult = await writeFile({ file_path: filePath, content });
  assert.deepEqual(writeResult, { success: true });

  const readResult = await readFile({ file_path: filePath });
  assert.deepEqual(readResult, { content });

  await fs.rm(tempDir, { recursive: true, force: true });
});

test("readFile returns an error object for missing file", async () => {
  const readResult = await readFile({
    file_path: "/definitely-missing-file-for-test.txt",
  });

  assert.ok(readResult.error);
  assert.match(readResult.error, /Error reading file/);
});
