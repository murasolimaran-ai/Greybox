-- Starting categories and the three articles from src/lib/blog.ts.

insert into public.categories (name, slug, short_code, display_order) values
  ($gb$AI & Machine Learning$gb$, 'ai-machine-learning', 'AI', 1),
  ($gb$Web Development$gb$, 'web-development', 'WEB', 2),
  ($gb$Programming$gb$, 'programming', 'PRG', 3),
  ($gb$Research$gb$, 'research', 'RES', 4),
  ($gb$Tutorials$gb$, 'tutorials', 'TUT', 5),
  ($gb$Technology$gb$, 'technology', 'TEC', 6),
  ($gb$Reviews$gb$, 'reviews', 'REV', 7),
  ($gb$Projects$gb$, 'projects', 'PRJ', 8)
on conflict (slug) do nothing;

do $seed$
declare v_post uuid; v_translation uuid; v_revision uuid;
begin
  if exists (select 1 from public.post_translations where language = 'en' and slug = 'how-much-does-a-business-website-cost-in-india') then
    return;
  end if;
  insert into public.posts (content_type, category_id)
  values ('article', (select id from public.categories where slug = 'web-development'))
  returning id into v_post;
  insert into public.post_translations (translation_group_id, language, slug)
  values (v_post, 'en', 'how-much-does-a-business-website-cost-in-india') returning id into v_translation;
  insert into public.post_revisions (translation_id, slug, title, summary, content_html,
    source_html, toc, reading_minutes, seo_title, meta_description)
  values (v_translation, 'how-much-does-a-business-website-cost-in-india', $gb$What decides the cost of a business website in India?$gb$, $gb$A practical guide to the factors that set the price of a business website in India: pages, design, features, content and ongoing support.$gb$,
    $gb$<p>“How much will a website cost?” is the first question most business owners ask, and the honest answer is that it depends on what you need. Instead of quoting a number that would not apply to your project, this guide explains what actually moves the price so you can compare proposals sensibly.</p>
<h2 id="1-number-and-type-of-pages">1. Number and type of pages</h2>
<p>A five-page website that introduces your business is a very different job from a site with dozens of service pages, a blog and a product catalogue. Every page needs structure, design, content and testing.</p>
<h2 id="2-design-depth">2. Design depth</h2>
<p>A custom design built around your brand takes more time than adapting an existing template. Custom design is usually worth it when the website is a core way customers judge you.</p>
<h2 id="3-functionality">3. Functionality</h2>
<ul><li>Simple contact or enquiry forms are quick to add.</li><li>Booking, payments, user accounts and dashboards add design, development and testing time.</li><li>Integrations with other tools, such as payment gateways or messaging, add scope.</li><li>A full online store is a larger project than a brochure site.</li></ul>
<p>If you need an online shop, read about <a href="/services/ecommerce-website-development">e-commerce website development</a>. If you need booking or dashboards, see <a href="/services/web-application-development">web application development</a>.</p>
<h2 id="4-content">4. Content</h2>
<p>Clear text, accurate service descriptions and good photographs make a website work. If content has to be written or edited from scratch, plan time and budget for it.</p>
<h2 id="5-search-performance-and-accessibility">5. Search, performance and accessibility</h2>
<p>Technical foundations such as fast loading, good headings, unique page titles and a sitemap should not be optional extras. Ask any provider whether they are included.</p>
<h2 id="6-hosting-domain-and-support-after-launch">6. Hosting, domain and support after launch</h2>
<p>Domain registration, hosting and any ongoing maintenance are usually separate from the build. Ask what happens if something breaks or you want a change six months later.</p>
<h2 id="how-to-compare-proposals">How to compare proposals</h2>
<ul><li>Ask for a written scope listing pages, features and deliverables.</li><li>Check who owns the code and the design files at handover.</li><li>Confirm what is included after launch.</li><li>Be cautious of any price that cannot be explained by the scope.</li></ul>
<p>At Greybox we give a written quote after understanding your requirements. If you would like to talk through your project, <a href="/contact">contact us</a> or read about our <a href="/services/business-website-development">business website development</a> service.</p>$gb$,
    $gb$<p>“How much will a website cost?” is the first question most business owners ask, and the honest answer is that it depends on what you need. Instead of quoting a number that would not apply to your project, this guide explains what actually moves the price so you can compare proposals sensibly.</p>
<h2 id="1-number-and-type-of-pages">1. Number and type of pages</h2>
<p>A five-page website that introduces your business is a very different job from a site with dozens of service pages, a blog and a product catalogue. Every page needs structure, design, content and testing.</p>
<h2 id="2-design-depth">2. Design depth</h2>
<p>A custom design built around your brand takes more time than adapting an existing template. Custom design is usually worth it when the website is a core way customers judge you.</p>
<h2 id="3-functionality">3. Functionality</h2>
<ul><li>Simple contact or enquiry forms are quick to add.</li><li>Booking, payments, user accounts and dashboards add design, development and testing time.</li><li>Integrations with other tools, such as payment gateways or messaging, add scope.</li><li>A full online store is a larger project than a brochure site.</li></ul>
<p>If you need an online shop, read about <a href="/services/ecommerce-website-development">e-commerce website development</a>. If you need booking or dashboards, see <a href="/services/web-application-development">web application development</a>.</p>
<h2 id="4-content">4. Content</h2>
<p>Clear text, accurate service descriptions and good photographs make a website work. If content has to be written or edited from scratch, plan time and budget for it.</p>
<h2 id="5-search-performance-and-accessibility">5. Search, performance and accessibility</h2>
<p>Technical foundations such as fast loading, good headings, unique page titles and a sitemap should not be optional extras. Ask any provider whether they are included.</p>
<h2 id="6-hosting-domain-and-support-after-launch">6. Hosting, domain and support after launch</h2>
<p>Domain registration, hosting and any ongoing maintenance are usually separate from the build. Ask what happens if something breaks or you want a change six months later.</p>
<h2 id="how-to-compare-proposals">How to compare proposals</h2>
<ul><li>Ask for a written scope listing pages, features and deliverables.</li><li>Check who owns the code and the design files at handover.</li><li>Confirm what is included after launch.</li><li>Be cautious of any price that cannot be explained by the scope.</li></ul>
<p>At Greybox we give a written quote after understanding your requirements. If you would like to talk through your project, <a href="/contact">contact us</a> or read about our <a href="/services/business-website-development">business website development</a> service.</p>$gb$,
    $gb$[{"id":"1-number-and-type-of-pages","text":"1. Number and type of pages","level":2},{"id":"2-design-depth","text":"2. Design depth","level":2},{"id":"3-functionality","text":"3. Functionality","level":2},{"id":"4-content","text":"4. Content","level":2},{"id":"5-search-performance-and-accessibility","text":"5. Search, performance and accessibility","level":2},{"id":"6-hosting-domain-and-support-after-launch","text":"6. Hosting, domain and support after launch","level":2},{"id":"how-to-compare-proposals","text":"How to compare proposals","level":2}]$gb$, 5, $gb$What Decides the Cost of a Business Website in India?$gb$, $gb$A practical guide to the factors that set the price of a business website in India: pages, design, features, content and ongoing support.$gb$)
  returning id into v_revision;
  update public.post_translations set
    draft_revision_id = v_revision, live_revision_id = v_revision, status = 'published',
    first_published_at = '2026-12-10T00:00:00+05:30',
    content_updated_at = '2026-12-10T00:00:00+05:30'
  where id = v_translation;
