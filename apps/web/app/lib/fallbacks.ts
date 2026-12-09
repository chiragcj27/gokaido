// Placeholder data shown when the API is down or has nothing to show yet (empty catalogue, no
// bestsellers flagged, nothing saved in admin). Every dynamic section falls back to these instead of
// rendering empty — they go away on their own once real data exists. Tracked in DUMMY_DATA.md.
import type { RelatedProduct } from "./pdp/types";
import type { GokaidoEvent } from "./events";
import type { Store } from "./stores";

const DUMMY_IMAGE = "/card/card-sample.png";

export const DUMMY_COLORS = [
  { name: "Red", hex: "#c8102e" },
  { name: "White", hex: "#f5f5f5" },
  { name: "Blue", hex: "#1f4fbf" },
];

/** Product card placeholders, numbered so paginated lists visibly change page to page. */
export function dummyProducts(count: number, prefix = "dummy-product", numbered = false): RelatedProduct[] {
  return Array.from({ length: count }, (_, i) => ({
    key: `${prefix}-${i + 1}`,
    slug: `${prefix}-${i + 1}`,
    title: numbered ? `Lorem ipsum ${i + 1}` : "Lorem ipsum",
    subtitle: "Lorem ipsum",
    imageSrc: DUMMY_IMAGE,
    price: 2499,
    mrp: 3499,
    colors: DUMMY_COLORS,
  }));
}

export interface StoreCategory {
  name: string;
  slug: string;
  image: string | null;
  /** Where the category links — the sample collection page for dummies. */
  href: string;
}

// Order matters for the homepage ring: index 0 starts front-and-centre and the ring wraps, so
// the last entries sit to its left.
export const DUMMY_CATEGORIES: StoreCategory[] = ["Karate", "Taekwondo", "Jujutsu", "MMA", "Boxing"].map(
  (name) => ({
    name,
    slug: name.toLowerCase(),
    image: null,
    href: "/collections",
  }),
);

export const DUMMY_TRENDING_SEARCHES = [
  "Karate Gi",
  "Boxing Gloves",
  "Head Guard",
  "Shin Guards",
  "Taekwondo Dobok",
  "Mouth Guard",
  "Belts",
];

/** Floating WhatsApp button until Admin → Homepage has a number — the design's placeholder store phone. */
export const DUMMY_WHATSAPP_NUMBER = "919820222848";
export const DUMMY_WHATSAPP_MESSAGE = "Hi Gokaido! I have a question about your products.";

/** Category ring / card image when a category has none uploaded. */
export const CATEGORY_PLACEHOLDER_IMAGE = "/dummy/product-placeholder.png";

