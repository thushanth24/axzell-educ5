import { ta } from "./tamil";

const teacherName = process.env.ACADEMY_TEACHER_NAME?.trim();
const teacherBio = process.env.ACADEMY_TEACHER_BIO?.trim();
const customLogo = process.env.ACADEMY_LOGO_PATH?.trim();

export const academy = {
  name: process.env.ACADEMY_NAME?.trim() || ta.brand,
  logo: customLogo || "/images/axzell-mark.webp",
  logoLockup: customLogo || "/images/axzell-logo.webp",
  teacher: teacherName && teacherBio
    ? { name: teacherName, bio: teacherBio, photo: process.env.ACADEMY_TEACHER_PHOTO_PATH?.trim() }
    : null,
};
