/** Nearly black icons without a background of their own. Dark mode shows them on a light tile. */
export const DARK_ICONS: ReadonlySet<string> = new Set([
  "background-music",
  "blockblock",
  "oversight",
  "pomodoro",
  "ransomwhere",
  "taskexplorer",
]);

export function isDarkIcon(id: string): boolean {
  return DARK_ICONS.has(id);
}
