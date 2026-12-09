import { photos } from "./photos";
import type {
  CoupleAccount,
  Experience,
  HoneymoonPackage,
  PlanningRequest,
  SoulmatesWaitlist,
  Subscriber,
} from "./types";

/** Sample records for the v2 additions. Nothing here is a rating or a count. */

export const coupleAccount: CoupleAccount = {
  id: "couple-demo",
  names: "A. & R.",
  email: "couple@gmail.com",
  weddingMonth: "2026-02",
  city: "udaipur",
  shortlist: ["aperture-marigold"],
};

export const planningRequests: PlanningRequest[] = [
  {
    id: "plan-01",
    name: "A. & R.",
    email: "couple@example.com",
    city: "udaipur",
    weddingMonth: "2026-02",
    note: "A photographer and a venue, and someone to hold the week together.",
    createdAt: "2026-11-01T10:00:00.000Z",
  },
];

export const subscribers: Subscriber[] = [
  { id: "sub-01", email: "letter@example.com", createdAt: "2026-11-01T10:00:00.000Z" },
];

export const soulmatesWaitlist: SoulmatesWaitlist[] = [
  { id: "soul-01", name: "A.", email: "waitlist@example.com", city: "mumbai", createdAt: "2026-11-01T10:00:00.000Z" },
];

export const experiences: Experience[] = [
  {
    slug: "couple-spa",
    name: "Couple spa ritual",
    description: "A slow ayurvedic massage for two, with warm oils and herbal tea.",
    priceFromINR: 12000,
    cover: photos.p15,
    moods: ["Hills", "Beach", "Backwaters"],
  },
  {
    slug: "candlelight-dinner",
    name: "Candlelight dinner",
    description: "A private table, lit by lanterns, with a chef’s menu.",
    priceFromINR: 18000,
    cover: photos.p09,
    moods: ["Hills", "Heritage", "Beach", "Overseas"],
  },
  {
    slug: "sunset-cruise",
    name: "Sunset cruise",
    description: "A quiet evening on a private boat, with sparkling wine and music.",
    priceFromINR: 22000,
    cover: photos.p38,
    moods: ["Beach", "Backwaters", "Overseas"],
  },
  {
    slug: "rose-petal-suite",
    name: "Rose petal suite evening",
    description: "Flowers, candles and a surprise dessert, set up before you arrive.",
    priceFromINR: 8000,
    cover: photos.p35,
    moods: ["Hills", "Heritage", "Beach", "Overseas"],
  },
  {
    slug: "hot-air-balloon",
    name: "Sunrise hot air balloon",
    description: "Drift over the valley at dawn, then breakfast in the fields.",
    priceFromINR: 45000,
    cover: photos.p21,
    moods: ["Heritage", "Hills"],
  },
  {
    slug: "stargazing-picnic",
    name: "Stargazing picnic",
    description: "A hilltop blanket, a telescope guide and a hamper for two.",
    priceFromINR: 15000,
    cover: photos.p19,
    moods: ["Hills", "Heritage"],
  },
];

