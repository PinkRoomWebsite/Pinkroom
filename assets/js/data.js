/*
  PINK ROOM: project data
  ------------------------------------------------------------
  Every project on the site comes from this list.
  Order here = order on the landing page.
  `featured: true` → big block in "Selected Work"; all projects appear in the Index.
  Texts marked with [TBC] are drafts and need to be checked by the team.
*/
window.PR_PROJECTS = [
  {
    slug: "untouched-height",
    client: "Raiden Vision",
    title: "Untouched Heights",
    type: "Campaign, Photo & Film",
    year: "2026",
    location: "Alps & Tromsø",
    featured: true,
    cover: "assets/img/raiden-cover.jpg",
    film: "assets/video/raiden-film.mp4", // phones load raiden-film-sm.mp4
    poster: "assets/img/raiden-poster.jpg",
    stills: [ // small frames under the film
      "assets/img/raiden-still-01.webp", "assets/img/raiden-still-02.webp", "assets/img/raiden-still-03.webp", "assets/img/raiden-still-04.webp",
      "assets/img/raiden-still-05.webp", "assets/img/raiden-still-06.webp", "assets/img/raiden-still-07.webp", "assets/img/raiden-still-08.webp"
    ],
    services: ["Concept", "Creative Direction", "Photography", "Film", "Post-Production"],
    intro: "Campaign launch for Raiden Vision.",
    text: [
      "A launch film for a new pair of goggles, built around one idea: lines nobody has drawn yet. We wrote the concept, scouted the faces and shot everything with our own crew and kit.",
      "High alpine light, long lenses, a lot of waiting for the right ten seconds."
    ],
    next: "unbound", // without this, the next project in the list follows
    // The page as a magazine. Each entry is one spread; layouts: lead, wide, wide-left, steps, quote, cover, end.
    // The texts are drafts and need to be checked by the team.
    story: [
      { layout: "lead", photos: ["assets/img/raiden-01.webp", "assets/img/raiden-02.webp"], title: "Faces first", text: "A goggle sits in the middle of a face, so that is where we started. Close, in hard sun, with the mountain showing up in the lens." },
      { layout: "wide", photos: ["assets/img/raiden-03.webp"], title: "Small people, big mountain", text: "Shot through glass and flare, until the slope starts to look like a memory of one." },
      { layout: "steps", photos: ["assets/img/raiden-06.webp", "assets/img/raiden-07.webp"], title: "Alps & Tromsø", text: "Home mountains on one side, the fjords up north on the other. In the edit the two become one place." },
      { layout: "quote", photos: ["assets/img/raiden-08.webp", "assets/img/raiden-09.webp"], quote: "Ten good seconds are worth a long wait." },
      { layout: "wide-left", photos: ["assets/img/raiden-17.webp"], title: "Nobody stands still", text: "The blur stays in. Wind, hair and people on the move say more about a day up there than a clean product shot." },
      { layout: "cover", photos: ["assets/img/raiden-11.webp", "assets/img/raiden-12.webp", "assets/img/raiden-13.webp"], over: "Nothing above but sky.", title: "Last light", text: "When the sun was gone we kept shooting. Goggles, snow and whatever colour was left in the sky." }
    ]
  },
  {
    slug: "schoeffel-dna",
    client: "Schöffel",
    title: "The All New Schöffel DNA",
    type: "SS26 Campaign, Photo & Film",
    year: "2025",
    location: "Julian Alps, Slovenia",
    featured: true,
    cover: "assets/img/schoeffel-7.jpg",
    services: ["Concept", "Creative Production", "Photography", "Film"],
    intro: "A trekking campaign that feels young, casual and real.",
    text: [
      "Schöffel asked for a trekking campaign with a young, casual and authentic tone. Starting from rough drafts with their marketing team we built the concept and the production plan, then headed to Triglav National Park.",
      "The result: a campaign photo series shot by Matthias Resch in a modern analog look with abstract elements, and a 90-second brand film that follows three friends on a multi-day trek, told through their own statements, plus product cut-downs."
    ],
    gallery: ["assets/img/schoeffel-1.jpg", "assets/img/habicht-32.jpg", "assets/img/habicht-25.jpg", "assets/img/habicht-33.jpg", "assets/img/habicht-35.jpg", "assets/img/posting-02.jpg"]
  },
  {
    slug: "contour",
    client: "Contour",
    title: "Draw Your Line",
    type: "Product Launch",
    year: "2025",
    location: "Studio / Lyngen Alps, Norway",
    featured: true,
    cover: "assets/img/contour-10.jpg",
    youtube: "_FFsIvqWBr0", // The new Contour GUIDE 2.0 climbing skins
    services: ["Concept", "Creative Direction", "Photography", "Moving Image"],
    intro: "Two launches. One in the studio, one above the Arctic Circle.",
    text: [
      "Two product launch campaigns for Contour: abstract, dynamic and built entirely around each product's key selling points.",
      "One production was shot fully in the studio, the other in the Lyngen Alps in northern Norway."
    ],
    gallery: ["assets/img/contour-02.jpg", "assets/img/drawyourline-cover.jpg"]
  },
  {
    slug: "el-tony",
    client: "El Tony Mate",
    title: "Trust Our Madness",
    type: "Social Media, Lead Agency",
    year: "2026",
    location: "Kitzsteinhorn & Stubai Glacier",
    featured: true,
    cover: "assets/img/eltony-cover.jpg",
    youtube: "IXBIScu3sgQ", // The Austrian Freestyle Team
    services: ["Social Media", "Concept", "Film", "Photography"],
    intro: "Lead agency for all of El Tony Mate's social media.",
    text: [
      "We run the complete social media for El Tony Mate as lead agency. More pieces are on the way. [TBC]",
      "It started with this: the Swiss brand El Tony is expanding into Austria and asked us to introduce its Austrian freeski team: Sam, Lukas and Hannes. The main piece is a personal, approachable 5 to 8 minute vlog, plus a social trailer, an action-only edit and a set of campaign stills.",
      "Two days during the athletes' season prep. Fun fact: our followcam specialist Philipp Traunmüller accidentally landed the biggest air of the day."
    ],
    gallery: ["assets/img/eltony-cover.jpg"]
  },
  {
    slug: "kohla-corse",
    client: "Kohla",
    title: "Corse",
    type: "Product Photography",
    year: "2026",
    location: "Corsica, France",
    featured: true,
    cover: "assets/img/kohla-29.jpg",
    services: ["Concept", "Photography"],
    intro: "Packs, rock and salt air. Shot for Kohla on Corsica. [TBC]",
    text: [
      "Backpacks against volcanic rock, sparks and late light. A product series shot on Corsica. [TBC]"
    ],
    gallery: ["assets/img/kohla-10.jpg", "assets/img/kohla-23.jpg", "assets/img/kohla-28.jpg", "assets/img/korsika-04.jpg", "assets/img/korsika-06.jpg"]
  },
  {
    slug: "bixs",
    client: "BIXS",
    title: "Kennst du den Moment",
    type: "Campaign, Photo & Film",
    year: "2026",
    location: "[TBC]",
    featured: true,
    cover: "assets/img/bixs-7.jpg",
    services: ["Concept", "Photography", "Film"],
    intro: "A whole campaign for BIXS, in photo and film. [TBC]",
    text: ["[TBC: project text to be written by the team]"],
    gallery: ["assets/img/bixs-4.jpg", "assets/img/bixs-10.jpg"]
  },
  {
    slug: "season-notes",
    client: "Pink Room",
    title: "Ski Alpine",
    type: "Photography",
    year: "2025",
    location: "Saalbach, Austria",
    featured: true,
    cover: "assets/img/pascal-3.jpg",
    services: ["Photography"],
    intro: "The FIS Alpine World Ski Championships Saalbach 2025, from our side of the lens. [TBC]",
    text: ["Two weeks of World Championships in Saalbach: race days, crowds and the quiet moments in between. [TBC]"],
    gallery: ["assets/img/pascal-15.jpg", "assets/img/pascal-16.jpg", "assets/img/pascal-17.jpg", "assets/img/pascal-2.jpg", "assets/img/pascal-19.jpg", "assets/img/pascal-18.jpg", "assets/img/pascal-14.jpg", "assets/img/pascal-10.jpg"]
  },
  {
    slug: "stoneman",
    client: "Flachau",
    title: "Stoneman",
    type: "Campaign, Photo & Film",
    year: "2026",
    location: "Flachau, Austria",
    cover: null, // photos to come
    services: ["Concept", "Photography", "Film"],
    intro: "A photo and video campaign for Flachau. [TBC]",
    text: ["[TBC: project text to be written by the team]"],
    gallery: []
  },
  {
    slug: "gran-turismo",
    client: "Gran Turismo",
    title: "Gran Turismo",
    type: "Spec Ad, Film",
    year: "2026 [TBC]",
    location: "[TBC]",
    cover: null, // stills to come
    services: ["Concept", "Film"],
    intro: "A spec ad for Gran Turismo. [TBC]",
    text: ["[TBC: project text to be written by the team]"],
    gallery: []
  },
  {
    slug: "dreamers-dream",
    client: "Pink Room",
    title: "Dreamers Dream",
    type: "Film",
    year: "2024 [TBC]",
    location: "Tromsø, Norway",
    featured: true,
    cover: "assets/img/dreamers-cover.jpg",
    services: ["Concept", "Film"],
    intro: "The plan we made in our first semester.",
    text: [
      "At the start of our studies we made a plan: drive a van up to Tromsø and go ski touring. This film tells that story from the perspective of our younger selves.",
      "It's where Pink Room started."
    ],
    gallery: ["assets/img/dreamers-cover.jpg"]
  },
  {
    slug: "unbound",
    client: "Flying Eagle",
    title: "Unbound",
    type: "Athlete Portrait",
    year: "2026",
    location: "Windischgarsten, Austria",
    cover: "assets/img/unbound-cover.jpg",
    film: "assets/video/unbound-film.mp4",
    poster: "assets/img/unbound-poster.jpg",
    services: ["Film"],
    credits: { Athlete: "Björn Hunger" },
    intro: "An athlete portrait of Björn Hunger for Flying Eagle.",
    text: ["Björn on off-road skates in Windischgarsten, across open meadows and down forest trails."], // draft, needs to be checked by the team
    gallery: ["assets/img/unbound-cover.jpg"]
  }
];

window.PR_TEAM = [
  { name: "Pascal Hurlbrink", role: "Crew" },
  { name: "Matthias Resch", role: "Crew" },
  { name: "Lukas Brüggler", role: "Crew" },
  { name: "Maximilian Reinhart", role: "Crew" },
  { name: "Philipp Traunmüller", role: "Crew" }
];

window.PR_CITIES = [
  { city: "Salzburg", tz: "Europe/Vienna" },
  { city: "London", tz: "Europe/London" },
  { city: "Nepal", tz: "Asia/Kathmandu" }
];

/* The postcard on contact.html.
   endpoint: address that receives the note (POST, multipart form: name, company, email, the typed `message` and, if something was drawn, the picture `note`).
   While it is empty, the note is saved as a picture and the visitor's own mail program opens. */
window.PR_NOTE = { endpoint: "", email: "contact@pinkroom-collective.com" };
