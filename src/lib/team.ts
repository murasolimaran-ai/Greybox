import murasolimaranPhoto from "@/assets/about_photo/murasolimaran-portrait.webp";
import murasolimaranTall from "@/assets/about_photo/murasolimaran-tall.webp";
import rokithPhoto from "@/assets/about_photo/rokith-portrait.webp";
import rokithTall from "@/assets/about_photo/rokith-tall.webp";
import { CONTACT } from "@/lib/contact";

/** The portraits are cut so both faces have the same size and height. */
export const team = [
  {
    ...CONTACT.rokith,
    role: "Co-founder · Web Developer",
    bio: "Focuses on building high-quality, scalable web applications and clean user experiences.",
    skills: ["React", "TypeScript", "Tailwind CSS", "Node.js"],
    photo: rokithPhoto,
    tallPhoto: rokithTall,
    github: "https://github.com/rokith1125-hub",
    linkedin: "https://www.linkedin.com/in/rokith-m",
  },
  {
    ...CONTACT.murasolimaran,
    role: "Co-founder · UI/UX & Frontend",
    bio: "Designs and develops modern, user-focused websites and interfaces.",
    skills: ["UI/UX", "Next.js", "Tailwind CSS", "Framer Motion"],
    photo: murasolimaranPhoto,
    tallPhoto: murasolimaranTall,
    github: "https://github.com/murasolimaran-ai",
    linkedin: "https://www.linkedin.com/in/murasoli-maran/",
  },
] as const;

export type Member = (typeof team)[number];