end $seed$;

do $seed$
declare v_post uuid; v_translation uuid; v_revision uuid;
begin
  if exists (select 1 from public.post_translations where language = 'en' and slug = 'website-redesign-checklist') then
    return;
  end if;
  insert into public.posts (content_type, category_id)
  values ('article', (select id from public.categories where slug = 'web-development'))
  returning id into v_post;
  insert into public.post_translations (translation_group_id, language, slug)
  values (v_post, 'en', 'website-redesign-checklist') returning id into v_translation;
  insert into public.post_revisions (translation_id, slug, title, summary, content_html,
    source_html, toc, reading_minutes, seo_title, meta_description)
  values (v_translation, 'website-redesign-checklist', $gb$Website redesign checklist: when to redesign and what to protect$gb$, $gb$Should you redesign or improve your current site? A checklist of warning signs, and the SEO and content you should protect during a redesign.$gb$,
    $gb$<p>A redesign can improve how a business is presented, but it can also remove pages that were quietly bringing in visitors. This checklist helps you decide whether you need one, and what to protect if you go ahead.</p>
<h2 id="signs-it-may-be-time-to-redesign">Signs it may be time to redesign</h2>
<ul><li>The site is hard to use or read on a phone.</li><li>Visitors cannot quickly tell what you offer or how to contact you.</li><li>Pages load slowly.</li><li>The design no longer matches your brand.</li><li>Updating content is difficult or requires a developer for small changes.</li><li>The site was built on technology that is no longer maintained.</li></ul>
<h2 id="when-a-smaller-fix-is-enough">When a smaller fix is enough</h2>
<p>If the structure is sound and only a few pages are weak, improving copy, images and speed may be better value than a full rebuild.</p>
<h2 id="what-to-protect-during-a-redesign">What to protect during a redesign</h2>
<ul><li>Keep a list of every existing URL before you start.</li><li>Redirect any URL that changes to its closest new equivalent with a permanent (301) redirect.</li><li>Keep page content that already performs, and improve it rather than deleting it.</li><li>Carry over page titles and descriptions unless you are deliberately improving them.</li><li>Check Google Search Console for pages that receive impressions today.</li></ul>
<h2 id="after-launch">After launch</h2>
<ul><li>Submit the updated sitemap in Search Console.</li><li>Check for crawl errors and broken links.</li><li>Test forms, phone links and WhatsApp buttons.</li><li>Review page speed on a mobile device.</li></ul>
<p>Our <a href="/services/website-redesign">website redesign service</a> starts with an audit of your current site and a redirect plan. To discuss your site, <a href="/contact">get in touch</a>.</p>$gb$,
    $gb$<p>A redesign can improve how a business is presented, but it can also remove pages that were quietly bringing in visitors. This checklist helps you decide whether you need one, and what to protect if you go ahead.</p>
<h2 id="signs-it-may-be-time-to-redesign">Signs it may be time to redesign</h2>
<ul><li>The site is hard to use or read on a phone.</li><li>Visitors cannot quickly tell what you offer or how to contact you.</li><li>Pages load slowly.</li><li>The design no longer matches your brand.</li><li>Updating content is difficult or requires a developer for small changes.</li><li>The site was built on technology that is no longer maintained.</li></ul>
<h2 id="when-a-smaller-fix-is-enough">When a smaller fix is enough</h2>
<p>If the structure is sound and only a few pages are weak, improving copy, images and speed may be better value than a full rebuild.</p>
<h2 id="what-to-protect-during-a-redesign">What to protect during a redesign</h2>
<ul><li>Keep a list of every existing URL before you start.</li><li>Redirect any URL that changes to its closest new equivalent with a permanent (301) redirect.</li><li>Keep page content that already performs, and improve it rather than deleting it.</li><li>Carry over page titles and descriptions unless you are deliberately improving them.</li><li>Check Google Search Console for pages that receive impressions today.</li></ul>
<h2 id="after-launch">After launch</h2>
<ul><li>Submit the updated sitemap in Search Console.</li><li>Check for crawl errors and broken links.</li><li>Test forms, phone links and WhatsApp buttons.</li><li>Review page speed on a mobile device.</li></ul>
<p>Our <a href="/services/website-redesign">website redesign service</a> starts with an audit of your current site and a redirect plan. To discuss your site, <a href="/contact">get in touch</a>.</p>$gb$,
    $gb$[{"id":"signs-it-may-be-time-to-redesign","text":"Signs it may be time to redesign","level":2},{"id":"when-a-smaller-fix-is-enough","text":"When a smaller fix is enough","level":2},{"id":"what-to-protect-during-a-redesign","text":"What to protect during a redesign","level":2},{"id":"after-launch","text":"After launch","level":2}]$gb$, 5, $gb$Website Redesign Checklist: What to Fix and What to Protect$gb$, $gb$Should you redesign or improve your current site? A checklist of warning signs, and the SEO and content you should protect during a redesign.$gb$)
  returning id into v_revision;
  update public.post_translations set
    draft_revision_id = v_revision, live_revision_id = v_revision, status = 'published',
    first_published_at = '2026-12-10T00:00:00+05:30',
    content_updated_at = '2026-12-10T00:00:00+05:30'
  where id = v_translation;
