/**
 * Selected work. Slugs drive /work/[slug] and the sitemap.
 *
 * Images are design previews of the live sites (prepared by
 * scripts/prepare-project-previews.mjs from assets-src/projects/previews/):
 *   wide 16:10 · tall 4:5 · standard 4:3 — each used where its shape fits.
 *   cover        homepage Selected Work (shape = the row's layout)
 *   thumb        16:10 frames: detail-page hero, /work list, "Next project"
 *   mobileCover  4:3 card on the mobile homepage
 */
import type { Experiment, ImageAsset, Project } from '@/types/content';

type Variant = 'wide' | 'tall' | 'standard';
/** Live-site captures (27 Nov 2026): exact pixel sizes of the three frames. */
const LIVE: Record<Variant, [number, number]> = { wide: [2400, 1500], tall: [1280, 1600], standard: [1920, 1440] };
const SIZE: Record<string, Record<Variant, [number, number]>> = {
  'halima-trading': { wide: [1586, 992], tall: [1122, 1402], standard: [1058, 794] },
  'press-d-cafe': { wide: [1586, 992], tall: [1122, 1402], standard: [1448, 1086] },
  'zinda-learn': { wide: [1586, 992], tall: [1122, 1402], standard: [1448, 1086] },
  'cafe360': LIVE,
  'shots-laundry': LIVE,
  'yeet-resto-cafe': LIVE,
};
const VIEW: Record<Variant, string> = { wide: 'desktop design', tall: 'mobile design', standard: 'homepage design' };
const image = (slug: string, title: string, v: Variant): ImageAsset => ({
  src: `/images/projects/${slug}/${v}.webp`,
  width: SIZE[slug][v][0],
  height: SIZE[slug][v][1],
  alt: `${title} website — ${VIEW[v]} preview`,
});
/** Homepage cover per layout, the 16:10 thumb, the 4:3 mobile card, and the other two shapes in the gallery. */
const images = (slug: string, title: string, cover: Variant) => ({
  cover: image(slug, title, cover),
  thumb: image(slug, title, 'wide'),
  mobileCover: image(slug, title, 'standard'),
  gallery: [image(slug, title, 'standard'), image(slug, title, 'tall')],
});
/** Live captures, each with its own description (what the frame shows). */
const liveImages = (slug: string, cover: Variant, alt: Record<Variant, string>) => {
  const img = (v: Variant): ImageAsset => ({ src: `/images/projects/${slug}/${v}.webp`, width: LIVE[v][0], height: LIVE[v][1], alt: alt[v] });
  return { cover: img(cover), thumb: img('wide'), mobileCover: img('standard'), gallery: [img('standard'), img('tall')] };
};

