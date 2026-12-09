import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { siteLinks } from "@/constants/site-navigation";
import { ta } from "@/constants/tamil";
import { Brand, type BrandProps } from "./brand";

export function Footer({ name, logo }: BrandProps) {
  return (
    <footer className="site-footer">
      <div className="shell footer-inner">
        <div className="footer-brand">
          <Brand name={name} logo={logo} />
          <p>Daily scholarship practice in Tamil for Grade 4 and Grade 5 students.</p>
        </div>
        <nav className="footer-navigation" aria-label={ta.footerNav}>
          <div className="footer-link-group">
            <h2>Explore</h2>
            <ul>
              {siteLinks.map(([href, label]) => <li key={href}><Link href={href}>{label}</Link></li>)}
            </ul>
          </div>
          <div className="footer-link-group">
            <h2>Help</h2>
            <ul>
              <li><Link href="/support">{ta.support}</Link></li>
              <li><Link href="/privacy">{ta.privacy}</Link></li>
            </ul>
          </div>
        </nav>
      </div>
      <div className="shell footer-bottom">
        <p>© {name}</p>
        <Link href="/admin/login">Admin sign in <ArrowUpRight size={14} aria-hidden="true" /></Link>
      </div>
    </footer>
  );
}
