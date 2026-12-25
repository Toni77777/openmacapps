import { ICONS_URL, SCREENSHOTS_URL } from "@/lib/site";
import type { App, Icon, Screenshots } from "@/lib/types";
import styles from "./image-credits.module.css";

/** What the licenses ask for: the source, the holder, the license text and a note of changes. */
export function ScreenshotCredit({ app, screenshots }: { app: App; screenshots: Screenshots }) {
  const { commit, credit, files, license } = screenshots;
  return (
    <p className={styles.credit}>
      {files.length === 1 ? "Screenshot" : "Screenshots"} from{" "}
      <a href={`${app.repository}/tree/${commit}`}>the {app.name} repository</a>
      {credit && `, © ${credit}`}. License:{" "}
      <a href={`${SCREENSHOTS_URL}/${app.id}/LICENSE.txt`}>{license}</a>. The copies here may be
      cropped and resized.
    </p>
  );
}

/** Like the credit of the screenshots, plus the rules of projects that have some for their logo. */
export function IconCredit({ app, icon }: { app: App; icon: Icon }) {
  const { commit, credit, license, license_url, path, terms_url } = icon;
  return (
    <p className={styles.credit}>
      Icon from{" "}
      <a href={`${app.repository}/blob/${commit}/${encodeURI(path)}`}>the {app.name} repository</a>
      {credit && `, © ${credit}`}. License:{" "}
      <a href={license_url ?? `${ICONS_URL}/${app.id}/LICENSE.txt`}>{license}</a>. Only its size and
      margin were changed.
      {terms_url && (
        <>
          {" "}
          The project explains <a href={terms_url}>how others may use its logo</a>.
        </>
      )}
    </p>
  );
}