export const projects: Project[] = [
  {
    slug: 'cafe360',
    title: 'CAFE360',
    category: 'Creative Hospitality Website',
    type: 'Live client project',
    role: 'Creative Web Developer',
    client: 'CAFE360',
    location: 'Nad Al Sheba 1, Dubai',
    lineage: "The rebranded evolution of PRESS'D Cafe.",
    summary:
      'A creative hospitality website for a work-, pet- and diet-friendly café in Nad Al Sheba, Dubai, built around an oversized wordmark and a food-led mood selector.',
    description: [
      'The page opens on an oversized CAFE360 wordmark over a plate of food, then moves through a scrolling marquee and four sections on the café’s work, pet, diet and community values.',
      'The centrepiece is “What’s your mood”: choosing Brew, Brunch, Sugar or Snack swaps the plate and its colour. A food gallery, a “Hungry yet?” call to action and a visit section with opening hours, a map and enquiry contacts complete the site.',
    ],
    highlights: [
      'Oversized CAFE360 wordmark hero',
      'Interactive “What’s your mood” selector: Brew, Brunch, Sugar and Snack',
      'Scrolling marquee and friendly-values sections',
      'Food and beverage gallery',
      'Visit section with opening hours, map and enquiry contacts',
      'Responsive phone and desktop layouts',
    ],
    stack: ['Next.js', 'Lenis', 'Adobe Fonts'],
    liveUrl: 'https://www.cafe360.ae/',
    ...liveImages('cafe360', 'wide', {
      wide: 'CAFE360 website: “What’s your mood” selector on desktop',
      tall: 'CAFE360 website: the hero on a phone',
      standard: 'CAFE360 website: the “Hungry yet?” section on desktop',
    }),
    layout: 'wide',
    placeholder: false,
  },
  {
    slug: 'yeet-resto-cafe',
    title: 'YEET RESTO CAFÉ',
    category: 'Creative Restaurant Website',
    type: 'Live client project',
    role: 'Creative Web Developer',
    client: 'YEET RESTO CAFÉ',
    location: 'Jumeirah Village Triangle and Al Barsha, Dubai',
    summary:
      'A playful, sticker-style restaurant website for YEET RESTO CAFÉ in Dubai, with an animated marquee, outlined “WE SERVE” typography and a menu-led layout.',
    description: [
      'The red and yellow identity runs through the whole page. It opens on “Cravings? YEET it.” beside a burger, fries and drinks, then a yellow marquee repeats “Eat it. Love it. Bite it. Crunch it.”',
      'Outlined “WE SERVE” typography is filled with sticker illustrations for burgers, fries, wings and juice. The site continues with the “Good food. Loud moods.” introduction, menu and order links, and a contact section with opening hours and a live map.',
    ],
    highlights: [
      'Sticker-style red and yellow identity',
      'Animated marquee: Eat it. Love it. Bite it. Crunch it.',
      'Outlined “WE SERVE” typography with sticker illustrations',
      'Menu and order links',
      'Contact section with opening hours and a live map',
      'Responsive phone and desktop layouts',
    ],
    stack: ['Next.js', 'Lenis', 'WebGL and Canvas 2D', 'Google Maps', 'Adobe Fonts', 'Google Fonts'],
    liveUrl: 'https://www.yeetresto.com/',
    ...liveImages('yeet-resto-cafe', 'standard', {
      wide: 'YEET RESTO CAFÉ website: “Cravings? YEET it.” hero on desktop',
      tall: 'YEET RESTO CAFÉ website: the hero on a phone',
      standard: 'YEET RESTO CAFÉ website: the yellow “Eat it. Love it.” marquee on desktop',
    }),
    layout: 'medium',
    placeholder: false,
  },
  {
    slug: 'shots-laundry',
    title: 'SHOTS LAUNDRY',
    category: 'Interactive Service Website',
    type: 'Live client project',
    role: 'Creative Web Developer',
    client: 'SHOTS LAUNDRY',
    location: 'Damac Hills 2, Dubai',
    summary:
      'An interactive service website for a premium garment-care laundry in Damac Hills 2, Dubai, that tells the service story through a before-and-after garment reveal.',
    description: [
      'The site opens on “Care that goes beyond clean.” and walks through the service in full-height sections. Visitors drag down over a stained shirt to reveal the cleaned version, then meet the numbered services: washing and cleaning, deep cleaning, precision ironing, pickup and delivery, and garment care.',
      'It closes with a “Ready for a fresh start?” section that links to the contact options: WhatsApp, phone and email.',
    ],
    highlights: [
      'Before-and-after garment reveal, drag to uncover, with reset',
      'Numbered presentation of five services',
      'Full-height, section-by-section storytelling',
      'Contact options: WhatsApp, phone and email',
      'Responsive phone and desktop layouts',
    ],
    stack: ['Next.js'],
    liveUrl: 'https://www.shotslaundry.com/',
    ...liveImages('shots-laundry', 'tall', {
      wide: 'SHOTS LAUNDRY website: the before-and-after garment reveal on desktop',
      tall: 'SHOTS LAUNDRY website: “Care that goes beyond clean.” on a tablet',
      standard: 'SHOTS LAUNDRY website: “Every garment has a journey” on desktop',
    }),
    layout: 'tall',
    placeholder: false,
  },
  {
    slug: 'halima-trading',
    title: 'Halima Trading',
    category: 'Corporate Website',
    type: 'Live client project',
    role: 'Web Developer',
    client: 'Halima Trading',
    summary: 'A professional corporate website presenting the company’s brand, business offerings and online presence through a clean, responsive experience.',
    description: [
      'A corporate website focused on the company’s brand and what it offers, built to give the business a clear and credible online presence.',
      'The build centres on a responsive layout that works across devices, brand-focused presentation, straightforward navigation and good performance.',
    ],
    highlights: ['Corporate website development', 'Responsive design', 'Brand-focused digital experience', 'Website performance', 'User-friendly navigation'],
    stack: [],
    liveUrl: 'https://halimatrading.com/',
    ...images('halima-trading', 'Halima Trading', 'wide'),
    layout: 'wide',
    placeholder: false,
  },
  {
    slug: 'press-d-cafe',
    title: 'PRESS D Cafe',
    category: 'Food & Beverage / Hospitality',
    type: 'Live client project',
    role: 'Web Developer',
    client: 'PRESS D Cafe',
    location: 'Dubai, UAE',
    summary: 'A modern, brand-focused cafe website: an engaging digital experience that stays responsive, usable and easy for search engines to find.',
    description: [
      'A website for a cafe in Dubai that puts the brand first while keeping the experience fast and simple to use on any device.',
      'Built with Next.js and deployed on Vercel, with an SEO-friendly structure — metadata and sitemap included — and attention to performance.',
    ],
    highlights: ['Responsive website development', 'Brand-focused user interface', 'SEO-friendly architecture', 'Metadata and sitemap integration', 'Performance optimisation', 'Production deployment'],
    stack: ['Next.js', 'React.js', 'Vercel'],
    lineage: 'The earlier version of CAFE360, rebranded.',
    liveUrl: 'https://www.pressdcafe.ae/',
    ...images('press-d-cafe', 'PRESS D Cafe', 'tall'),
    layout: 'tall',
    placeholder: false,
  },
  {
    slug: 'zinda-learn',
    title: 'Zinda Learn',
    category: 'EdTech / E-Learning Platform',
    type: 'Live client project',
    role: 'Full Stack Developer',
    client: 'Zinda Learn',
    summary: 'A full-stack e-learning platform giving students, instructors and administrators a structured learning experience with role-based access and course management.',
    description: [
      'An e-learning platform with separate dashboards for administrators, instructors and students, covering course management, enrolment and progress tracking.',
      'Built end to end: a React and TypeScript frontend, a Node.js / Express REST API with JWT authentication and role-based authorisation on MongoDB, deployed on AWS EC2 behind an Nginx reverse proxy.',
    ],
    highlights: [
      'Role-based authentication and authorisation',
      'Admin, instructor and student dashboards',
      'Course management',
      'Student enrolment',
      'Learning progress tracking',
      'RESTful API development',
      'JWT authentication',
      'AWS cloud deployment',
      'Nginx reverse proxy',
    ],
    stack: ['React.js', 'TypeScript', 'Node.js', 'Express.js', 'MongoDB', 'JWT', 'AWS EC2', 'Nginx'],
    liveUrl: 'https://zinda-learn.com/',
    ...images('zinda-learn', 'Zinda Learn', 'standard'),
    layout: 'medium',
    placeholder: false,
  },
];

