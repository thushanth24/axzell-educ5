import { School } from "lucide-react";
import Image from "next/image";
import { academy } from "@/constants/academy";
import { ta } from "@/constants/tamil";

export function TeacherIntroduction() {
  if (!academy.teacher) return null;
  const { name, bio, photo } = academy.teacher;

  return (
    <section className="teacher-section panel" data-reveal="feature">
      {photo ? <Image src={photo} alt="" width={128} height={128} unoptimized /> : <span className="state-icon"><School aria-hidden="true" /></span>}
      <div><h2>{ta.teacher}</h2><h3>{name}</h3><p>{bio}</p></div>
    </section>
  );
}
