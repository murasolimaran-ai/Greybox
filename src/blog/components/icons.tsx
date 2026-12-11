import {
  BookOpen,
  Brain,
  Briefcase,
  ChartColumn,
  Cloud,
  CodeXml,
  Cpu,
  Database,
  Folder,
  Globe,
  Layers,
  Lightbulb,
  Megaphone,
  Palette,
  Rocket,
  Server,
  Shield,
  Smartphone,
  SquareTerminal,
  Wrench,
  type LucideIcon,
} from "lucide-react";

/** Icons the admin can give a category. */
export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  folder: Folder,
  brain: Brain,
  code: CodeXml,
  terminal: SquareTerminal,
  book: BookOpen,
  layers: Layers,
  server: Server,
  cloud: Cloud,
  database: Database,
  cpu: Cpu,
  palette: Palette,
  phone: Smartphone,
  shield: Shield,
  rocket: Rocket,
  chart: ChartColumn,
  globe: Globe,
  megaphone: Megaphone,
  briefcase: Briefcase,
  tool: Wrench,
  idea: Lightbulb,
};

export function CategoryIcon({ name, size = 18 }: { name: string; size?: number }) {
  const Icon = CATEGORY_ICONS[name] ?? Folder;
  return <Icon size={size} aria-hidden />;
}

const PATHS = {
  facebook:
    "M24 12a12 12 0 1 0-13.9 11.85v-8.38H7.08V12h3.02V9.36c0-2.99 1.78-4.64 4.5-4.64 1.3 0 2.67.23 2.67.23v2.94h-1.5c-1.48 0-1.95.92-1.95 1.86V12h3.32l-.53 3.47h-2.79v8.38A12 12 0 0 0 24 12Z",
  instagram:
    "M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2Zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm5.25-3.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5Z",
  reddit:
    "M22 12.1a2.2 2.2 0 0 0-3.7-1.6 10.7 10.7 0 0 0-5.6-1.8l.96-4.5 3.1.66a1.55 1.55 0 1 0 .18-1.08l-3.5-.74a.55.55 0 0 0-.65.42l-1.1 5.23a10.8 10.8 0 0 0-5.7 1.8A2.2 2.2 0 1 0 3.6 14.1a4 4 0 0 0-.05.63c0 3.27 3.8 5.92 8.5 5.92s8.5-2.65 8.5-5.92c0-.2-.02-.42-.05-.62A2.2 2.2 0 0 0 22 12.1ZM7.6 13.6a1.55 1.55 0 1 1 3.1 0 1.55 1.55 0 0 1-3.1 0Zm8.6 4.1c-1.05 1.05-3.07 1.13-4.15 1.13s-3.1-.08-4.15-1.13a.45.45 0 1 1 .64-.64c.66.66 2.08.9 3.51.9s2.85-.24 3.52-.9a.45.45 0 1 1 .63.64Zm-.3-2.55a1.55 1.55 0 1 1 0-3.1 1.55 1.55 0 0 1 0 3.1Z",
  x: "M18.24 2h3.3l-7.23 8.26L22.8 22h-6.65l-5.2-6.82L4.97 22H1.67l7.73-8.84L1.25 2H8.1l4.71 6.23L18.24 2Zm-1.16 18h1.83L7.08 3.9H5.12L17.08 20Z",
  linkedin:
    "M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05a3.74 3.74 0 0 1 3.37-1.85c3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.8 0 0 .77 0 1.73v20.54C0 23.23.8 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z",
  whatsapp:
    "M12.04 2a9.9 9.9 0 0 0-8.5 15.02L2 22l5.1-1.5A9.9 9.9 0 1 0 12.04 2Zm0 1.8a8.1 8.1 0 1 1-4.13 15.08l-.3-.18-3.02.9.92-2.94-.2-.31A8.1 8.1 0 0 1 12.04 3.8Zm-3.3 4.1c-.2 0-.5.07-.76.36-.26.28-1 .97-1 2.37s1.02 2.76 1.17 2.95c.14.19 1.98 3.16 4.9 4.3 2.42.96 2.92.77 3.45.72.53-.05 1.7-.7 1.94-1.37.24-.67.24-1.25.17-1.37-.07-.12-.26-.19-.55-.33-.29-.15-1.7-.84-1.97-.94-.26-.1-.46-.14-.65.15-.19.28-.74.93-.91 1.12-.17.19-.34.21-.62.07-.29-.15-1.22-.45-2.32-1.43a8.7 8.7 0 0 1-1.6-2c-.17-.28-.02-.44.12-.58.13-.13.29-.34.43-.5.15-.18.2-.3.29-.5.1-.18.05-.35-.02-.5-.07-.14-.65-1.56-.89-2.13-.23-.56-.47-.48-.65-.49l-.54-.01Z",
};

export type SocialName = keyof typeof PATHS;

export const SOCIAL_NAMES: Record<SocialName, string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  reddit: "Reddit",
  x: "X",
  linkedin: "LinkedIn",
  whatsapp: "WhatsApp",
};

export function SocialIcon({ name, size = 16 }: { name: SocialName; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden>
      <path d={PATHS[name]} />
    </svg>
  );
}
