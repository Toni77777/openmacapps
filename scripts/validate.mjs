// Checks every file in data/apps against schema/app.schema.json and data/categories.yaml.
// Usage: node scripts/validate.mjs [directory]
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { APPS_DIRECTORY } from "./shared/app-file.mjs";
import { checkApp } from "./shared/check-app.mjs";
import { isMainModule } from "./shared/cli.mjs";

/** Checks a whole directory. Returns the file count and problems as "file: problem". */
export function checkDirectory(directory) {
  const files = readdirSync(directory).filter((file) => !file.startsWith(".")).sort();
  const problems = files.length === 0 ? [`${directory}: no app files found`] : [];
  const repositories = new Map();

  for (const file of files) {
    const { app, errors } = checkApp(file, readFileSync(join(directory, file), "utf8"));
    const repository = typeof app?.repository === "string" ? app.repository.toLowerCase() : null;
    if (repository && repositories.has(repository)) {
      errors.push(`repository: already used by ${repositories.get(repository)}`);
    } else if (repository) {
      repositories.set(repository, file);
    }
    problems.push(...errors.map((error) => `${file}: ${error}`));
  }
  return { count: files.length, problems };
}

if (isMainModule(import.meta.url)) {
  const { count, problems } = checkDirectory(process.argv[2] ?? APPS_DIRECTORY);
  if (problems.length > 0) {
    console.error(problems.join("\n"));
    console.error(`\n${problems.length} problem(s) in ${count} file(s).`);
    process.exit(1);
  }
  console.log(`${count} app file(s) are valid.`);
}
