import { ta } from "./tamil";

export const siteLinks = [
  ["/", ta.home],
  ["/about", ta.about],
  ["/login", ta.signIn],
] as const;

export function isSiteSectionActive(path: string, href: string) {
  if (path === href) return true;
  return href !== "/" && path.startsWith(`${href}/`);
}