// /our-franchise store list when the API is down or has no stores yet — the
// list from the design. Every phone number in the design is the same
// placeholder; real numbers come from Admin → Stores.
export const DUMMY_STORES: Store[] = (
  [
    { city: "Mumbai", address: "GROUND FLOOR, SHOP NO 5, 136-B DECCAN CHAMBER BUILDING, J.S.S ROAD, GIRGAUM, MUMBAI, MUMBAI, MAHARASHTRA, 400004", isHeadOffice: true },
    { city: "Panvel", address: "4, Plot 29, Silver Crest - Geomatrix - Sector-25, near Khandeshwar railway station, Navi Mumbai, Kamothe-Panvel 410209 Maharashtra, KAMOTHE (Akshar bldg)" },
    { city: "Kalyan", address: "SHOP NO. 16, D - WING, REGENCY PARK, HAJI MALANG ROAD, CHAKKI NAKA, KALYAN, Maharashtra 421306" },
    { city: "Pune", address: "TARA SHOPPING MALL, OPP RAHEJA HANDLOOMS, NEAR KAST SAREE, RAVIVAR PETH,SHOP NO305-A PUNE. Maharashtra" },
    { city: "Kolhapur", address: "R.S.NO.1037/A, “SOLITAIRE-1”, APARTMENT, SHOP NO.3,GROUND FLOOR, IN-FRONT OF SHRI LAWN, RADHANAGARI ROAD, NAVI VASHI NAKA, KOLHAPUR, Maharashtra - 416012" },
    { city: "Indore", address: "36 SHRI SHRI VINAYAK TOWENSHIP, BICHOLI ROAD,DEVGURADIYA INDORE, Madhya Pradesh, INDORE, 452001" },
    { city: "Surat", address: "PRIME SHOPPERS, 308, 3RD FLOOR, OPP. SAFAL SQUARE, UDHNA MAGDALLA ROAD, VESU , SURAT, Gujarat 395007" },
    { city: "Baroda", address: "PRIME SHOPPERS, 308, 3RD FLOOR, OPP. SAFAL SQUARE, UDHNA MAGDALLA ROAD, VESU , SURAT, Gujarat 395007" },
    { city: "Goa", address: "Araujo Apartment, Nr Dempo Odysse Building, Next to St Andru Church, Vasco - Goa 403802" },
    { city: "West Bengal", address: "597 S. K NAGAR NAYA BASTI RISHRA , POST : PRAVASNAGAR , HOOGHLY - 712249 West Bengal" },
    { city: "Kerala", address: "POST EDAMUTTAM , BOOKING PERIJANAM, KERLA, EDAMUTTAM, 680568" },
    { city: "Tamil Nadu", address: "43 - A THANTHAI PERIYAR NAGAR, KUNDRA THUR ROAD, KUMANCHAVDI, CHENNAI, Tamil Nadu 600056" },
    { city: "Vishakhapatnam", address: "31-26-6/3/1, 1ST FLOOR Sri Krishna nagar road no 6, Duvvada railway station road, VISHAKHAPATTANAM Andhra Pradesh, 530046" },
    { city: "Assam", address: "2ND FLOOR, NESSA COMPLEX,  OPP. PNB BANK, G.S ROAD, ULUBARI CHARAIL ROAD, ULUBARI, GUWAHATI, Assam - 781007" },
    { city: "Raipur", address: "Shop No. - 5 ,Market Complex , Phase 1 , Capital Homes Behind Science Centre , Saddu , Raipur , C.G . - 492014" },
  ] as { city: string; address: string; isHeadOffice?: boolean }[]
).map((s, i) => ({
  id: `dummy-store-${i}`,
  city: s.city,
  name: `Gokaido ${s.city}`,
  address: s.address,
  hours: null,
  phone: "9820222848",
  image: null,
  directionsUrl: null,
  isHeadOffice: s.isHeadOffice ?? false,
}));

/**
 * Placeholder blog posts for `/blogs` while no post is published (or the API is down).
 * Images reuse existing site photography; copy is filler, not client content.
 */
const DUMMY_BLOG_IMAGES = [
  "/hero/hero.webp",
  "/our-franchise/store-interior.webp",
  "/about/founders.webp",
  "/about/founder-note-front.webp",
  "/franchise/boardroom.webp",
  "/franchise/storefront.webp",
  "/franchise/office.webp",
];

const DUMMY_BLOG_TITLES = [
  "Made to Change the Game: Inside Gokaido's New Competition Karate Gi",
  "How to Choose the Right Karate Gi for Training and Tournaments",
  "From Mumbai to Mauritius: Gokaido Opens Its Newest Franchise Store",
  "Five Decades on the Mat: The Story Behind Gokaido Since 1975",
  "Boxing Gloves 101: Picking the Right Weight for Your Training",
  "Taekwondo Protective Gear: What Every Beginner Needs",
  "Caring for Your Gi: Washing, Drying and Storage Tips",
  "Meet the Athletes: Gokaido-Sponsored Champions of 2026",
  "Behind the Stitch: How a Gokaido Belt Is Made",
  "Sizing Guide: Finding the Perfect Fit for Kids' Uniforms",
  "Hand Wraps vs. Inner Gloves: Which Should You Use?",
  "Gokaido at the National Karate Championship 2026",
  "Building Your First Dojo Kit on a Budget",
];

const DUMMY_BLOG_BODY = `
<p>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.</p>
<h2>Lorem ipsum dolor</h2>
<p>Duis aute irure dolor in <strong>reprehenderit in voluptate</strong> velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.</p>
<ul><li>Curabitur pretium tincidunt lacus</li><li>Nulla gravida orci a odio</li><li>Nullam varius, turpis et commodo pharetra</li></ul>
<blockquote><p>Integer in mauris eu nibh euismod gravida.</p></blockquote>
<p>Est eros bibendum elit, nec luctus magna felis sollicitudin mauris.</p>
`.trim();

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const DUMMY_BLOG_POSTS = DUMMY_BLOG_TITLES.map((title, i) => {
  const published = new Date(Date.UTC(2026, 8, 17 - i * 3, 6));
  return {
    slug: slugify(title),
    title,
    excerpt: null,
    image: DUMMY_BLOG_IMAGES[i % DUMMY_BLOG_IMAGES.length],
    author: "Team Gokaido",
    tags: [],
    publishedAt: published.toISOString(),
    content: DUMMY_BLOG_BODY,
    metaTitle: null,
    metaDescription: null,
  };
});