/**
 * Homepage Selected Work (desktop flight and mobile list): the first four, in
 * the order above. Every project is still listed on /work and reachable from
 * the "Next project" links.
 */
export const featuredProjects = projects.slice(0, 4);

export function getProject(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}

export function getAdjacentProject(slug: string): Project {
  const i = projects.findIndex((p) => p.slug === slug);
  return projects[(i + 1) % projects.length];
}

export const experiments: Experiment[] = [
  { slug: 'ring-field', title: 'Ring Field', medium: 'GLSL', year: '2026', span: 'wide', image: { src: '/images/playground/exp-01.webp', width: 1600, height: 1000, alt: 'Placeholder experiment: concentric rings' } },
  { slug: 'dot-weather', title: 'Dot Weather', medium: 'Canvas 2D', year: '2026', span: 'tall', image: { src: '/images/playground/exp-02.webp', width: 1000, height: 1300, alt: 'Placeholder experiment: dot grid' } },
  { slug: 'type-orbit', title: 'Type Orbit', medium: 'Three.js', year: '2025', span: 'square', image: { src: '/images/playground/exp-03.webp', width: 1200, height: 1200, alt: 'Placeholder experiment: orbiting lines' } },
  { slug: 'line-tide', title: 'Line Tide', medium: 'SVG', year: '2025', span: 'square', image: { src: '/images/playground/exp-04.webp', width: 1200, height: 1200, alt: 'Placeholder experiment: wave lines' } },
  { slug: 'grain-study', title: 'Grain Study', medium: 'GLSL', year: '2025', span: 'tall', image: { src: '/images/playground/exp-05.webp', width: 1000, height: 1300, alt: 'Placeholder experiment: grain gradient' } },
  { slug: 'soft-grid', title: 'Soft Grid', medium: 'CSS', year: '2024', span: 'wide', image: { src: '/images/playground/exp-06.webp', width: 1600, height: 1000, alt: 'Placeholder experiment: soft grid' } },
];
