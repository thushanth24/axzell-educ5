import { ta } from "./tamil";

export const siteLinks = [
  ["/", ta.home], ["/practice", ta.practiceNav], ["/resources", ta.resources],
  ["/guide", ta.guideNav], ["/about", ta.about],
] as const;

export function isSiteSectionActive(path: string, href: string) {
  if (path === href) return true;
  if (href === "/practice") return /^\/(grade-[45]$|quiz\/[45](\/|$))/.test(path);
  return href !== "/" && path.startsWith(`${href}/`);
}
