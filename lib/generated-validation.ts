import { execFile } from "node:child_process";
import { promisify } from "node:util";
import packageJson from "@/package.json";
import type { GeneratedProjectFile } from "@/lib/groq";

const execFileAsync = promisify(execFile);

type ValidationResult = {
  ok: boolean;
  errors: string[];
};

const allowedPackages = new Set([
  ...Object.keys(packageJson.dependencies ?? {}),
  ...Object.keys(packageJson.devDependencies ?? {})
]);

function getPackageName(importPath: string) {
  if (importPath.startsWith("@")) {
    const [scope, name] = importPath.split("/");
    return scope && name ? `${scope}/${name}` : importPath;
  }

  const [name] = importPath.split("/");
  return name;
}

function isLocalImport(importPath: string) {
  return (
    importPath.startsWith("./") ||
    importPath.startsWith("../") ||
    importPath.startsWith("@/") ||
    importPath.startsWith("/") ||
    importPath.endsWith(".css")
  );
}

function extractImportSpecifiers(content: string) {
  const imports = new Set<string>();
  const patterns = [
    /from\s+["']([^"']+)["']/g,
    /import\s+["']([^"']+)["']/g,
    /require\(\s*["']([^"']+)["']\s*\)/g
  ];

  for (const pattern of patterns) {
    for (const match of content.matchAll(pattern)) {
      const specifier = match[1]?.trim();

      if (specifier) {
        imports.add(specifier);
      }
    }
  }

  return [...imports];
}

export function validateGeneratedImports(files: GeneratedProjectFile[]): ValidationResult {
  const errors: string[] = [];

  for (const file of files) {
    const imports = extractImportSpecifiers(file.content);

    for (const importPath of imports) {
      if (isLocalImport(importPath) || importPath.startsWith("node:")) {
        continue;
      }

      const packageName = getPackageName(importPath);

      if (!allowedPackages.has(packageName)) {
        errors.push(`${file.path}: unsupported package import "${importPath}"`);
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors
  };
}

export async function runProjectTypecheck(): Promise<ValidationResult> {
  const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";

  try {
    await execFileAsync(npmCommand, ["run", "typecheck"], {
      cwd: process.cwd(),
      windowsHide: true
    });

    return {
      ok: true,
      errors: []
    };
  } catch (error) {
    const message =
      error && typeof error === "object" && "stdout" in error
        ? `${String((error as { stdout?: string }).stdout ?? "")}\n${String((error as { stderr?: string }).stderr ?? "")}`
        : "Typecheck failed";

    const lines = message
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 20);

    return {
      ok: false,
      errors: lines.length > 0 ? lines : ["Typecheck failed"]
    };
  }
}
