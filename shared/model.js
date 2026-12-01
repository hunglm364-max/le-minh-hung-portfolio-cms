/**
 * Shared content model used by the public site, the admin dashboard and the
 * Netlify Functions. Keep this file dependency-free.
 */

export const SECTION_KEYS = ["about", "approach", "work", "experience", "capabilities", "contact"];

export const BLOCK_KEYS = ["settings", "theme", "hero", "about"];

/** Case-study section types, in their suggested order. */
export const SECTION_KINDS = [
  { value: "overview", label: "Project overview" },
  { value: "background", label: "Background & context" },
  { value: "objectives", label: "Objectives" },
  { value: "research", label: "Research & analysis" },
  { value: "audience", label: "Target audience" },
  { value: "insight", label: "Consumer insight" },
  { value: "strategy", label: "Strategic direction" },
  { value: "big_idea", label: "Big idea" },
  { value: "key_message", label: "Key message" },
  { value: "execution", label: "Communication & campaign execution" },
  { value: "assets", label: "Visual assets & mockups" },
  { value: "role", label: "My role & contribution" },
  { value: "outcomes", label: "Outcomes" },
  { value: "learnings", label: "Key learnings" },
  { value: "custom", label: "Custom section" },
];

/** Recommended sections the admin checklist flags when they are missing. */
export const RECOMMENDED_KINDS = ["overview", "background", "insight", "strategy", "execution", "role", "learnings"];

export const PROJECT_TYPES = [
  {
    value: "academic",
    label: "Academic project",
    disclosure:
      "Academic project. The strategy and executions shown are proposals developed for coursework. They were not launched as a live campaign, and any KPIs are targets rather than reported results.",
  },
  {
    value: "graduation",
    label: "Graduation project",
    disclosure:
      "Graduation project. Recommendations were developed as academic work informed by the organisation’s context. They are not presented as implemented activity or measured results.",
  },
  {
    value: "research",
    label: "Academic research",
    disclosure:
      "Academic research. Findings and recommendations reflect the scope of the study and are not presented as commissioned client work.",
  },
  {
    value: "proposal",
    label: "Campaign proposal",
    disclosure: "Campaign proposal. Ideas and projections shown here were not executed, and no results are claimed.",
  },
  { value: "professional", label: "Professional work", disclosure: "" },
  { value: "personal", label: "Personal project", disclosure: "" },
];

export const COVER_TONES = [
  { value: "sand", label: "Sand", bg: "#e8d9c8", fg: "#824c36" },
  { value: "mist", label: "Mist blue", bg: "#dce2e4", fg: "#304c58" },
  { value: "sage", label: "Sage", bg: "#d9dfd0", fg: "#46543e" },
  { value: "rose", label: "Clay rose", bg: "#e7dedb", fg: "#714b49" },
  { value: "stone", label: "Stone", bg: "#e3dfd6", fg: "#3d3b36" },
];

export const HEADING_FONTS = ["Playfair Display", "Fraunces", "Cormorant Garamond", "Libre Caslon Text", "DM Serif Display", "Newsreader"];
export const BODY_FONTS = ["DM Sans", "Inter", "Manrope", "IBM Plex Sans", "Work Sans", "Source Sans 3"];

export const DEFAULT_THEME = {
  accent: "#c45d3e",
  paper: "#f4f1eb",
  ink: "#22221f",
  surface: "#eae6de",
  headingFont: "Playfair Display",
  bodyFont: "DM Sans",
};

export const typeLabel = (value) => PROJECT_TYPES.find((t) => t.value === value)?.label || "Project";
export const typeDisclosure = (value) => PROJECT_TYPES.find((t) => t.value === value)?.disclosure || "";
export const kindLabel = (value) => SECTION_KINDS.find((k) => k.value === value)?.label || "Section";

export const slugify = (value = "") =>
  String(value)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

/* ------------------------------------------------------------------ */
/* Default content: taken from the supplied portfolio content input.  */
/* It seeds the database on first use and is the public fallback if   */
/* the content API is unreachable.                                    */
/* ------------------------------------------------------------------ */

