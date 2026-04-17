import path from "node:path";
import { mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import type { GeneratedProjectFile } from "@/lib/groq";

const writableRoots = ["app/generated", "components/generated", "lib/generated", "styles/generated"] as const;

function getAbsoluteWorkspaceRoot(relativeRoot: (typeof writableRoots)[number]) {
  return path.join(process.cwd(), relativeRoot);
}

function normalizeRelativePath(filePath: string) {
  const normalized = filePath.replaceAll("\\", "/").trim();

  if (normalized.includes("..")) {
    throw new Error(`Generated file path cannot include "..": ${filePath}`);
  }

  const isAllowed = writableRoots.some((root) => normalized === root || normalized.startsWith(`${root}/`));

  if (!isAllowed) {
    throw new Error(
      `Generated file path must stay inside one of: ${writableRoots.join(", ")}. Received: ${filePath}`
    );
  }

  return normalized;
}

export async function prepareGeneratedWorkspace() {
  for (const relativeRoot of writableRoots) {
    const absoluteRoot = getAbsoluteWorkspaceRoot(relativeRoot);
    await mkdir(absoluteRoot, { recursive: true });

    const entries = await readdir(absoluteRoot, { withFileTypes: true });

    for (const entry of entries) {
      const targetPath = path.join(absoluteRoot, entry.name);
      const resolved = path.resolve(targetPath);

      if (!resolved.startsWith(path.resolve(absoluteRoot))) {
        throw new Error(`Refusing to clear path outside generated workspace: ${resolved}`);
      }

      await rm(resolved, { recursive: true, force: true });
    }
  }
}

export async function writeGeneratedFiles(files: GeneratedProjectFile[]) {
  const writtenFiles: string[] = [];

  for (const file of files) {
    const relativePath = normalizeRelativePath(file.path);
    const absolutePath = path.resolve(process.cwd(), relativePath);
    const isAllowed = writableRoots.some((root) => absolutePath.startsWith(path.resolve(getAbsoluteWorkspaceRoot(root))));

    if (!isAllowed) {
      throw new Error(`Refusing to write outside generated workspace: ${relativePath}`);
    }

    await mkdir(path.dirname(absolutePath), { recursive: true });
    await writeFile(absolutePath, file.content, "utf8");
    writtenFiles.push(relativePath);
  }

  return writtenFiles;
}

async function collectFiles(currentPath: string, results: string[]) {
  const currentStat = await stat(currentPath);

  if (currentStat.isDirectory()) {
    const entries = await readdir(currentPath);

    for (const entry of entries) {
      await collectFiles(path.join(currentPath, entry), results);
    }

    return;
  }

  results.push(path.relative(process.cwd(), currentPath).replaceAll("\\", "/"));
}

export async function readGeneratedFiles(filePaths: string[]) {
  const results: GeneratedProjectFile[] = [];

  for (const filePath of filePaths) {
    const absolutePath = path.resolve(process.cwd(), filePath);
    const content = await readFile(absolutePath, "utf8");
    results.push({ path: filePath, content });
  }

  return results;
}

export async function listGeneratedFiles() {
  const results: string[] = [];

  try {
    for (const relativeRoot of writableRoots) {
      await collectFiles(getAbsoluteWorkspaceRoot(relativeRoot), results);
    }

    return results.sort();
  } catch {
    return [];
  }
}
