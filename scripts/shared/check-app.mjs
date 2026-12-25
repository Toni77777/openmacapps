// The rules for one app file: schema/app.schema.json and data/categories.yaml.
import { readFileSync } from "node:fs";
import { parse as parsePath } from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { parse, parseDocument } from "yaml";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const schema = JSON.parse(read("schema/app.schema.json"));
const categories = parse(read("data/categories.yaml"));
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
