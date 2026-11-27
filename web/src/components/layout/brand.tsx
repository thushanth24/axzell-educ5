import Image from "next/image";
import Link from "next/link";
import { ta } from "@/constants/tamil";

export type BrandProps = { name: string; logo: string };

export function Brand({ name, logo, onClick }: BrandProps & { onClick?: () => void }) {
  return <Link href="/" className="brand" onClick={onClick}>
    <span className="brand-mark">
      <Image src={logo} alt="" width={48} height={48} unoptimized />
    </span>
    <span className="brand-text">
      <strong lang={name === ta.brand ? "en" : undefined}>{name}</strong>
      <small>{ta.tagline}</small>
    </span>
  </Link>;
}