end $seed$;

do $seed$
declare v_post uuid; v_translation uuid; v_revision uuid;
begin
  if exists (select 1 from public.post_translations where language = 'en' and slug = 'landing-page-vs-website') then
    return;
  end if;
  insert into public.posts (content_type, category_id)
  values ('article', (select id from public.categories where slug = 'web-development'))
  returning id into v_post;
  insert into public.post_translations (translation_group_id, language, slug)
  values (v_post, 'en', 'landing-page-vs-website') returning id into v_translation;
  insert into public.post_revisions (translation_id, slug, title, summary, content_html,
    source_html, toc, reading_minutes, seo_title, meta_description)
  values (v_translation, 'landing-page-vs-website', $gb$Landing page or full website: which does your business need?$gb$, $gb$Landing page or full website? Learn the difference, when each makes sense and how to choose for a campaign, a launch or a growing business.$gb$,
    $gb$<p>Both a landing page and a website can bring in enquiries, but they do different jobs. Choosing the right one saves money and gives visitors a clearer path.</p>
<h2 id="what-a-landing-page-is-for">What a landing page is for</h2>
<p>A landing page promotes one offer or service and asks for one action, such as a call, an enquiry or a booking. Navigation is minimal so nothing distracts from the action.</p>
<h2 id="what-a-website-is-for">What a website is for</h2>
<p>A website presents the whole business: services, background, proof, contact details and, if useful, a blog. It supports many kinds of visitors and many search topics.</p>
<h2 id="how-to-choose">How to choose</h2>
<ul><li>Promoting one campaign, event or launch? Start with a landing page.</li><li>Offering several services, or needing to build trust over time? Build a website.</li><li>Need both? Many businesses begin with a landing page and grow into a full site.</li><li>Relying on search traffic for many topics? A website with a page per service is a stronger base.</li></ul>
<h2 id="do-not-forget-the-basics">Do not forget the basics</h2>
<p>Whichever you choose, it needs to load quickly, work on a phone, and say clearly who you help and how to contact you.</p>
<p>Explore our <a href="/services/landing-page-development">landing page development</a> and <a href="/services/business-website-development">business website development</a> services, or <a href="/contact">contact Greybox</a> to talk through which fits.</p>$gb$,
    $gb$<p>Both a landing page and a website can bring in enquiries, but they do different jobs. Choosing the right one saves money and gives visitors a clearer path.</p>
<h2 id="what-a-landing-page-is-for">What a landing page is for</h2>
<p>A landing page promotes one offer or service and asks for one action, such as a call, an enquiry or a booking. Navigation is minimal so nothing distracts from the action.</p>
<h2 id="what-a-website-is-for">What a website is for</h2>
<p>A website presents the whole business: services, background, proof, contact details and, if useful, a blog. It supports many kinds of visitors and many search topics.</p>
<h2 id="how-to-choose">How to choose</h2>
<ul><li>Promoting one campaign, event or launch? Start with a landing page.</li><li>Offering several services, or needing to build trust over time? Build a website.</li><li>Need both? Many businesses begin with a landing page and grow into a full site.</li><li>Relying on search traffic for many topics? A website with a page per service is a stronger base.</li></ul>
<h2 id="do-not-forget-the-basics">Do not forget the basics</h2>
<p>Whichever you choose, it needs to load quickly, work on a phone, and say clearly who you help and how to contact you.</p>
<p>Explore our <a href="/services/landing-page-development">landing page development</a> and <a href="/services/business-website-development">business website development</a> services, or <a href="/contact">contact Greybox</a> to talk through which fits.</p>$gb$,
    $gb$[{"id":"what-a-landing-page-is-for","text":"What a landing page is for","level":2},{"id":"what-a-website-is-for","text":"What a website is for","level":2},{"id":"how-to-choose","text":"How to choose","level":2},{"id":"do-not-forget-the-basics","text":"Do not forget the basics","level":2}]$gb$, 4, $gb$Landing Page vs Website: Which Does Your Business Need?$gb$, $gb$Landing page or full website? Learn the difference, when each makes sense and how to choose for a campaign, a launch or a growing business.$gb$)
  returning id into v_revision;
  update public.post_translations set
    draft_revision_id = v_revision, live_revision_id = v_revision, status = 'published',
    first_published_at = '2026-12-10T00:00:00+05:30',
    content_updated_at = '2026-12-10T00:00:00+05:30'
  where id = v_translation;
end $seed$;
