import { FileText } from "lucide-react";

import { useSite } from "@/blog/layouts/BlogLayout";
import { Avatar } from "./ArticleCard";
import { BrandLogo } from "./TopBar";

export function AboutCard() {
  const { brand, author, articleCount } = useSite();
  const company = brand.companyName || "GreyBox Technologies";
  return (
    <section className="gb-about gb-section" aria-labelledby="about-greybox">
      <BrandLogo brand={brand} size={64} lazy />
      <div>
        <h2 id="about-greybox">About {company}</h2>
        {brand.companyDescription && <p>{brand.companyDescription}</p>}
        {author && (
          <div className="gb-about-author">
            <Avatar author={author} />
            <p>
              <strong>{author.name}</strong>
              {author.title && ` · ${author.title}`}
              {author.bio && <span>{author.bio}</span>}
            </p>
          </div>
        )}
      </div>
      <div className="gb-count">
        <FileText size={22} aria-hidden />
        <strong>{articleCount}</strong>
        <span>{articleCount === 1 ? "Article" : "Articles"} Published</span>
      </div>
    </section>
  );
}
