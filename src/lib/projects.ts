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
  slug: string; href: string; number: string; name: string; category: string; categories: string[]; description: string;
  overview: string; role: string; goal: string; challenge: string; solution: string; result: string;
  image: string[]; tools: string[]; features: string[];
  /** Replace after confirming whether this is a client engagement or a concept build. */
  projectStatus: "Status to confirm";
};

export const projects: Project[] = [
  {
  slug: "meridian-roast", href: "https://premiumcoffeeshop.vercel.app/", number: "01", name: "☕ Coffee Shop / Roastery", category: "Coffee Shop / Roastery", categories: ["Business", "Food"],
  description: "A small-batch coffee roastery site built around a slow, after-dark ordering experience — single-origin beans, hand-brewed cups, and an evening-only vibe.",
  overview: "A digital home for a night-focused coffee roastery, highlighting monthly single-origin roasts, the brewing bar menu, and the visit-us story.",
  role: "Website strategy, experience design, and frontend development.",
  goal: "Capture the roastery's late-night, slow-pour identity and turn browsers into orders.",
  challenge: "The roastery needed a site that felt as unhurried and considered as the coffee itself, not a generic café template.",
  solution: "Built an atmospheric site around monthly roasts, a hand-brewed drinks bar, and a simple order-by-email flow.",
  result: "A distinctive digital experience that reflects the brand's after-dark identity and drives direct orders.", image: getProjectImages("coffee-shop"),
  tools: ["React", "TypeScript", "Responsive UI"], features: ["Roastery Website", "Product Menu", "Order Flow", "Brand Storytelling"], projectStatus: "Status to confirm",
},
  {
  slug: "kolam-dining-room", href: "https://restaurant-website-pi-seven-96.vercel.app/", number: "02", name: "🍽️ Fine Dining Restaurant", category: "Fine Dining Restaurant", categories: ["Food", "Business"],
  description: "A candlelit dining room website built around a coastal South Indian tasting menu, helping diners understand the concept and book a table with confidence.",
  overview: "A digital presence for a reservation-only Chennai restaurant, focused on setting the mood, showcasing the tasting menu, and driving bookings.",
  role: "Website strategy, experience design, and frontend development.",
  goal: "Convey the fine-dining atmosphere online and make reservations effortless.",
  challenge: "The restaurant needed a site that matched its candlelit, tasting-menu identity instead of looking like a generic listings page.",
  solution: "Built an atmospheric site centered on the tasting menu, à la carte plates, ambience, and a clear reservation path.",
  result: "A refined digital experience that reflects the dining room's identity and converts visitors into bookings.", image: getProjectImages("restaurant"),
  tools: ["React", "TypeScript", "Responsive UI"], features: ["Reservation Website", "Tasting Menu", "Ambience Storytelling", "Booking Flow"], projectStatus: "Status to confirm",
},
{
  slug: "prime-detailing", href: "https://carwash-management-system.vercel.app/", number: "03", name: "🚗 Car Wash & Detailing", category: "Car Wash & Detailing", categories: ["Automotive", "Booking"],
  description: "A showroom-grade car care platform for a Velachery-based detailing business, letting customers book a wash or detailing bay slot online in under a minute.",
  overview: "A booking-first system for a car wash and detailing shop, replacing walk-in/phone bookings with fast online slot reservations.",
  role: "Product design, booking system UX, and frontend development.",
  goal: "Cut booking friction to under a minute and reduce no-shows with clear slot management.",
  challenge: "Customers had no way to check bay availability or book a slot without calling ahead.",
  solution: "Built an online booking system covering foam baths, interior deep cleans, and ceramic coating, with live slot selection.",
  result: "Customers can now book a service slot in under a minute, streamlining operations for the business.", image: getProjectImages("car-wash"),
  tools: ["React", "TypeScript", "Booking System", "Responsive UI"], features: ["Slot Booking", "Service Catalog", "Online Scheduling", "Management Dashboard"], projectStatus: "Status to confirm",
},
{
  slug: "willowfield-cricket-academy", href: "https://willowfield-cricket-academy.vercel.app/", number: "04", name: "🏏 Cricket Academy", category: "Cricket Academy", categories: ["Sports", "Business"],
  description: "A coaching academy website for a Bengaluru cricket academy, showcasing its junior pathway, batting and pace programmes, and a state-level selection record.",
  overview: "A digital presence for a cricket academy running since 1994, built to attract trial sign-ups and communicate coaching credibility.",
  role: "Website strategy, experience design, and frontend development.",
  goal: "Turn the academy's decades-long coaching record into a reason for parents and players to trial.",
  challenge: "The academy's strong track record and structured programmes weren't visible or easy to explore online.",
  solution: "Built a site around the coaching pathway, facilities (turf and indoor nets), and open trials, backed by the academy's history.",
  result: "A credible, easy-to-navigate presence that supports year-round trial sign-ups.", image: getProjectImages("cricket-academy"),
  tools: ["React", "TypeScript", "Responsive UI"], features: ["Academy Website", "Coaching Pathway", "Trials Signup", "Facilities Showcase"], projectStatus: "Status to confirm",
},
{
  slug: "turfline-sports-arena", href: "https://turfline-sports-arena.vercel.app/", number: "05", name: "⚽ Sports Turf & Courts Booking", category: "Sports Turf & Courts Booking", categories: ["Sports", "Booking"],
  description: "An hourly booking platform for a multi-sport arena, letting customers reserve cricket nets, 5-a-side football turf, badminton, and pickleball courts with instant online payment.",
  overview: "A booking system for a sports arena open 6am to midnight, covering multiple sports under one live-availability platform.",
  role: "Product design, booking system UX, and frontend development.",
  goal: "Let customers pick a sport, pick an hour, and pay online without phone calls or walk-ins.",
  challenge: "Managing bookings across four different sports facilities with real-time availability was previously manual and error-prone.",
  solution: "Built a unified booking platform with live slot availability and instant online payment across all courts and turf.",
  result: "Customers can now book and pay for a slot in a few clicks, with the arena running near-full utilization across sports.", image: getProjectImages("cricket-turf"),
  tools: ["React", "TypeScript", "Booking System", "Payment Integration"], features: ["Multi-Sport Booking", "Live Availability", "Online Payment", "Court Management"], projectStatus: "Status to confirm",  
},
{
<<<<<<< HEAD
  slug: "titan-fitness-gym", href: "https://gym-six-fitness.vercel.app", number: "06", name: "🏋️ Fitness Gym", category: "Fitness & Gym Website",
=======
  slug: "titan-fitness-gym", href: "https://gym-six-fitness.vercel.app/", number: "06", name: "🏋️ Fitness Gym", category: "Fitness Gym", categories: ["Sports", "Business"],
>>>>>>> 15975bd (Update new version)
  description: "A premium gym website featuring membership plans, trainer profiles, transformation stories, and an interactive BMI calculator to drive sign-ups.",
  overview: "A conversion-focused site for a 24/7 fitness brand, covering plans, coaches, results, and lead capture in one flow.",
  role: "Website strategy, experience design, and frontend development.",
  goal: "Turn visitors into members by making plans, trainers, and proof of results easy to compare and act on.",
  challenge: "The gym needed a high-energy site that could clearly present three membership tiers and build trust through real results.",
  solution: "Built a full-funnel site with tiered pricing, trainer bios, before/after transformations, an interactive BMI tool, and a contact form.",
  result: "A high-conversion digital presence that showcases credibility and pushes visitors toward membership sign-up.", image: getProjectImages("gym"),
  tools: ["React", "TypeScript", "Interactive Tools", "Responsive UI"], features: ["Membership Plans", "Trainer Profiles", "BMI Calculator", "Lead Capture Form"], projectStatus: "Status to confirm",
},
{
  slug: "motocycle-showroom", href: "https://cycle-showroom.vercel.app/", number: "07", name: "🚲 Bike Showroom", category: "Bike Showroom", categories: ["Automotive", "Business"],
  description: "A cycle showroom website for a 25+ year Kelambakkam business, showcasing 180+ models across kids, mountain, gear, and electric categories with WhatsApp-first enquiries.",
  overview: "A digital catalogue and enquiry channel for a long-established local cycle showroom, built to drive footfall and WhatsApp leads.",
  role: "Website strategy, experience design, and frontend development.",
  goal: "Make it easy for local riders to browse the showroom's range and reach out instantly via WhatsApp.",
  challenge: "A 26-year-old showroom with a huge in-store catalogue had no way for customers to browse or enquire online before visiting.",
  solution: "Built a filterable product catalogue across five categories with direct WhatsApp enquiry links and embedded showroom location.",
  result: "Local riders can now browse the full range and start a WhatsApp enquiry in seconds, ahead of visiting the showroom.", image: getProjectImages("bike-showroom"),
  tools: ["React", "TypeScript", "WhatsApp Integration", "Responsive UI"], features: ["Product Catalogue", "Category Filters", "WhatsApp Enquiry", "Store Locator"], projectStatus: "Status to confirm",
},
{
  slug: "aureon-buildworks", href: "https://construction-buildworks.vercel.app/", number: "08", name: "🏗️ Construction & Infrastructure", category: "Construction & Infrastructure", categories: ["Business"],
  description: "A corporate website for an 18-year-old construction firm, presenting its project portfolio, six delivery capabilities, and sustainability commitments across multiple pages.",
  overview: "A multi-page corporate presence for a construction and infrastructure company, built to communicate scale, credibility, and sector expertise to developers and public authorities.",
  role: "Website strategy, information architecture, and frontend development.",
  goal: "Position the firm as a credible, large-scale delivery partner to developers, operators, and public authorities.",
  challenge: "An established construction firm needed a corporate-grade site that could organize a large project portfolio and multiple capability areas without feeling cluttered.",
  solution: "Built a structured multi-page site covering projects, capabilities, sustainability, insights, and careers, with a dedicated project-enquiry flow.",
  result: "A credible corporate presence that showcases delivered projects and capabilities, supporting both business development and hiring.", image: getProjectImages("construction"),
  tools: ["React", "TypeScript", "Multi-page Routing"], features: ["Project Portfolio", "Capabilities Showcase", "Sustainability Reporting", "Careers Page"], projectStatus: "Status to confirm",
},
{
  
  slug: "marvel-showroom", href: "https://marvel-showroom.vercel.app/", number: "09", name: "🏎️ Marvel Car Showroom", category: "Car Showroom & Test Drive Booking", categories: ["Automotive", "Booking"],
  description: "A superhero-themed car showroom site with a multi-step test drive booking flow, letting customers pick a model, date, and time slot in a few clicks.",
  overview: "A lead-generation website for a car showroom offering Marvel-branded model variants, built around a frictionless test drive booking form.",
  role: "Website strategy, booking flow UX, and frontend development.",
  goal: "Turn site visitors into confirmed test drive bookings with a fast, guided form.",
  challenge: "The showroom needed a simple way for customers to book a test drive online without phone calls, while keeping the process fun and on-brand.",
  solution: "Built a 3-step booking form (Personal → Vehicle → Schedule) with model selection, date/time picking, and a confirmation screen with a booking ID.",
  result: "Customers can now book a free test drive in under a minute, with the showroom confirming slots within 30 minutes.", image: getProjectImages("car-showroom"),
  tools: ["HTML", "CSS", "JavaScript", "Multi-step Form"], features: ["Test Drive Booking", "Multi-step Form", "Model Selection", "Booking Confirmation"], projectStatus: "Status to confirm"
},
{
  slug: "the-cut-groom",
  href: "https://the-cut-groom.vercel.app/",
  number: "10",
  name: "✂️ Salon / Grooming Studio",
  category: "Salon / Grooming Studio", categories: ["Business"],
  description: "A modern salon and grooming studio website designed to showcase services, pricing, style-focused visuals, and an easy path for customers to make an appointment.",
  overview: "A polished digital presence for a grooming business, bringing its services, brand identity, and customer booking journey into one focused experience.",
  role: "Website strategy, UI/UX design, and frontend development.",
  goal: "Create a premium salon experience online that helps visitors quickly understand the services and move toward booking.",
  challenge: "The salon needed a professional online presence that could communicate its style and services without feeling like a generic template.",
  solution: "Built a visually focused salon website around service discovery, grooming categories, brand presentation, and clear booking actions.",
  result: "A clean and premium digital experience that makes the salon's services easier to explore and encourages appointment enquiries.",
  image: getProjectImages("salon"),
  tools: ["React", "TypeScript", "Responsive UI"],
  features: ["Salon Website", "Service Menu", "Appointment Flow", "Brand Showcase"],
  projectStatus: "Status to confirm"
},
{
  slug: "suvarna-tailors-boutique",
  href: "https://suvarna-tailors-boutique.ai.studio",
  number: "11",
  name: "👗 Tailoring & Boutique",
  category: "Tailoring & Boutique", categories: ["Business"],
  description: "A stylish boutique and tailoring website created to present custom tailoring services, fashion collections, boutique offerings, and the brand's visual identity.",
  overview: "A fashion-focused digital presence combining tailoring services and boutique presentation into a refined browsing experience.",
  role: "Website strategy, UI/UX design, and frontend development.",
  goal: "Present the boutique as a modern fashion destination while making its tailoring and collection offerings easy to explore.",
  challenge: "The business needed to communicate both its tailoring expertise and boutique identity without making the website feel cluttered.",
  solution: "Designed an editorial-style experience around fashion imagery, service discovery, collections, and clear customer enquiry actions.",
  result: "A polished boutique experience that communicates the brand's fashion identity and makes its services easier to discover.",
  image: getProjectImages("tailoring-boutique"),
  tools: ["React", "TypeScript", "Responsive UI"],
  features: ["Boutique Website", "Tailoring Services", "Fashion Showcase", "Collection Display"],
  projectStatus: "Status to confirm"
},
{
  slug: "careplus-family-clinic",
  href: "https://careplus-family-clinic.ai.studio/",
  number: "12",
  name: "🩺 Family Clinic",
  category: "Family Clinic", categories: ["Business", "Booking"],
  description: "A professional family clinic website designed to present healthcare services, doctor information, clinic facilities, and convenient appointment pathways.",
  overview: "A trustworthy digital presence for a family clinic, focused on helping patients understand available services and take the next step toward consultation.",
  role: "Website strategy, experience design, and frontend development.",
  goal: "Create a clear and reassuring healthcare website that makes essential clinic information easy for patients to find.",
  challenge: "The clinic needed to communicate its services and patient information clearly while maintaining a professional and approachable visual experience.",
  solution: "Built a structured clinic website around healthcare services, doctor information, clinic details, and appointment-focused actions.",
  result: "A clear and accessible digital experience that helps patients understand the clinic and navigate toward an appointment.",
  image: getProjectImages("clinic"),
  tools: ["React", "TypeScript", "Responsive UI"],
  features: ["Clinic Website", "Healthcare Services", "Doctor Information", "Appointment Flow"],
  projectStatus: "Status to confirm"
},
{
  slug: "ember-spice-restaurant-ecommerce",
  href: "https://ember-spice-restaurant-e-commerce.ai.studio",
  number: "13",
  name: "🍽️ Restaurant E-commerce",
  category: "Restaurant E-commerce", categories: ["Food", "E-commerce"],
  description: "A complete restaurant e-commerce experience combining food discovery, menu browsing, product selection, cart interactions, and online ordering.",
  overview: "A digital ordering platform for a restaurant, designed to take customers from discovering dishes to building an order through a focused e-commerce journey.",
  role: "Website strategy, e-commerce experience design, and frontend development.",
  goal: "Turn the restaurant website into a complete online ordering experience while keeping food discovery simple and engaging.",
  challenge: "The restaurant needed more than a traditional menu website — it required a structured digital shopping experience for browsing dishes and placing orders.",
  solution: "Built a restaurant e-commerce interface around menu categories, food products, product discovery, cart interactions, and ordering flow.",
  result: "A complete restaurant-focused shopping experience that connects the brand presentation with online food ordering.",
  image: getProjectImages("restaurant-ecommerce"),
  tools: ["React", "TypeScript", "Responsive UI"],
  features: ["Restaurant Website", "Online Menu", "E-commerce", "Cart & Ordering"],
  projectStatus: "Status to confirm"
},
{
  slug: "lumora-studios",
  href: "https://lumora-studios.ai.studio",
  number: "14",
  name: "📸 Photography Studio",
  category: "Photography Studio", categories: ["Business"],
  description: "A visual-first photography studio website built to showcase creative work, photography services, portfolio collections, and the studio's visual identity.",
  overview: "A portfolio-driven digital experience designed to let the studio's photography work become the primary focus while keeping enquiries easy to access.",
  role: "Website strategy, visual experience design, and frontend development.",
  goal: "Create an immersive photography portfolio that communicates the studio's creative quality and converts visitors into enquiries.",
  challenge: "The studio needed its photography to remain the hero of the website while still presenting services and business information clearly.",
  solution: "Created an image-led experience with strong visual hierarchy, portfolio presentation, service sections, and direct enquiry actions.",
  result: "A premium visual presence that puts the studio's work first while providing a clear path for potential clients to enquire.",
  image: getProjectImages("photo-studio"),
  tools: ["React", "TypeScript", "Responsive UI"],
  features: ["Photography Website", "Portfolio Showcase", "Studio Services", "Enquiry Flow"],
  projectStatus: "Status to confirm"
},
{
  slug: "namma-grand-mandapam",
  href: "https://mahalplace.vercel.app/",
  number: "15",
  name: "💍 Grand Mandapam / Wedding Venue",
  category: "Grand Mandapam / Wedding Venue", categories: ["Business", "Booking"],
  description: "A premium wedding and event venue website designed to showcase the mandapam, facilities, celebrations, and booking experience for weddings and special occasions.",
  overview: "A digital presence for a luxury wedding and event venue, created to help families explore the space, understand the venue experience, and enquire for their upcoming celebrations.",
  role: "Website strategy, experience design, and frontend development.",
  goal: "Turn the mandapam's physical venue experience into a premium online presence that encourages visitors to explore and enquire.",
  challenge: "The venue needed a polished digital experience that could present its space and event offerings clearly while creating a premium first impression.",
  solution: "Built a visually focused venue website around the mandapam experience, event occasions, venue presentation, and clear enquiry actions.",
  result: "A premium digital experience that helps visitors discover the venue and take the next step toward planning their event.",
  image: getProjectImages("mandapam"),
  tools: ["React", "TypeScript", "Responsive UI"],
  features: ["Wedding Venue Website", "Mandapam Showcase", "Event Information", "Booking Enquiry"],
  projectStatus: "Status to confirm"
},

];

export const getProject = (slug: string) => projects.find((project) => project.slug === slug);