export const honeymoonPackages: HoneymoonPackage[] = [
  {
    slug: "bali-slowly",
    name: "Bali, slowly",
    titleAccent: "slowly",
    destination: "Bali",
    nights: 7,
    days: 8,
    vendorSlug: "wedoura-journeys",
    featured: true,
    moods: ["Overseas"],
    heroEyebrow: "Honeymoon package · Bali, Indonesia",
    summary:
      "Three nights in the jungle of Ubud, four on the cliffs of Uluwatu — rice terraces at dawn, temples by the sea, and whole days with nothing to do but be together.",
    overviewHeadline: "Two Balis in one week",
    overviewAccent: "one week",
    overview: [
      "Most couples see Bali in a rush. This trip is built the other way round: fewer places, longer stays, and a private car and guide so you never wait for a tour bus.",
      "You start in Ubud, among rice fields, temples and green valleys. Then you move to Uluwatu in the south, where villas sit on cliffs above the ocean and every evening ends with a sunset.",
    ],
    glance: [
      { label: "Duration", value: "7 nights · 8 days" },
      { label: "Route", value: "Denpasar → Ubud → Uluwatu → Denpasar" },
      { label: "Stays", value: "Private pool villas, in three collections" },
      { label: "Best time", value: "April to October, the dry season" },
      { label: "Flights", value: "Direct from Bengaluru, or via a connection" },
      { label: "Visa", value: "Visa on arrival or e-visa for Indian passports" },
    ],
    routeLabel: "Denpasar → Ubud (3 nights) → Uluwatu (4 nights) → Denpasar",
    routeStops: [
      { label: "Day 1", title: "Denpasar", text: "Land and drive up to the hills." },
      {
        label: "Days 1–4 · 3 nights",
        title: "Ubud",
        text: "Rice terraces, water temples, a lake temple in the hills.",
        big: true,
      },
      {
        label: "Days 4–8 · 4 nights",
        title: "Uluwatu",
        text: "Cliff-top villas, beaches and the fire dance — with a day on Nusa Penida.",
        big: true,
      },
      { label: "Day 8", title: "Home", text: "Fly back.", end: true },
    ],
    quote: "Dawn over the rice terraces, dusk on the edge of a cliff.",
    quoteAccent: "dusk",
    staysHeadline: "A villa in the jungle, a villa on the sea",
    staysAccent: "on the sea",
    collections: [
      { name: "Classic", pricePerCoupleINR: 145000, note: "Boutique pool villas" },
      { name: "Signature", pricePerCoupleINR: 195000, note: "Larger villas, private dinners" },
      { name: "Grand", pricePerCoupleINR: 275000, note: "Cliff-edge suites, butler" },
    ],
    inclusions: [
      "Seven nights in private pool villas — 3 in Ubud, 4 in Uluwatu",
      "Breakfast every day",
      "Private car and English-speaking guide for every outing",
      "All airport and between-hotel transfers",
      "Nusa Penida day trip by fast boat, with lunch and snorkel gear",
      "Cooking class, temple entries, Kecak dance tickets and a highlands day trip",
      "Seafood dinner on Jimbaran beach",
      "A Wedoura planner on WhatsApp for the whole trip",
    ],
    exclusions: [
      "Flights — add them while booking, or book your own",
      "Indonesian visa on arrival",
      "Bali tourist levy",
      "Lunches and dinners not listed above",
      "Travel insurance — we strongly recommend it",
      "Optional moments, tips and personal spending",
    ],
    itinerary: [
      {
        day: 1,
        title: "Arrive in Bali",
        place: "Denpasar → Ubud",
        text: "Land at Ngurah Rai airport, where your Wedoura host meets you. A private car takes you up into the hills of Ubud. Settle into your jungle pool villa — the evening is yours.",
      },
      {
        day: 2,
        title: "Rice terraces & a water temple",
        place: "Ubud",
        text: "Go early to the Tegallalang rice terraces, before the crowds. Then Tirta Empul, the spring-water temple. In the afternoon, a Balinese cooking class — vegetarian and Jain menus on request.",
      },
      {
        day: 3,
        title: "A lake temple & jungle falls",
        place: "Ubud → the highlands",
        text: "A day in the cool hills: Ulun Danu Beratan on Lake Bratan, then a walk to a waterfall, and a quiet dinner back in Ubud.",
      },
      {
        day: 4,
        title: "From the jungle to the cliffs",
        place: "Ubud → Uluwatu",
        text: "Leave Ubud after breakfast. Stop at Tanah Lot as the sun goes down, then arrive at your cliff-top villa in Uluwatu.",
      },
      {
        day: 5,
        title: "A day on Nusa Penida",
        place: "Day trip by boat",
        text: "A fast boat from Sanur to Nusa Penida — Kelingking cliffs, Broken Beach, snorkelling in Crystal Bay. Back in Uluwatu by evening.",
      },
      {
        day: 6,
        title: "Beaches & the fire dance",
        place: "Uluwatu",
        text: "A lazy morning at Melasti or Padang Padang. In the evening, the Kecak fire dance at Uluwatu temple, then seafood on the sand at Jimbaran.",
      },
      {
        day: 7,
        title: "A day just for two",
        place: "Uluwatu",
        text: "Nothing planned. A floating breakfast in your pool, a long swim, an afternoon nap. In Signature and Grand, a candlelit dinner at sunset.",
      },
      {
        day: 8,
        title: "Until next time",
        place: "Uluwatu → Denpasar",
        text: "One last swim, then a private car to the airport for your flight home.",
      },
    ],
    stays: [
      {
        name: "Jungle pool villa",
        description: "Three nights among rice terraces and palms, with a private pool.",
        nights: 3,
        photoId: photos.p03.id,
      },
      {
        name: "Cliff-top pool villa",
        description: "Four nights above the Indian Ocean, sunset every evening.",
        nights: 4,
        photoId: photos.p38.id,
      },
    ],
    momentSlugs: ["couple-spa", "candlelight-dinner", "rose-petal-suite", "sunset-cruise"],
    goodToKnow: [
      "Visa on arrival is about ₹2,800 per person for Indian passports, or apply for an e-visa before you fly.",
      "The Bali tourist levy is paid once per trip on the official Love Bali site — keep the QR on your phone.",
      "Your passport should be valid for at least six months from the day you land.",
      "Dry season runs roughly April to October; November to March is greener, with short showers.",
      "Bali is two and a half hours ahead of IST.",
      "Your planner confirms the latest visa and levy amounts before you travel.",
    ],
    faqs: [
      {
        question: "Can we change the days?",
        answer:
          "Yes. This is a starting plan. Add a night in either place, swap the order, or leave days empty — tell your planner after you request to book.",
      },
      {
        question: "Are flights included?",
        answer: "No. We quote stays, transfers and experiences; you book flights, or we can suggest options from your city.",
      },
      {
        question: "Can we add nights?",
        answer: "Yes. Most couples add a night in Ubud or Uluwatu — ask when you request to book.",
      },
      {
        question: "Is this a payment checkout?",
        answer:
          "No. “Request to book” sends your dates to the planner. You confirm and pay with them directly — no GST or TCS checkout on Wedoura.",
      },
    ],
    gallery: [photos.p03, photos.p38, photos.p27, photos.p08, photos.p11, photos.p12, photos.p09, photos.p30],
    cover: photos.p38,
  },
  {
    slug: "seven-nights-in-the-hills",
    name: "Seven nights in the hills",
    destination: "Coorg",
    nights: 7,
    days: 8,
    vendorSlug: "wedoura-journeys",
    moods: ["Hills"],
    featured: true,
    heroEyebrow: "Honeymoon package · Coorg, India",
    summary: "A week between Mistwood Estate and a quieter coffee house, with the drives already planned.",
    overviewHeadline: "Coffee hills, unhurried",
    overview: [
      "A week for couples who want greenery and cool nights after the wedding. Two houses, short drives, and mornings that start late.",
    ],
    glance: [
      { label: "Duration", value: "7 nights" },
      { label: "Route", value: "Bengaluru → Mistwood → coffee estate → Bengaluru" },
      { label: "Best time", value: "October to February" },
    ],
    routeLabel: "Bengaluru → Mistwood Estate (4 nights) → coffee estate (3 nights)",
    collections: [
      { name: "The houses", pricePerCoupleINR: 180000, staySlugs: ["mistwood-estate-coorg"] },
      { name: "The houses and a guide", pricePerCoupleINR: 240000, staySlugs: ["mistwood-estate-coorg"] },
    ],
    inclusions: ["Seven nights", "Breakfast daily", "One guided forest walk", "Private transfers between stays"],
    exclusions: ["Flights", "Lunch and dinner", "Experiences not listed"],
    itinerary: [
      { day: 1, title: "Arrive", place: "Bengaluru → Mistwood", text: "The drive from the city, then the forest house." },
      { day: 2, title: "The falls", place: "Mistwood", text: "A morning at the estate waterfall; afternoon free." },
      { day: 3, title: "Forest walk", place: "Mistwood", text: "Birdwatching at first light, then nothing until dinner." },
      { day: 4, title: "A slow day", place: "Mistwood", text: "Pool, spa, or a book on the verandah." },
      { day: 5, title: "Move house", place: "Mistwood → coffee estate", text: "A short drive to a quieter coffee house." },
      { day: 6, title: "Estate walk", place: "Coffee estate", text: "Walk the plantation rows while the mist lifts." },
      { day: 7, title: "Waterfalls nearby", place: "Coffee estate", text: "An optional drive to Abbey or Iruppu falls." },
      { day: 8, title: "Homeward", place: "→ Bengaluru", text: "Checkout and the drive back." },
    ],
    stays: [
      {
        name: "Mistwood Estate",
        description: "Four nights by a private waterfall.",
        nights: 4,
        staySlug: "mistwood-estate-coorg",
        photoId: photos.p12.id,
      },
      {
        name: "Coffee estate house",
        description: "Three quieter nights among the bushes.",
        nights: 3,
        photoId: photos.p03.id,
      },
    ],
    momentSlugs: ["couple-spa", "candlelight-dinner", "stargazing-picnic"],
    goodToKnow: ["The roads are slow after rain.", "Ask before you arrive if you want a room with a falls view."],
    faqs: [
      {
        question: "Can we stay only at Mistwood?",
        answer: "Yes — request a Mistwood-only week when you enquire, and we will requote.",
      },
    ],
    gallery: [photos.p12, photos.p03, photos.p27, photos.p11],
    cover: photos.p12,
  },
  {
    slug: "rajasthan-royal-romance",
    name: "Rajasthan Royal Romance",
    titleAccent: "Romance",
    destination: "Rajasthan",
    nights: 6,
    days: 7,
    vendorSlug: "wedoura-journeys",
    moods: ["Heritage"],
    featured: true,
    heroEyebrow: "Honeymoon package · Rajasthan, India",
    summary:
      "Six nights across Udaipur, Jodhpur and Jaipur. Palace stays, a private lake dinner and a desert sunset — planned so you never rush between cities.",
    overviewHeadline: "Three cities, one slow circuit",
    overviewAccent: "one slow circuit",
    overview: [
      "Rajasthan rewards couples who take it gently. This trip links three palace cities with short drives, private transfers, and evenings that end at the hotel — not on the road.",
      "You begin on the lakes of Udaipur, move to the blue lanes of Jodhpur, and finish among the pink walls of Jaipur, with a desert sunset folded into the last days.",
    ],
    glance: [
      { label: "Duration", value: "6 nights · 7 days" },
      { label: "Route", value: "Udaipur → Jodhpur → Jaipur" },
      { label: "Stays", value: "Palace and heritage hotels" },
      { label: "Best time", value: "October to March" },
      { label: "Transfers", value: "Private car between cities" },
      { label: "Pace", value: "Two nights in each city" },
    ],
    routeLabel: "Udaipur (2 nights) → Jodhpur (2 nights) → Jaipur (2 nights)",
    routeStops: [
      { label: "Day 1", title: "Arrive", text: "Fly or train into Udaipur." },
      {
        label: "Days 1–3 · 2 nights",
        title: "Udaipur",
        text: "Lake palaces, a private dinner on the water, slow mornings.",
        big: true,
      },
      {
        label: "Days 3–5 · 2 nights",
        title: "Jodhpur",
        text: "The blue city, Mehrangarh at dusk, and a fort evening.",
        big: true,
      },
      {
        label: "Days 5–7 · 2 nights",
        title: "Jaipur",
        text: "Palaces by day, dinner under the stars, then home.",
        big: true,
      },
    ],
    quote: "Palace mornings, desert evenings — and nothing to hurry for.",
    quoteAccent: "nothing",
    staysHeadline: "Palace stays along the way",
    collections: [
      {
        name: "Palace circuit",
        pricePerCoupleINR: 220000,
        note: "Heritage hotels in each city, private car, lake dinner",
      },
    ],
    inclusions: [
      "Six nights in heritage and palace hotels",
      "Breakfast every day",
      "Private car between Udaipur, Jodhpur and Jaipur",
      "One private lake dinner in Udaipur",
      "A Wedoura planner on WhatsApp for the whole trip",
    ],
    exclusions: ["Flights and trains", "Monument tickets", "Lunch and dinner (unless noted)", "Travel insurance"],
    itinerary: [
      {
        day: 1,
        title: "Arrive in Udaipur",
        place: "Udaipur",
        text: "Settle by the lake. The evening is quiet — a walk along the water, dinner at the hotel.",
      },
      {
        day: 2,
        title: "Lakes and a private dinner",
        place: "Udaipur",
        text: "A morning among the palaces, an easy afternoon, then a private lake dinner as the lights come on.",
      },
      {
        day: 3,
        title: "To the blue city",
        place: "Udaipur → Jodhpur",
        text: "A private transfer to Jodhpur. Check in, then Mehrangarh at dusk if you want it.",
      },
      {
        day: 4,
        title: "Jodhpur at your pace",
        place: "Jodhpur",
        text: "Blue lanes, a fort courtyard, and an evening with nowhere else to be.",
      },
      {
        day: 5,
        title: "On to Jaipur",
        place: "Jodhpur → Jaipur",
        text: "Drive to Jaipur. Settle into a heritage hotel in the old city or just outside.",
      },
      {
        day: 6,
        title: "Palaces and stars",
        place: "Jaipur",
        text: "Palaces by day. Dinner under the stars — or a quieter table at the hotel.",
      },
      {
        day: 7,
        title: "Until next time",
        place: "Jaipur → home",
        text: "Checkout and your onward flight or train. Your planner stays reachable until you land.",
      },
    ],
    stays: [
      {
        name: "Udaipur lake hotel",
        description: "Two nights with lake views and a quiet courtyard.",
        nights: 2,
        photoId: photos.p21.id,
      },
      {
        name: "Jodhpur heritage house",
        description: "Two nights near the blue lanes, with fort evenings close by.",
        nights: 2,
        photoId: photos.p26.id,
      },
      {
        name: "Jaipur palace stay",
        description: "Two nights among pink walls, with dinner under the stars.",
        nights: 2,
        photoId: photos.p29.id,
      },
    ],
    momentSlugs: ["candlelight-dinner", "couple-spa", "rose-petal-suite"],
    goodToKnow: [
      "Winter evenings are cold — pack a shawl and closed shoes for fort walks.",
      "October to March is the most comfortable season; April onwards gets hot by midday.",
      "Monument tickets are paid on the day; your planner can share current prices before you go.",
      "Drives between cities take four to six hours — we keep them by daylight.",
    ],
    faqs: [
      {
        question: "Can we drop a city?",
        answer: "Yes. Many couples stay longer in Udaipur or Jaipur only — ask when you request to book and we will requote.",
      },
      {
        question: "Are flights included?",
        answer: "No. You book flights or trains into Udaipur and out of Jaipur; we handle the stays and the car in between.",
      },
      {
        question: "Is this a payment checkout?",
        answer:
          "No. “Request to book” sends your dates to the planner. You confirm and pay with them directly — nothing is charged on Wedoura.",
      },
    ],
    gallery: [photos.p21, photos.p26, photos.p29, photos.p08, photos.p11, photos.p27],
    cover: photos.p21,
  },
  {
    slug: "maldives-overwater",
    name: "Maldives Overwater Escape",
    titleAccent: "Escape",
    destination: "Maldives",
    nights: 5,
    days: 6,
    vendorSlug: "wedoura-journeys",
    moods: ["Beach", "Overseas"],
    heroEyebrow: "Honeymoon package · Maldives",
    summary: "Five nights, one island. Seaplane arrival, an overwater villa and a sandbank picnic.",
    overviewHeadline: "One island, nowhere else to be",
    overviewAccent: "nowhere else",
    overview: [
      "A short hop by seaplane, then five nights in an overwater villa with the lagoon under the boards.",
      "Days are empty on purpose — swim, nap, a sandbank picnic, and a planner a message away.",
    ],
    glance: [
      { label: "Duration", value: "5 nights · 6 days" },
      { label: "Stay", value: "One island, overwater villa" },
      { label: "Best time", value: "December to April" },
      { label: "Transfer", value: "Seaplane or speedboat as quoted" },
    ],
    routeLabel: "Malé → island (5 nights) → Malé",
    routeStops: [
      { label: "Day 1", title: "Malé", text: "Land and take the seaplane or speedboat." },
      {
        label: "Days 1–6 · 5 nights",
        title: "The island",
        text: "Overwater villa, lagoon, sandbank picnic.",
        big: true,
      },
      { label: "Day 6", title: "Home", text: "Back to Malé and your flight.", end: true },
    ],
    collections: [{ name: "Overwater villa", pricePerCoupleINR: 380000, note: "Half board, lagoon villa" }],
    inclusions: ["Five nights", "Half board", "Speedboat or seaplane transfer as quoted"],
    exclusions: ["International flights", "Spa"],
    itinerary: [{ day: 1, title: "Arrive", text: "Transfer to the island and nothing else planned." }],
    goodToKnow: ["One resort for the whole stay keeps packing light."],
    cover: photos.p27,
    gallery: [photos.p27, photos.p30],
  },
];
