const projectImages = import.meta.glob("/src/assets/projects/**/*.{jpg,jpeg,png,webp}", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

const getProjectImages = (projectName: string): string[] =>
  Object.entries(projectImages)
    .filter(([path]) => path.includes(`/projects/${projectName}/`))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, image]) => image);

export type Project = {
  slug: string; href: string; number: string; name: string; category: string; description: string;
  overview: string; role: string; goal: string; challenge: string; solution: string; result: string;
  image: string[]; tools: string[]; features: string[];
};

export const projects: Project[] = [
  {
  slug: "meridian-roast", href: "https://premiumcoffeeshop.lovable.app", number: "01", name: "☕ Coffee Shop / Roastery", category: "Coffee Roastery Website",
  description: "A small-batch coffee roastery site built around a slow, after-dark ordering experience — single-origin beans, hand-brewed cups, and an evening-only vibe.",
  overview: "A digital home for a night-focused coffee roastery, highlighting monthly single-origin roasts, the brewing bar menu, and the visit-us story.",
  role: "Website strategy, experience design, and frontend development.",
  goal: "Capture the roastery's late-night, slow-pour identity and turn browsers into orders.",
  challenge: "The roastery needed a site that felt as unhurried and considered as the coffee itself, not a generic café template.",
  solution: "Built an atmospheric site around monthly roasts, a hand-brewed drinks bar, and a simple order-by-email flow.",
  result: "A distinctive digital experience that reflects the brand's after-dark identity and drives direct orders.", image: getProjectImages("coffee-shop"),
  tools: ["React", "TypeScript", "Responsive UI"], features: ["Roastery Website", "Product Menu", "Order Flow", "Brand Storytelling"],
},
  {
  slug: "kolam-dining-room", href: "https://restaurant-website-pi-seven-96.vercel.app/", number: "02", name: "🍽️ Fine Dining Restaurant", category: "Fine Dining Restaurant Website",
  description: "A candlelit dining room website built around a coastal South Indian tasting menu, helping diners understand the concept and book a table with confidence.",
  overview: "A digital presence for a reservation-only Chennai restaurant, focused on setting the mood, showcasing the tasting menu, and driving bookings.",
  role: "Website strategy, experience design, and frontend development.",
  goal: "Convey the fine-dining atmosphere online and make reservations effortless.",
  challenge: "The restaurant needed a site that matched its candlelit, tasting-menu identity instead of looking like a generic listings page.",
  solution: "Built an atmospheric site centered on the tasting menu, à la carte plates, ambience, and a clear reservation path.",
  result: "A refined digital experience that reflects the dining room's identity and converts visitors into bookings.", image: getProjectImages("restaurant"),
  tools: ["React", "TypeScript", "Responsive UI"], features: ["Reservation Website", "Tasting Menu", "Ambience Storytelling", "Booking Flow"],
},
{
  slug: "prime-detailing", href: "https://carwash-management-system.vercel.app/", number: "03", name: "🚗 Car Wash & Detailing", category: "Car Wash & Detailing Management System",
  description: "A showroom-grade car care platform for a Velachery-based detailing business, letting customers book a wash or detailing bay slot online in under a minute.",
  overview: "A booking-first system for a car wash and detailing shop, replacing walk-in/phone bookings with fast online slot reservations.",
  role: "Product design, booking system UX, and frontend development.",
  goal: "Cut booking friction to under a minute and reduce no-shows with clear slot management.",
  challenge: "Customers had no way to check bay availability or book a slot without calling ahead.",
  solution: "Built an online booking system covering foam baths, interior deep cleans, and ceramic coating, with live slot selection.",
  result: "Customers can now book a service slot in under a minute, streamlining operations for the business.", image: getProjectImages("car-wash"),
  tools: ["React", "TypeScript", "Booking System", "Responsive UI"], features: ["Slot Booking", "Service Catalog", "Online Scheduling", "Management Dashboard"],
},
{
  slug: "willowfield-cricket-academy", href: "https://willowfield-cricket-academy.vercel.app/", number: "04", name: "🏏 Cricket Academy", category: "Sports Academy Website",
  description: "A coaching academy website for a Bengaluru cricket academy, showcasing its junior pathway, batting and pace programmes, and a state-level selection record.",
  overview: "A digital presence for a cricket academy running since 1994, built to attract trial sign-ups and communicate coaching credibility.",
  role: "Website strategy, experience design, and frontend development.",
  goal: "Turn the academy's decades-long coaching record into a reason for parents and players to trial.",
  challenge: "The academy's strong track record and structured programmes weren't visible or easy to explore online.",
  solution: "Built a site around the coaching pathway, facilities (turf and indoor nets), and open trials, backed by the academy's history.",
  result: "A credible, easy-to-navigate presence that supports year-round trial sign-ups.", image: getProjectImages("cricket-academy"),
  tools: ["React", "TypeScript", "Responsive UI"], features: ["Academy Website", "Coaching Pathway", "Trials Signup", "Facilities Showcase"],
},
{
  slug: "turfline-sports-arena", href: "https://turfline-sports-arena.vercel.app/", number: "05", name: "⚽ Sports Turf & Courts Booking", category: "Sports Facility Booking Platform",
  description: "An hourly booking platform for a multi-sport arena, letting customers reserve cricket nets, 5-a-side football turf, badminton, and pickleball courts with instant online payment.",
  overview: "A booking system for a sports arena open 6am to midnight, covering multiple sports under one live-availability platform.",
  role: "Product design, booking system UX, and frontend development.",
  goal: "Let customers pick a sport, pick an hour, and pay online without phone calls or walk-ins.",
  challenge: "Managing bookings across four different sports facilities with real-time availability was previously manual and error-prone.",
  solution: "Built a unified booking platform with live slot availability and instant online payment across all courts and turf.",
  result: "Customers can now book and pay for a slot in a few clicks, with the arena running near-full utilization across sports.", image: getProjectImages("cricket-turf"),
  tools: ["React", "TypeScript", "Booking System", "Payment Integration"], features: ["Multi-Sport Booking", "Live Availability", "Online Payment", "Court Management"],
},
{
  slug: "titan-fitness-gym", href: "https://iron-titan-build.lovable.app", number: "07", name: "🏋️ Fitness Gym", category: "Fitness & Gym Website",
  description: "A premium gym website featuring membership plans, trainer profiles, transformation stories, and an interactive BMI calculator to drive sign-ups.",
  overview: "A conversion-focused site for a 24/7 fitness brand, covering plans, coaches, results, and lead capture in one flow.",
  role: "Website strategy, experience design, and frontend development.",
  goal: "Turn visitors into members by making plans, trainers, and proof of results easy to compare and act on.",
  challenge: "The gym needed a high-energy site that could clearly present three membership tiers and build trust through real results.",
  solution: "Built a full-funnel site with tiered pricing, trainer bios, before/after transformations, an interactive BMI tool, and a contact form.",
  result: "A high-conversion digital presence that showcases credibility and pushes visitors toward membership sign-up.", image: getProjectImages("gym"),
  tools: ["React", "TypeScript", "Interactive Tools", "Responsive UI"], features: ["Membership Plans", "Trainer Profiles", "BMI Calculator", "Lead Capture Form"],
},
{
  slug: "motocycle-showroom", href: "https://cycle-nexus-io.lovable.app", number: "08", name: "🚲 Bike Showroom", category: "Bike Showroom Website",
  description: "A cycle showroom website for a 25+ year Kelambakkam business, showcasing 180+ models across kids, mountain, gear, and electric categories with WhatsApp-first enquiries.",
  overview: "A digital catalogue and enquiry channel for a long-established local cycle showroom, built to drive footfall and WhatsApp leads.",
  role: "Website strategy, experience design, and frontend development.",
  goal: "Make it easy for local riders to browse the showroom's range and reach out instantly via WhatsApp.",
  challenge: "A 26-year-old showroom with a huge in-store catalogue had no way for customers to browse or enquire online before visiting.",
  solution: "Built a filterable product catalogue across five categories with direct WhatsApp enquiry links and embedded showroom location.",
  result: "Local riders can now browse the full range and start a WhatsApp enquiry in seconds, ahead of visiting the showroom.", image: getProjectImages("bike-showroom"),
  tools: ["React", "TypeScript", "WhatsApp Integration", "Responsive UI"], features: ["Product Catalogue", "Category Filters", "WhatsApp Enquiry", "Store Locator"],
},
{
  slug: "aureon-buildworks", href: "https://aureon-buildworks.lovable.app", number: "09", name: "🏗️ Construction & Infrastructure", category: "Construction & Infrastructure Website",
  description: "A corporate website for an 18-year-old construction firm, presenting its project portfolio, six delivery capabilities, and sustainability commitments across multiple pages.",
  overview: "A multi-page corporate presence for a construction and infrastructure company, built to communicate scale, credibility, and sector expertise to developers and public authorities.",
  role: "Website strategy, information architecture, and frontend development.",
  goal: "Position the firm as a credible, large-scale delivery partner to developers, operators, and public authorities.",
  challenge: "An established construction firm needed a corporate-grade site that could organize a large project portfolio and multiple capability areas without feeling cluttered.",
  solution: "Built a structured multi-page site covering projects, capabilities, sustainability, insights, and careers, with a dedicated project-enquiry flow.",
  result: "A credible corporate presence that showcases delivered projects and capabilities, supporting both business development and hiring.", image: getProjectImages("construction"),
  tools: ["React", "TypeScript", "Multi-page Routing"], features: ["Project Portfolio", "Capabilities Showcase", "Sustainability Reporting", "Careers Page"],
},
{
  
  slug: "marvel-showroom", href: "https://marvel-showroom.vercel.app/", number: "10", name: "Marvel Car Showroom", category: "Car Showroom & Test Drive Booking Website",
  description: "A superhero-themed car showroom site with a multi-step test drive booking flow, letting customers pick a model, date, and time slot in a few clicks.",
  overview: "A lead-generation website for a car showroom offering Marvel-branded model variants, built around a frictionless test drive booking form.",
  role: "Website strategy, booking flow UX, and frontend development.",
  goal: "Turn site visitors into confirmed test drive bookings with a fast, guided form.",
  challenge: "The showroom needed a simple way for customers to book a test drive online without phone calls, while keeping the process fun and on-brand.",
  solution: "Built a 3-step booking form (Personal → Vehicle → Schedule) with model selection, date/time picking, and a confirmation screen with a booking ID.",
  result: "Customers can now book a free test drive in under a minute, with the showroom confirming slots within 30 minutes.", image: getProjectImages("car-showroom"),
  tools: ["HTML", "CSS", "JavaScript", "Multi-step Form"], features: ["Test Drive Booking", "Multi-step Form", "Model Selection", "Booking Confirmation"],
},

];

export const getProject = (slug: string) => projects.find((project) => project.slug === slug);