const s = (kind, body, heading = "") => ({ kind, heading: heading || kindLabel(kind), body, images: [], enabled: true });

export const DEFAULT_CONTENT = {
  schemaVersion: 1,
  settings: {
    siteTitle: "Le Minh Hung — Planning Portfolio",
    metaDescription:
      "Explore Le Minh Hung’s work in consumer research, strategic planning and marketing communications.",
    name: "Le Minh Hung",
    monogram: "H.",
    location: "Ho Chi Minh City, Vietnam",
    email: "hunglm364@gmail.com",
    phone: "",
    linkedin: "",
    resumeUrl: "",
    resumeLabel: "Download resume",
    availability: "Open to junior planning & marketing opportunities",
    footerNote: "Built around curiosity & clarity.",
    ogImage: "",
    extraLinks: [],
  },
  theme: { ...DEFAULT_THEME },
  hero: {
    eyebrow: "Marketing graduate",
    role: "Strategic Planning · Communication Planning · Marketing Strategy",
    headline: "Turning consumer understanding into *clear communication direction.*",
    intro:
      "I connect research, audience understanding and creative thinking to shape relevant marketing and communication plans. My experience spans event operations, livestream execution and content development.",
    primaryCta: { label: "Explore my work", href: "#work" },
    secondaryCta: { label: "Download resume", href: "" },
    contactCta: { label: "Let’s talk", href: "#contact" },
    image: "",
    imageAlt: "",
    footerTagline: "Research · Insight · Strategy · Execution",
  },
  about: {
    body:
      "I am a Marketing graduate from the University of Economics and Finance (UEF), interested in how brands translate business and audience challenges into meaningful communication. I enjoy exploring consumer behaviour, identifying useful insights and turning them into a clear strategic direction.\n\nAlongside academic campaign projects, I have gained hands-on experience supporting events, coordinating livestream operations, creating social content and advising customers in retail. These roles have helped me understand how a plan moves from a presentation into real execution — and why clarity, collaboration and attention to detail matter.",
    positioning:
      "Aspiring strategic and communication planner, looking for junior roles where research and audience understanding shape the work.",
    targetRoles: ["Junior Strategic Planner", "Junior Communication Planner", "Marketing / Digital Marketing Planner", "Planning Executive"],
    interests: ["Consumer insights", "Campaign planning", "Integrated marketing communications", "Communication strategy"],
    facts: [
      { label: "Education", value: "Marketing, University of Economics and Finance (UEF)" },
      { label: "Based in", value: "Ho Chi Minh City, Vietnam" },
      { label: "Hands-on in", value: "Event operations, livestream operations, content creation, customer engagement" },
    ],
    image: "",
    imageAlt: "",
  },
  sections: [
    {
      key: "about", enabled: true, showInNav: true, navLabel: "About", kicker: "A little context",
      eyebrow: "The person behind the process",
      heading: "Curious about people. Focused on the *why* behind the work.", intro: "", note: "",
    },
    {
      key: "approach", enabled: true, showInNav: true, navLabel: "Approach", kicker: "From question to direction",
      eyebrow: "",
      heading: "Good planning starts\nwith *better questions.*",
      intro: "A practical way of thinking that keeps the audience, the brand and the business challenge in the same conversation.",
      note: "",
    },
    {
      key: "work", enabled: true, showInNav: true, navLabel: "Selected work", kicker: "Strategy, research & communication",
      eyebrow: "",
      heading: "Ideas with a\n*reason behind them.*",
      intro: "A selection of academic projects and practical work. Each case notes its context, so proposed strategies are never confused with campaigns that were actually launched.",
      note: "Academic projects are identified as such. Proposed objectives, plans and recommendations are not presented as actual campaign results.",
    },
    {
      key: "experience", enabled: true, showInNav: true, navLabel: "Experience", kicker: "Learning through delivery",
      eyebrow: "",
      heading: "Where ideas meet\n*real-world details.*",
      intro: "Working close to execution has shaped how I think about planning: clear direction matters, but so does the ability to make it work with people, timelines and constraints.",
      note: "",
    },
    {
      key: "capabilities", enabled: true, showInNav: true, navLabel: "Capabilities", kicker: "What I bring to the table",
      eyebrow: "",
      heading: "Skills shaped by\n*study and practice.*",
      intro: "Capabilities built through academic campaign projects and hands-on work in events, livestreams, content and retail.",
      note: "",
    },
    {
      key: "contact", enabled: true, showInNav: true, navLabel: "Contact", kicker: "Open to a conversation",
      eyebrow: "Have a question, a brief or an opportunity?",
      heading: "Let’s make\nthe *why* matter.", intro: "", note: "",
    },
  ],
  approach: [
    { title: "Research & market understanding", prompt: "What is really happening in the category?", description: "Clarify the business or communication challenge, category dynamics and competitive landscape before forming a point of view.", enabled: true },
    { title: "Consumer & audience insights", prompt: "Why do people behave the way they do?", description: "Explore audience behaviour, needs and barriers to find a human tension worth addressing.", enabled: true },
    { title: "Strategic direction", prompt: "Where should the brand focus?", description: "Translate the insight into positioning and a clear choice about what the brand should stand for.", enabled: true },
    { title: "Communication planning", prompt: "What do we say, and where?", description: "Shape the communication idea, key message and the role each channel and touchpoint plays.", enabled: true },
    { title: "Campaign execution", prompt: "How does the plan come to life?", description: "Turn the plan into practical content directions, activation touchpoints and timelines that a team can deliver.", enabled: true },
    { title: "Measurement & learning", prompt: "How will we know it worked?", description: "Set clear ways to evaluate the plan, then use what is learned to refine the next step.", enabled: true },
  ],
  projects: [
    {
      slug: "sunplay-imc-campaign",
      title: "Sunplay · Integrated Marketing Communications Campaign",
      brand: "Sunplay",
      category: "IMC strategy",
      projectType: "academic",
      year: "2026",
      summary: "A summer communication proposal built around accessible sun protection and everyday relevance for young consumers.",
      role: "",
      disclosure: "",
      coverImage: "", coverAlt: "", coverTone: "sand", coverTitle: "SUNPLAY",
      tags: ["Consumer Insight", "IMC Planning", "KOL/KOC Direction", "UGC", "Brand Activation"],
      links: [],
      status: "published", listed: true,
      sections: [
        s("overview", "An academic integrated marketing communications (IMC) proposal for Sunplay, built around accessible sun protection and everyday relevance for young consumers."),
        s("background", "Develop an integrated communication direction that makes Sunplay feel approachable to young consumers while reinforcing the importance of daily sun protection.", "Challenge & context"),
        s("audience", "Price-conscious young consumers, for whom daily sun protection needs to feel worthwhile, simple and within reach."),
        s("insight", "For price-conscious young consumers, sun protection needs to feel both worthwhile and easy to adopt. A relevant message should reduce the sense that skincare is complicated or out of reach."),
        s("strategy", "The proposed direction centred on accessible product value and everyday skin confidence, supported by a clear audience focus and a consistent campaign message."),
        s("execution", "The plan included:\n\n- A UGC challenge\n- KOL/KOC content direction\n- Social communication\n- Brand activation\n- Supporting point-of-sale materials (POSM)\n\nThese were developed as strategic recommendations, not as a launched campaign.", "Proposed execution"),
        s("learnings", "This project strengthened my ability to connect consumer considerations with a campaign platform and a coordinated set of communication touchpoints."),
      ],
    },
    {
      slug: "uef-digital-recruitment-campaign",
      title: "UEF · Digital Marketing Recruitment Campaign",
      brand: "University of Economics and Finance (UEF)",
      category: "Digital marketing",
      projectType: "academic",
      year: "2025",
      summary: "A Facebook-led lead generation plan designed to support prospective students through the university consideration journey.",
      role: "",
      disclosure: "",
      coverImage: "", coverAlt: "", coverTone: "mist", coverTitle: "UEF",
      tags: ["Digital Strategy", "Lead Generation", "Facebook", "Content Planning", "Chatbot"],
      links: [],
      status: "published", listed: true,
      sections: [
        s("overview", "An academic digital recruitment plan for UEF, using Facebook as the lead channel to help prospective students move from discovering programme information to submitting an enquiry."),
        s("background", "Create a practical digital recruitment approach that helps prospective students discover programme information and take the next step towards submitting an enquiry.", "Challenge & context"),
        s("audience", "Prospective students who are comparing study options and looking for accessible, timely programme information."),
        s("insight", "Prospective students need accessible, timely answers while comparing study options. Reducing friction between content discovery and enquiry is important to lead generation."),
        s("strategy", "The proposed journey connected informative social content with Facebook Lead Forms and a Messenger chatbot, using each touchpoint to move audiences from awareness towards enquiry."),
        s("execution", "The project covered:\n\n- Content planning\n- Facebook advertising considerations\n- Livestream support\n- A lead-generation flow using Facebook Lead Forms and a Messenger chatbot\n\nThe KPI framework was set as a campaign target, not reported performance.", "Proposed execution"),
        s("learnings", "I learned to connect channel roles, content needs and conversion actions within a focused digital campaign plan."),
      ],
    },
    {
      slug: "ecommerce-platform-consumer-research",
      title: "E-commerce · Platform & Consumer Experience Research",
      brand: "E-commerce platforms",
      category: "Market research",
      projectType: "research",
      year: "2025",
      summary: "A comparative study exploring platform experience, consumer behaviour, shoppertainment and the online customer journey.",
      role: "",
      disclosure: "",
      coverImage: "", coverAlt: "", coverTone: "sage", coverTitle: "E-COMMERCE",
      tags: ["Market Research", "Consumer Behaviour", "Competitor Analysis", "Customer Journey"],
      links: [],
      status: "published", listed: true,
      sections: [
        s("overview", "A comparative academic study of how major e-commerce platforms shape the shopping experience, covering platform positioning, shoppertainment and the online customer journey."),
        s("background", "Understand how major e-commerce platforms shape shopping experiences and identify factors that can influence consumer evaluation and behaviour.", "Research question"),
        s("research", "The research used competitor review, segmentation, consumer behaviour and e-service quality perspectives to organise observations into a structured analysis.", "Method & analysis"),
        s("insight", "The shopping journey is shaped by more than price or product range; content, platform convenience, trust and interactive experiences also influence how consumers evaluate a purchase.", "Key observation"),
        s("outcomes", "The work examined:\n\n- Platform positioning\n- Shoppertainment\n- Customer journey observations\n- Sustainability considerations\n\nRecommendations were then developed within the research scope.", "Research output"),
        s("learnings", "This project developed my research discipline and my ability to structure qualitative observations into useful strategic considerations."),
      ],
    },
    {
      slug: "sihub-innovation-event-communication",
      title: "SIHUB · Innovation Event Communication Strategy",
      brand: "Startup and Innovation Hub of Ho Chi Minh City (SIHUB)",
      category: "Communication strategy",
      projectType: "graduation",
      year: "2026",
      summary: "Communication recommendations for innovation events, connecting event experience with an integrated audience journey.",
      role: "",
      disclosure: "",
      coverImage: "", coverAlt: "", coverTone: "rose", coverTitle: "SIHUB",
      tags: ["Event Marketing", "IMC", "7Ps", "AISAS", "Communication Planning"],
      links: [],
      status: "published", listed: true,
      sections: [
        s("overview", "A graduation project developing communication recommendations for innovation events, informed by the SIHUB context."),
        s("background", "Explore how communication can make innovation events more visible, understandable and engaging for relevant audiences.", "Challenge & context"),
        s("insight", "An event is not only a one-day experience. Audience expectations are shaped before attendance, during the event and through post-event communication.", "Audience insight"),
        s("strategy", "The project applied marketing and communication frameworks, including the 7Ps, IMC and AISAS, to organise recommendations across the event journey."),
        s("execution", "The analysis considered audience touchpoints, communication channels, message consistency and the role of the event experience. The recommendations were developed as an academic project informed by the SIHUB context.", "Recommendations"),
        s("learnings", "The project helped me connect service marketing, audience journeys and integrated communication planning in an event context."),
      ],
    },
  ],
  experience: [
    {
      role: "Event Intern · Event Operations & Communication Support",
      organisation: "Startup and Innovation Hub of Ho Chi Minh City (SIHUB)",
      period: "2025 — 2026", employmentType: "Internship", category: "Professional experience", location: "",
      description: "Supported the preparation and on-site operation of events and programmes, coordinated operational tasks with internal teams and partners, guided attendees and helped resolve issues during delivery.",
      enabled: true,
    },
    {
      role: "Livestream Operations", organisation: "Cross Ease Agency",
      period: "2026", employmentType: "", category: "Professional experience", location: "",
      description: "Supported livestream campaign operations by coordinating with hosts and internal teams, monitoring run-of-show progress, managing product pinning and responding to operational issues in real time.",
      enabled: true,
    },
    {
      role: "Livestream Host", organisation: "P-EMIC",
      period: "2025 — 2026", employmentType: "", category: "Professional experience", location: "",
      description: "Hosted TikTok livestream sessions to introduce products, interacted with viewers and adapted product communication based on audience questions and engagement.",
      enabled: true,
    },
    {
      role: "Sales Associate", organisation: "HẠC – Natural Beauty Care",
      period: "2024 — 2025", employmentType: "", category: "Professional experience", location: "",
      description: "Advised customers, including international visitors, supported product presentation and adapted communication to different customer needs.",
      enabled: true,
    },
    {
      role: "Freelance Content Creator", organisation: "Independent",
      period: "Freelance", employmentType: "Freelance", category: "Project-based experience", location: "",
      description: "Planned weekly and monthly social content, created day-to-day Facebook and Instagram posts, developed simple visuals and maintained publishing schedules.",
      enabled: true,
    },
  ],
  skills: [
    {
      title: "Strategic thinking & campaign planning", description: "", enabled: true,
      items: [
        { name: "Campaign planning", description: "" },
        { name: "IMC planning", description: "Developed in academic campaign projects" },
        { name: "Strategic direction & positioning", description: "" },
        { name: "KOL/KOC concept development", description: "Academic and project-based" },
      ],
    },
    {
      title: "Market research & consumer insights", description: "", enabled: true,
      items: [
        { name: "Market & competitor research", description: "" },
        { name: "Consumer behaviour analysis", description: "" },
        { name: "Audience segmentation", description: "" },
        { name: "Insight development", description: "" },
      ],
    },
    {
      title: "Communication planning", description: "", enabled: true,
      items: [
        { name: "Communication direction", description: "" },
        { name: "Channel roles & audience journeys", description: "Including IMC and AISAS frameworks" },
        { name: "Message consistency across touchpoints", description: "" },
      ],
    },
    {
      title: "Content development", description: "", enabled: true,
      items: [
        { name: "Content direction", description: "" },
        { name: "Weekly & monthly social content plans", description: "" },
        { name: "Facebook & Instagram posts", description: "" },
        { name: "Simple social visuals", description: "" },
      ],
    },
    {
      title: "Project & event coordination", description: "", enabled: true,
      items: [
        { name: "Project coordination", description: "" },
        { name: "Event operations", description: "" },
        { name: "Livestream operations", description: "" },
        { name: "Cross-functional collaboration", description: "" },
      ],
    },
    {
      title: "Performance monitoring & reporting", description: "", enabled: true,
      items: [
        { name: "KPI framework setting", description: "Campaign targets in academic projects" },
        { name: "Real-time run-of-show monitoring", description: "Livestream operations" },
        { name: "Publishing schedule tracking", description: "Freelance content work" },
      ],
    },
    {
      title: "Tools & platforms", description: "", enabled: true,
      items: [
        { name: "Microsoft Excel", description: "" },
        { name: "Microsoft PowerPoint", description: "" },
        { name: "Microsoft Office", description: "" },
        { name: "Canva", description: "" },
        { name: "CapCut", description: "" },
        { name: "Facebook & Instagram", description: "Content publishing" },
        { name: "TikTok Live", description: "Livestream hosting" },
      ],
    },
  ],
};
