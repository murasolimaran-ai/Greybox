export type Language = "en" | "tl";
export const LANGUAGES: Language[] = ["en", "tl"];
export const LANGUAGE_NAMES: Record<Language, string> = { en: "English", tl: "Tanglish" };

export type Asset = {
  id: string;
  path: string;
  width: number | null;
  height: number | null;
  alt: string;
  caption: string;
  credit: string;
  focalX: number;
  focalY: number;
  variants: { w: number; path: string }[];
};

export type Card = {
  id: string;
  language: Language;
  slug: string;
  title: string;
  summary: string;
  publishedAt: string;
  updatedAt: string;
  readingMinutes: number;
  likes: number;
  category: { name: string; slug: string } | null;
  author: string | null;
  image: Asset | null;
};

export type Author = { name: string; title: string; bio: string; photoPath: string | null };
export type TocItem = { id: string; text: string; level: number };

export type Article = Card & {
  groupId: string;
  html: string;
  css: string;
  toc: TocItem[];
  seoTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  noindex: boolean;
  featured: Asset | null;
  ogImage: Asset | null;
  authorProfile: Author | null;
  tags: { name: string; slug: string }[];
  /** Published versions in the other language. */
  translations: { language: Language; slug: string; noindex?: boolean }[];
  related: Card[];
  previous: { slug: string; title: string } | null;
  next: { slug: string; title: string } | null;
};

export type Category = {
  name: string;
  slug: string;
  description: string;
  icon: string;
  imagePath: string | null;
  seoTitle: string;
  seoDescription: string;
  count: number;
};

export type TopCategory = Pick<Category, "name" | "slug" | "icon" | "count">;

export type Brand = Partial<
  Record<
    | "companyName"
    | "companyDescription"
    | "logoPath"
    | "websiteUrl"
    | "facebook"
    | "instagram"
    | "reddit"
    | "x"
    | "linkedin"
    | "profile",
    string
  >
> & {
  /** False when the admin switched the GreyBox profile icon off. */
  showProfile?: boolean;
};

/** Header and footer data, loaded once for every blog page. */
export type Site = {
  brand: Brand;
  about: string | null;
  author: Author | null;
  articleCount: number;
  topCategories: TopCategory[];
  categories: Category[];
};

export type CategoryPage = {
  category: Category;
  pinned: Card[];
  total: number;
  items: Card[];
};

export type Home = {
  featured: Card | null;
  supporting: Card[];
  newest: Card[];
  pinned: Card[];
  latest: Card[];
  popular: Card[];
  trending: Card[];
  categories: Category[];
  author: Author | null;
  about: string | null;
};

export type ArticleList = { total: number; items: Card[] };