const LOREM_ABOUT =
  "About event: lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.";

/** /events placeholders: WGKF 2026 has real text (borrowed photos); the rest are "Event Name" filler. */
export const DUMMY_EVENTS: GokaidoEvent[] = [
  {
    id: "dummy-wgkf-2026",
    slug: "8th-wgkf-world-goju-ryu-championship-2026",
    year: "2026",
    category: "World Championship",
    name: "8th WGKF World Goju Ryu Championship",
    about:
      "The world of Goju Ryu comes to India. A global celebration of karate, discipline, technique and the spirit of Goju Ryu, bringing athletes and karate communities together on one stage. Gokaido is proud to sponsor the championship.",
    dates: "5–10 October 2026",
    place: "Shree Shiv Chhatrapati Sports Complex, Mahalunge, Pune, Maharashtra",
    sport: "Karate (Goju Ryu)",
    recognition: "Official sponsor",
    hostedBy: "Indian Goju Ryu Karate Do Association",
    // Placeholder photos until the WGKF shoot is uploaded.
    images: [
      { src: "/about/timeline/photo-2003.webp", alt: "Karate athletes on the championship stage" },
      { src: "/about/timeline/photo-2017.png", alt: "Championship crowd" },
      { src: "/about/timeline/photo-2022.webp", alt: "Gokaido stall at the championship" },
      { src: "/about/founders.webp", alt: "Gokaido team at the championship" },
      { src: "/about/timeline/photo-2025.webp", alt: "Championship felicitation" },
      { src: "/about/timeline/photo-2005.webp", alt: "Gokaido equipment on display" },
      { src: "/about/timeline/photo-1990.webp", alt: "Athletes with Gokaido gear" },
      { src: "/about/timeline/photo-2014.webp", alt: "Award presentation" },
    ],
  },
  {
    id: "dummy-event-1",
    slug: "sample-event-1",
    year: "2025",
    category: "National Championship",
    name: "Event Name",
    about: LOREM_ABOUT,
    place: "Address — India",
    sport: "Karate",
    recognition: "Lorem ipsum dolor sit amet, consectetur adipiscing elit",
    images: [
      { src: "/about/timeline/photo-2025.webp", alt: "Sample event photo" },
      { src: "/about/timeline/photo-2005.webp", alt: "Sample event photo" },
    ],
  },
  {
    id: "dummy-event-2",
    slug: "sample-event-2",
    year: "2022",
    category: "Open Tournament",
    name: "Event Name",
    about: LOREM_ABOUT,
    place: "Address — Global",
    sport: "Taekwondo",
    recognition: "Lorem ipsum dolor sit amet, consectetur adipiscing elit",
    images: [{ src: "/about/timeline/photo-2014.webp", alt: "Sample event photo" }],
  },
  {
    id: "dummy-event-3",
    slug: "sample-event-3",
    year: "2017",
    category: "State Championship",
    name: "Event Name",
    about: LOREM_ABOUT,
    place: "Address — India",
    sport: "Boxing",
    recognition: "Lorem ipsum dolor sit amet, consectetur adipiscing elit",
    images: [
      { src: "/about/timeline/photo-1990.webp", alt: "Sample event photo" },
      { src: "/about/timeline/photo-1975.webp", alt: "Sample event photo" },
    ],
  },
  {
    id: "dummy-event-4",
    slug: "sample-event-4",
    year: "2014",
    category: "Felicitation",
    name: "Event Name",
    about: LOREM_ABOUT,
    place: "Address — India",
    sport: "Karate",
    recognition: "Lorem ipsum dolor sit amet, consectetur adipiscing elit",
    images: [{ src: "/about/founders.webp", alt: "Sample event photo" }],
  },
];
