// Checks every file in data/apps against schema/app.schema.json and data/categories.yaml.
// Usage: node scripts/validate.mjs [directory]
import { readFileSync, readdirSync } from "node:fs";
import { join, parse as parsePath, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { parse, parseDocument } from "yaml";

const root = fileURLToPath(new URL("..", import.meta.url));
const schema = JSON.parse(readFileSync(join(root, "schema/app.schema.json"), "utf8"));
const categories = parse(readFileSync(join(root, "data/categories.yaml"), "utf8"));
const subcategories = new Map(
  categories.map(({ id, subcategories }) => [id, subcategories.map((subcategory) => subcategory.id)]),
);

// strictTypes and strictRequired reject the split between shared and per-branch keywords.
const ajv = new Ajv2020({
  allErrors: true,
  discriminator: true,
  strictTypes: false,
  strictRequired: false,
});
addFormats(ajv);
const matchesSchema = ajv.compile(schema);

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function describe({ instancePath, keyword, message, params }) {
  const where = instancePath.slice(1).replaceAll("/", ".") || "file";
  if (keyword === "additionalProperties") return `${where}: unknown field "${params.additionalProperty}"`;
  if (keyword === "enum") return `${where}: must be one of ${params.allowedValues.join(", ")}`;
  if (keyword === "type" && [params.type].flat().includes("string")) {
    return `${where}: ${message} (put versions and dates in quotes)`;
  }
  return `${where}: ${message}`;
}

/** Returns the parsed app and a list of problems for one YAML file. */
export function checkApp(fileName, text) {
  const errors = [];
  const { name: id, ext } = parsePath(fileName);
  if (ext !== ".yaml") errors.push("file extension must be .yaml");
  if (!ID.test(id)) errors.push("file name must be lowercase words joined by hyphens");

  // YAML 1.1 turns unquoted dates and yes/no into non-strings. Reading the files
  // this way means a file that passes looks the same to every YAML parser.
  const doc = parseDocument(text, { version: "1.1" });
  const yamlProblems = [...doc.errors, ...doc.warnings];
  if (yamlProblems.length > 0) {
    return { app: null, errors: [...errors, ...yamlProblems.map((e) => e.message)] };
  }

  const app = doc.toJS();
  if (!matchesSchema(app)) {
    // "if" and "oneOf" only repeat the more specific error next to them.
    const specific = matchesSchema.errors.filter((e) => !["if", "oneOf"].includes(e.keyword));
    errors.push(...(specific.length > 0 ? specific : matchesSchema.errors).map(describe));
  }
  const allowed = subcategories.get(app?.category);
  if (allowed && typeof app.subcategory === "string" && !allowed.includes(app.subcategory)) {
    errors.push(`subcategory: must be one of ${allowed.join(", ")} in ${app.category}`);
  }
  return { app, errors };
}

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

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { count, problems } = checkDirectory(process.argv[2] ?? join(root, "data/apps"));
  if (problems.length > 0) {
    console.error(problems.join("\n"));
    console.error(`\n${problems.length} problem(s) in ${count} file(s).`);
    process.exit(1);
  }
  console.log(`${count} app file(s) are valid.`);
}
