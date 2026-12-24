import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";

export interface Subcategory {
  id: string;
  name: string;
}

interface CategoryRecord {
  id: string;
  name: string;
  subcategories: Subcategory[];
}

// npm runs scripts from the package directory, so this is site/../data/categories.yaml.
const FILE = join(process.cwd(), "../data/categories.yaml");

export function readCategories(file = FILE): CategoryRecord[] {
  return parse(readFileSync(file, "utf8"));
}

/** The subcategories of a category in display order. Reads a file, so it only works while building. */
export function getSubcategories(category: string): Subcategory[] {
  return readCategories().find(({ id }) => id === category)?.subcategories ?? [];
}
