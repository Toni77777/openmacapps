import Image from "next/image";
import type { ReactNode } from "react";
import { appGlyph } from "@/lib/glyphs";
import { ICONS_URL, SCREENSHOTS_URL } from "@/lib/site";
import type { App, Icon, Screenshots } from "@/lib/types";
import styles from "./app-cover.module.css";
import { AppIcon } from "./app-icon";
import iconStyles from "./app-icon.module.css";

/** The top of an app page: the name and the main link next to a screenshot, or to a large icon. */
export function AppCover({ app, children }: { app: App; children: ReactNode }) {
  const [, tone] = appGlyph(app.id, app.category);
  const { icon, screenshots } = app;
  const iconOf = { id: app.id, category: app.category, hasIcon: icon !== undefined };
  const [main, ...more] = screenshots?.files ?? [];
  return (
    <>
      <div className={`${styles.cover} ${iconStyles.tone}`} data-tone={tone}>
        <div className={styles.text}>
          {main && <AppIcon app={iconOf} />}
          <h1>{app.name}</h1>
          <p>{app.description}</p>
          {children}
        </div>
        {main ? (
          <Screenshot app={app} file={main} index={0} />
        ) : (
          <div className={icon ? styles.icon : `${styles.icon} ${styles.tilted}`}>
            <AppIcon app={iconOf} copy="large" />
          </div>
        )}
      </div>
      {more.length > 0 && (
        <ul className={styles.more}>
          {more.map((file, index) => (
            <li key={file.path}>
              <Screenshot app={app} file={file} index={index + 1} />
            </li>
          ))}
        </ul>
      )}
      {icon && <IconCredit app={app} icon={icon} />}
      {screenshots && <Credit app={app} screenshots={screenshots} />}
    </>
  );
}

function Screenshot({
  app,
  file: { width, height },
  index,
}: {
  app: App;
  file: Screenshots["files"][number];
  index: number;
}) {
  const url = `${SCREENSHOTS_URL}/${app.id}/${index + 1}.webp`;
  // Large windows run off the edge of the cover. Menus and strips would lose too much that way.
  const ratio = width / height;
  const isWindow = width >= 1000 && ratio >= 1.25 && ratio <= 2;
  return (
    <a href={url} className={isWindow ? styles.window : styles.whole}>
      <Image
        src={url}
        width={width}
        height={height}
        alt={index === 0 ? `Screenshot of ${app.name}` : `Screenshot ${index + 1} of ${app.name}`}
        preload={index === 0}
        // A static site has no server that could resize images.
        unoptimized
      />
    </a>
  );
}

/** Like the credit of the screenshots, plus the rules of projects that have some for their logo. */
function IconCredit({ app, icon }: { app: App; icon: Icon }) {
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

/** What the licenses ask for: the source, the holder, the license text and a note of changes. */
function Credit({ app, screenshots }: { app: App; screenshots: Screenshots }) {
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
