import fs from "fs/promises";
import path from "path";

const SUPPORTED_EXTENSIONS = [
  ".js",
  ".jsx",
  ".ts",
  ".tsx",
  ".html",
  ".css",
  ".py",
  ".java",
  ".c",
  ".cpp",
  ".rb",
  ".php",
];

const SKIPPED_DIRECTORIES = new Set(["node_modules", "dist", "build"]);

function shouldSkipPath(fullPath) {
  return fullPath
    .split(path.sep)
    .some((segment) => SKIPPED_DIRECTORIES.has(segment));
}

export async function listFiles({ directory }) {
  const files = [];

  async function scan(dir) {
    let items;
    try {
      items = await fs.readdir(dir, { withFileTypes: true });
    } catch (error) {
      return { error: `Error scanning directory ${dir}: ${error.message}` };
    }

    for (const item of items) {
      const fullPath = path.join(dir, item.name);

      if (shouldSkipPath(fullPath)) {
        continue;
      }

      if (item.isDirectory()) {
        const result = await scan(fullPath);
        if (result?.error) {
          return result;
        }
      } else if (item.isFile()) {
        const ext = path.extname(item.name);
        if (SUPPORTED_EXTENSIONS.includes(ext)) {
          files.push(fullPath);
        }
      }
    }

    return null;
  }

  const scanError = await scan(directory);
  if (scanError?.error) {
    return scanError;
  }

  return { files };
}

export async function readFile({ file_path }) {
  try {
    const content = await fs.readFile(file_path, "utf-8");
    return { content };
  } catch (error) {
    return { error: `Error reading file ${file_path}: ${error.message}` };
  }
}

export async function writeFile({ file_path, content }) {
  try {
    await fs.writeFile(file_path, content, "utf-8");
    return { success: true };
  } catch (error) {
    return { error: `Error writing file ${file_path}: ${error.message}` };
  }
}

export const tools = {
  list_files: listFiles,
  read_file: readFile,
  write_file: writeFile,
};
