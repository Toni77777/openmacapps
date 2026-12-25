import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { openSection } from "../shared/app-file.mjs";
import { withTemporaryDirectory } from "../shared/temporary.mjs";
import { openRepository } from "./repository.mjs";

const PUBLIC_DIRECTORY = fileURLToPath(new URL("../../site/public", import.meta.url));

/**
 * Copies images of an app from its repository to the site and describes them in its data file.
 * Replaces the images of the same kind that the app already has.
 *
 * @param {object} options
 * @param {string} options.id the app
 * @param {string} options.section the section of the data file
 * @param {string} options.folder the folder in site/public
 * @param {string} [options.licenseFile] path of the license text, if it is not in the root
 * @param {string} [options.licenseUrl] address of the license text, if the repository has no copy
 * @param {(source: { commit: string, read: (path: string) => Buffer }) =>
 *   Promise<{ value: object, files: Record<string, Buffer> }>} options.convert
 *   makes the value of the section and the files to store, by name
 */
export async function importImages({ id, section, folder, licenseFile, licenseUrl, convert }) {
  const { app, save } = openSection(id, section);
  await withTemporaryDirectory(`${folder}-`, async (temporary) => {
    const repository = openRepository(app.repository, join(temporary, "repository"));
    const license = licenseUrl ? {} : { "LICENSE.txt": repository.readLicense(licenseFile) };
    const { value, files } = await convert(repository);

    // Checks the values, so it goes before the changes to the images.
    save(value);

    const directory = join(PUBLIC_DIRECTORY, folder, id);
    rmSync(directory, { recursive: true, force: true });
    mkdirSync(directory, { recursive: true });
    for (const [name, data] of Object.entries({ ...files, ...license })) {
      writeFileSync(join(directory, name), data);
    }
  });
}
