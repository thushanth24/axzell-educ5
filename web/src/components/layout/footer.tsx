import Link from "next/link";
import { siteLinks } from "@/constants/site-navigation";
import { ta } from "@/constants/tamil";
import { Brand, type BrandProps } from "./brand";

export function Footer({ name, logo }: BrandProps) {
  return (
    <footer className="site-footer">
      <div className="shell footer-inner" data-reveal="">
        <Brand name={name} logo={logo} />
        <nav className="footer-links" aria-label={ta.footerNav}>
          {siteLinks.slice(1).map(([href, label]) => <Link href={href} key={href} lang="en">{label}</Link>)}
          <Link href="/privacy" lang="en">{ta.privacy}</Link>
          <Link href="/support" lang="en">{ta.support}</Link>
          <Link href="/admin/login" lang="en">Admin sign in</Link>
        </nav>
      </div>
    </footer>
  );
}
