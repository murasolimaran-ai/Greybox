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
    slug: "brew-and-bean", href: "https://restaurant-website-pi-seven-96.vercel.app/", number: "01", name: "Brew & Bean", category: "Coffee Shop Website",
    description: "A modern café website designed to help customers discover the menu, explore the café experience, and find everything they need before visiting.",
    overview: "A digital home for a local café where customers can quickly understand the menu, atmosphere, location, and opening hours.",
    role: "Website strategy, experience design, and frontend development.", goal: "Make it simple for customers to discover the café and take the next step toward visiting.",
    challenge: "The café needed a stronger online presence where essential information could be found without unnecessary searching.",
    solution: "Built a clear café experience around menu discovery, location, opening hours, visual storytelling, and direct contact.",
    result: "A simple and welcoming digital experience that helps customers move from discovery to visit.", image: getProjectImages("coffee-shop"),
    tools: ["React", "TypeScript", "Responsive UI"], features: ["Café Website", "Online Menu", "Location", "Customer Experience"],
  },
  {
    slug: "boundary-turf", href: "#", number: "02", name: "Boundary Turf", category: "Cricket Turf Website",
    description: "A booking-focused turf website that helps players understand the facilities, check timings, and take the next step toward reserving a cricket session.",
    overview: "A digital presence for a local cricket turf focused on making facility discovery and booking enquiries easier.",
    role: "Information architecture, booking journey design, and frontend development.", goal: "Help players quickly understand the turf, facilities, timings, and booking options.",
    challenge: "Players often need to contact the turf just to understand basic information about availability, facilities, and pricing.",
    solution: "Organized the experience around facility information, timings, pricing, location, and direct booking enquiries.",
    result: "A clearer path from discovering the turf to making a booking enquiry.", image: getProjectImages("cricket-turf"),
    tools: ["React", "TypeScript", "Contact integration"], features: ["Turf Booking", "Cricket Facility", "Availability", "Local Business"],
  },
  {
    slug: "casa-verde", href: "#", number: "03", name: "Casa Verde", category: "Restaurant Website",
    description: "A restaurant website built to make discovering the menu, dining experience, location, and reservation options simple for customers.",
    overview: "A restaurant experience designed around food discovery, atmosphere, and easy access to essential visit information.",
    role: "Content structure, visual experience design, and frontend development.", goal: "Help customers decide where to dine and make the reservation process easier.",
    challenge: "The restaurant needed one clear place where customers could understand the menu, experience, timings, and reservation options.",
    solution: "Created a structured restaurant website with menu discovery, visual storytelling, location information, timings, and reservation contact.",
    result: "A cleaner digital experience that helps customers move confidently from discovery to reservation.", image: getProjectImages("restaurant"),
    tools: ["React", "TypeScript", "Responsive UI"], features: ["Restaurant Website", "Digital Menu", "Reservations", "Location"],
  },
  {
    slug: "velocity-motors", href: "#", number: "04", name: "Velocity Motors", category: "Bike Showroom Website",
    description: "A showroom website that helps potential buyers explore motorcycles, compare key details, and take the next step toward a showroom visit.",
    overview: "A product-focused showroom experience designed around motorcycle discovery and buyer enquiries.",
    role: "Catalogue planning, product experience design, and frontend development.", goal: "Make it easier for potential buyers to discover models and understand the information they need before visiting.",
    challenge: "Customers needed to compare different models and understand key details without relying entirely on an in-person showroom visit.",
    solution: "Created a structured vehicle catalogue with model discovery, specifications, pricing information, offers, and enquiry paths.",
    result: "A clearer digital showroom experience that helps potential buyers move toward an enquiry.", image: getProjectImages("bike-showroom"),
    tools: ["React", "TypeScript", "Responsive UI"], features: ["Bike Showroom", "Vehicle Catalog", "Model Discovery", "Enquiry"],
  },
  {
    slug: "forge-fitness", href: "#", number: "05", name: "Forge Fitness", category: "Gym Website",
    description: "A fitness website designed to help people understand the gym, explore training options, and take the first step toward joining.",
    overview: "A focused fitness website that presents the gym, programs, facilities, trainers, and membership information clearly.",
    role: "Membership journey strategy, content design, and frontend development.", goal: "Help potential members understand what the gym offers and make an enquiry with confidence.",
    challenge: "New visitors needed to understand membership options, training programs, facilities, and timings before deciding to join.",
    solution: "Structured the experience around programs, membership information, facilities, trainer information, timings, and direct contact.",
    result: "A clearer online introduction to the gym that makes membership discovery easier.", image: getProjectImages("gym"),
    tools: ["React", "TypeScript", "Responsive UI"], features: ["Gym Website", "Membership", "Training Programs", "Fitness"],
  },
  {
    slug: "northline-buildworks", href: "#", number: "06", name: "Northline Buildworks", category: "Construction Company Website",
    description: "A professional construction website that presents completed work, services, capabilities, and company information clearly to potential clients.",
    overview: "A business website focused on presenting construction capabilities and completed work in a professional way.",
    role: "Business positioning, project showcase design, and frontend development.", goal: "Build trust by making services, projects, capabilities, and enquiry options easy to understand.",
    challenge: "Construction businesses often have strong offline work but lack a clear digital presentation of their capabilities.",
    solution: "Created a structured business website around services, project showcases, capabilities, company information, and enquiry.",
    result: "A professional digital presence designed to help potential clients understand the company's work and start a conversation.", image: getProjectImages("construction"),
    tools: ["React", "TypeScript", "Responsive UI"], features: ["Construction", "Project Showcase", "Services", "Lead Generation"],
  },
  {
    slug: "proedge-cricket-academy", href: "#", number: "07", name: "ProEdge Cricket Academy", category: "Cricket Academy Website",
    description: "An academy website that helps aspiring players understand training programs, coaching approach, batches, and the path to enrolment.",
    overview: "A sports academy website designed for both young players and parents researching coaching opportunities.",
    role: "Admission journey design, content structure, and frontend development.", goal: "Make programs, batches, facilities, coaching information, and admission enquiries easy to understand.",
    challenge: "Parents and players needed a clear way to understand the academy before making an admission enquiry.",
    solution: "Organized the experience around programs, age groups, coaching information, schedules, facilities, and admission contact.",
    result: "A clearer digital introduction to the academy and its training programs.", image: getProjectImages("cricket-academy"),
    tools: ["React", "TypeScript", "Responsive UI"], features: ["Cricket Academy", "Coaching Programs", "Batch Enquiry", "Sports Training"],
  },
  {
    slug: "apex-motors", href: "#", number: "08", name: "Apex Motors", category: "Car Showroom Website",
    description: "A showroom website designed to make discovering cars easier while giving potential buyers a clear path from browsing to enquiry.",
    overview: "A digital showroom experience built around vehicle discovery, model information, and customer enquiries.",
    role: "Vehicle catalogue strategy, product discovery design, and frontend development.", goal: "Help customers discover suitable models and understand key information before visiting the showroom.",
    challenge: "Potential buyers needed an easier way to explore different models and understand their options before making contact.",
    solution: "Created a vehicle catalogue with model discovery, specifications, variants, showroom information, and enquiry paths.",
    result: "A more organized digital showroom experience that makes vehicle discovery easier.", image: getProjectImages("car-showroom"),
    tools: ["React", "TypeScript", "Responsive UI"], features: ["Car Showroom", "Vehicle Catalog", "Model Discovery", "Enquiry"],
  },
  {
    slug: "cleanride-auto-care", href: "#", number: "09", name: "CleanRide Auto Care", category: "Car Wash Website",
    description: "A service-focused car wash website that helps customers understand available services, pricing, and the easiest way to book a cleaning or detailing session.",
    overview: "A local automotive service website focused on making wash and detailing packages easy to discover.",
    role: "Service catalogue planning, booking journey design, and frontend development.", goal: "Help customers quickly understand services and choose the right package.",
    challenge: "Customers often need to ask basic questions about available wash, detailing, pricing, and booking options.",
    solution: "Created a clear service catalogue with wash packages, detailing services, pricing information, location, timings, and booking contact.",
    result: "A straightforward service experience that makes choosing and enquiring about a package easier.", image: getProjectImages("car-wash"),
    tools: ["React", "TypeScript", "Responsive UI"], features: ["Car Wash", "Detailing Services", "Service Packages", "Booking"],
  },
];

export const getProject = (slug: string) => projects.find((project) => project.slug === slug);
