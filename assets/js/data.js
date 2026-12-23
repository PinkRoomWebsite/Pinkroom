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
    // The page as a magazine. Each entry is one spread; layouts: lead, wide, wide-left, steps, quote, cover, trio, end.
    // `photos` can also hold clips (.mp4), see Heimat.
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
    slug: "heimat",
    client: "Hoffmann",
    title: "Heimat",
    type: "Campaign Film",
    year: "2026",
    location: "Eifel, Germany",
    featured: true,
    cover: "assets/img/heimat-cover.webp",
    film: "assets/video/heimat-film.mp4",
    poster: "assets/img/heimat-film-poster.jpg",
    stills: [
      "assets/img/heimat-still-01.webp", "assets/img/heimat-still-02.webp", "assets/img/heimat-still-03.webp", "assets/img/heimat-still-04.webp",
      "assets/img/heimat-still-05.webp", "assets/img/heimat-still-06.webp", "assets/img/heimat-still-07.webp", "assets/img/heimat-still-08.webp"
    ],
    services: ["Director of Photography"],
    credits: { Photographer: "Florian Renner" },
    intro: "Heimat, a campaign for Hoffmann Natural Eyewear.",
    text: [
      "We joined the campaign as director of photography. Florian Renner was the photographer.",
      "One main film, three shorts and three teasers on Super 8, all from the Eifel."
    ],
    // The texts are drafts and need to be checked by the team.
    story: [
      { layout: "lead", photos: ["assets/img/heimat-01.webp", "assets/img/heimat-02.webp"], title: "A few steps away", text: "The Hoffmann atelier is in the volcanic Eifel. The film was shot just a few steps from its door." },
      { layout: "wide", photos: ["assets/video/heimat-short-1.mp4"], title: "Horses and hay", text: "The first short stays around the barn, with low sun, straw and two very patient horses." },
      { layout: "steps", photos: ["assets/img/heimat-03.webp", "assets/img/heimat-04.webp"], title: "Leaves on a wall", text: "A plain wall, a tree and the sun. The shadows do the rest." },
      { layout: "wide-left", photos: ["assets/video/heimat-short-2.mp4"], title: "Out in the open", text: "The second short goes back and forth between faces up close and the land from above." },
      { layout: "quote", photos: ["assets/img/heimat-05.webp", "assets/img/heimat-06.webp"], quote: "50° 17' N 6° 55' E" },
      { layout: "cover", photos: ["assets/img/heimat-07.webp", "assets/img/heimat-08.webp", "assets/img/heimat-09.webp"], over: "Volcanic Eifel.", title: "Same place, new light", text: "Deep blue water, dark barns, dry grass. The Eifel did most of the set design." },
      { layout: "wide", photos: ["assets/video/heimat-short-3.mp4"], title: "A studio in the barn", text: "For the third short, a paper backdrop went up between the hay bales." },
      { layout: "trio", photos: ["assets/video/heimat-super8-1.mp4", "assets/video/heimat-super8-2.mp4", "assets/video/heimat-super8-3.mp4"], title: "On Super 8", text: "Three short teasers, grain, light leaks and crew included." }
    ]
  },
  {
    slug: "red-bull-bora-hansgrohe",
    client: "Red Bull Bora Hansgrohe",
    title: "Fastest Kit Launch",
    type: "Kit Launch Film",
    year: "2026",
    location: "Mallorca, Spain",
    featured: true,
    cover: "assets/img/bora-cover.webp",
    film: "assets/video/bora-film.mp4",
    poster: "assets/img/bora-film-poster.jpg",
    stills: [
      "assets/img/bora-still-01.webp", "assets/img/bora-still-02.webp", "assets/img/bora-still-03.webp", "assets/img/bora-still-04.webp",
      "assets/img/bora-still-05.webp", "assets/img/bora-still-06.webp", "assets/img/bora-still-07.webp", "assets/img/bora-still-08.webp"
    ],
    services: ["Edit"],
    credits: { Production: "3MPG" },
    intro: "Edited within 8 hours after the shoot.",
    text: [
      "The 2026 kit launch for Red Bull Bora Hansgrohe, filmed on the mountain roads of Mallorca. One rider, one rally car, one road.",
      "3MPG produced the film. We did the edit."
    ],
    // The texts are drafts and need to be checked by the team.
    story: [
      { layout: "lead", photos: ["assets/img/bora-01.webp", "assets/img/bora-02.webp"], title: "The new kit", text: "Blue, white and a lot of sun. The camera starts at the front wheel and works its way up." },
      { layout: "wide", photos: ["assets/img/bora-03.webp"], title: "Two ways down", text: "A road bike and a rally car take the same bend. The whole film is built on that." },
      { layout: "steps", photos: ["assets/img/bora-04.webp", "assets/img/bora-05.webp"], title: "Inside, outside", text: "Hands, pedals and a helmet on one side, wind and tarmac on the other. The edit jumps between the two." },
      { layout: "cover", photos: ["assets/img/bora-06.webp", "assets/img/bora-07.webp", "assets/img/bora-08.webp"], over: "Mallorca.", title: "One road", text: "Seen from above, from the bonnet and through a stone arch." },
      { layout: "quote", photos: ["assets/img/bora-10.webp", "assets/img/bora-11.webp"], quote: "8 hours for 40 seconds." },
      { layout: "wide-left", photos: ["assets/img/bora-09.webp"], title: "Low and fast", text: "The rider leans in, the background turns into stripes." },
      { layout: "end", photos: ["assets/img/bora-12.webp"], text: "Through the arch and gone." }
    ]
  },
  {
    slug: "zwicker",
    client: "Zwicker",
    title: "Mode für Männer",
    type: "Fashion Film",
    year: "2026",
    location: "Studio",
    featured: true,
    cover: "assets/img/zwicker-cover.webp",
    film: "assets/video/zwicker-film.mp4",
    poster: "assets/img/zwicker-film-poster.jpg",
    stills: [
      "assets/img/zwicker-still-01.webp", "assets/img/zwicker-still-02.webp", "assets/img/zwicker-still-03.webp", "assets/img/zwicker-still-04.webp",
      "assets/img/zwicker-still-05.webp", "assets/img/zwicker-still-06.webp", "assets/img/zwicker-still-07.webp", "assets/img/zwicker-still-08.webp"
    ],
    services: ["Film"],
    credits: { Publisher: "UCM Verlag" },
    intro: "The film that goes with Zwicker's printed brochure.",
    text: [
      "Zwicker has been in menswear since 1797. UCM Verlag makes the brochure, we made the film for it.",
      "Two men, three backdrops and a lot of good fabric, all shot in the studio."
    ],
    // The texts are drafts and need to be checked by the team.
    story: [
      { layout: "lead", photos: ["assets/img/zwicker-01.webp", "assets/img/zwicker-02.webp"], title: "Collar up", text: "Dark wood, soft light and a jacket that gets pulled a little closer. That is the pace of the whole film." },
      { layout: "wide", photos: ["assets/img/zwicker-03.webp"], title: "Two of them", text: "One stays close to the lens, the other waits behind him. The focus moves from one to the other." },
      { layout: "steps", photos: ["assets/img/zwicker-04.webp", "assets/img/zwicker-05.webp"], title: "Close enough to touch", text: "Herringbone, leather trim, chunky knit. We went in until you can count the stitches." },
      { layout: "cover", photos: ["assets/img/zwicker-06.webp", "assets/img/zwicker-07.webp", "assets/img/zwicker-08.webp"], over: "Then it turns red.", title: "New backdrop", text: "The wood is gone and the wall is red. Down jacket, loafers, a pocket square." },
      { layout: "quote", photos: ["assets/img/zwicker-09.webp", "assets/img/zwicker-10.webp"], quote: "Zips, cuffs, collars." },
      { layout: "wide-left", photos: ["assets/img/zwicker-11.webp"], title: "Take a seat", text: "A leather armchair, a checked jacket and nowhere to be." },
      { layout: "lead", photos: ["assets/img/zwicker-12.webp", "assets/img/zwicker-13.webp"], title: "Double-breasted", text: "The suit gets the quietest shot. He turns to the camera and stands there, nothing else." },
      { layout: "end", photos: ["assets/img/zwicker-14.webp"], text: "One last look, then he walks out of the frame." }
    ]
  },
  {
    slug: "pas-normal",
    client: "Pas Normal Studios",
    title: "Pas Normal",
    type: "Spec Ad, Film",
    year: "2026",
    location: "[TBC]",
    featured: true,
    cover: "assets/img/pas-normal-cover.webp",
    film: "assets/video/pas-normal-film.mp4",
    poster: "assets/img/pas-normal-film-poster.jpg",
    stills: [
      "assets/img/pas-normal-still-01.webp", "assets/img/pas-normal-still-02.webp", "assets/img/pas-normal-still-03.webp", "assets/img/pas-normal-still-04.webp",
      "assets/img/pas-normal-still-05.webp", "assets/img/pas-normal-still-06.webp", "assets/img/pas-normal-still-07.webp", "assets/img/pas-normal-still-08.webp"
    ],
    services: ["Film"],
    intro: "A spec ad. Nobody ordered it, we wanted to make it.",
    text: [
      "One rider, one jersey, 46 seconds. The film is our own take on Pas Normal Studios and was not commissioned by the brand.",
      "It starts on an indoor trainer in a dark hallway and ends on a mountain road in low sun."
    ],
    // The texts are drafts and need to be checked by the team.
    story: [
      { layout: "lead", photos: ["assets/img/pas-normal-01.webp", "assets/img/pas-normal-02.webp"], title: "Zip up", text: "The jersey comes first. Black background, one light and a red that does not need any help." },
      { layout: "wide", photos: ["assets/img/pas-normal-03.webp"], title: "End of the hallway", text: "A trainer, a window and a long dark corridor. From far away the rider is only a silhouette." },
      { layout: "steps", photos: ["assets/img/pas-normal-04.webp", "assets/img/pas-normal-05.webp"], title: "A little daylight", text: "The light comes in through one window and one skylight. The rest stays black." },
      { layout: "cover", photos: ["assets/img/pas-normal-06.webp", "assets/img/pas-normal-07.webp", "assets/img/pas-normal-08.webp"], over: "And then, outside.", title: "Off the trainer", text: "A blur turns from red to green and the same rider is out between the trees." },
      { layout: "wide-left", photos: ["assets/img/pas-normal-09.webp"], title: "Low sun", text: "Camera close to the tarmac, long shadows and an empty road." },
      { layout: "quote", photos: ["assets/img/pas-normal-10.webp", "assets/img/pas-normal-11.webp"], quote: "Same bike, better view." },
      { layout: "wide", photos: ["assets/img/pas-normal-12.webp"], title: "Without the red", text: "A few shots are black and white. When the colour comes back, you notice it." },
      { layout: "end", photos: ["assets/img/pas-normal-13.webp"], text: "Back on the hanger." }
    ]
  },
  {
    slug: "schoeffel-dna",
    client: "Schöffel",
    title: "The All New Schöffel DNA",
    type: "SS26 Campaign, Photo & Film",
    year: "2025/26",
    location: "Julian Alps, Slovenia & Salzburg",
    featured: true,
    cover: "assets/img/schoeffel-cover.webp",
    film: "assets/video/schoeffel-film.mp4",
    poster: "assets/img/schoeffel-film-poster.jpg",
    stills: [
      "assets/img/schoeffel-still-01.webp", "assets/img/schoeffel-still-02.webp", "assets/img/schoeffel-still-03.webp", "assets/img/schoeffel-still-04.webp",
      "assets/img/schoeffel-still-05.webp", "assets/img/schoeffel-still-06.webp", "assets/img/schoeffel-still-07.webp", "assets/img/schoeffel-still-08.webp"
    ],
    services: ["Concept", "Creative Production", "Photography", "Film"],
    intro: "A trekking campaign that feels young, casual and real.",
    text: [
      "Schöffel asked for a trekking campaign with a young, casual and authentic tone. Starting from rough drafts with their marketing team we built the concept and the production plan, then headed to Triglav National Park.",
      "The result: a campaign photo series shot by Matthias Resch in a modern analog look with abstract elements, and a 90-second brand film that follows three friends on a multi-day trek, told through their own statements, plus product cut-downs."
    ],
    // The texts are drafts and need to be checked by the team.
    story: [
      { layout: "lead", photos: ["assets/img/schoeffel-01.webp", "assets/img/schoeffel-02.webp"], title: "Out in all of it", text: "Fog, flash and a very pink jacket. We wanted the campaign to look the way a wet day in the mountains feels." },
      { layout: "wide", photos: ["assets/img/schoeffel-03.webp"], title: "Small in the picture", text: "One blue jacket, one lake, a lot of weather. Sometimes the product only needs a few pixels." },
      { layout: "steps", photos: ["assets/img/schoeffel-04.webp", "assets/img/schoeffel-05.webp"], title: "Knee-deep", text: "Off the path the grass takes over. The camera stays low and goes along." },
      { layout: "wide-left", photos: ["assets/img/schoeffel-06.webp"], title: "A clear minute", text: "Then the clouds open and the mountain behind shows up after all." },
      { layout: "quote", photos: ["assets/img/schoeffel-07.webp", "assets/img/schoeffel-08.webp"], quote: "Turn your head." },
      { layout: "wide", photos: ["assets/video/schoeffel-trailer.mp4"], title: "The trailer", text: "Twenty seconds of the trek. Puddles, a map by headlamp and a group hug on the ridge." },
      { layout: "lead", photos: ["assets/img/schoeffel-09.webp", "assets/img/schoeffel-10.webp"], title: "Concrete counts too", text: "The same idea, down in town. Grey walls, a staircase and jackets that work without a summit." },
      { layout: "steps", photos: ["assets/img/schoeffel-11.webp", "assets/img/schoeffel-12.webp"], title: "Rock and reed", text: "Two quiet portraits. Nobody is climbing anything, and that is fine." },
      { layout: "wide-left", photos: ["assets/video/schoeffel-short.mp4"], title: "The short one", text: "Twenty-five seconds about the clothes. Hood up, zip closed, out into the wet grass." },
      { layout: "cover", photos: ["assets/img/schoeffel-13.webp", "assets/img/schoeffel-14.webp", "assets/img/schoeffel-15.webp"], over: "Look up.", title: "Hard light", text: "Orange against almost black. Everything that is not needed disappears." },
      { layout: "wide", photos: ["assets/img/schoeffel-16.webp"], title: "Close again", text: "Wind in the hair, collar up, and the green valley out of focus." },
      { layout: "end", photos: ["assets/img/schoeffel-17.webp"], text: "And then, a rainbow." }
    ]
  },
  {
    slug: "ogso",
    client: "Ogso",
    title: "I'm the Mountain in Your Eye",
    type: "Photo & Film",
    year: "2026",
    location: "Norway & Obertauern, Austria",
    featured: true,
    cover: "assets/img/ogso-cover.webp",
    film: "assets/video/ogso-film.mp4",
    poster: "assets/img/ogso-film-poster.jpg",
    stills: [
      "assets/img/ogso-still-01.webp", "assets/img/ogso-still-02.webp", "assets/img/ogso-still-03.webp", "assets/img/ogso-still-04.webp",
      "assets/img/ogso-still-05.webp", "assets/img/ogso-still-06.webp", "assets/img/ogso-still-07.webp", "assets/img/ogso-still-08.webp"
    ],
    services: ["Photography", "Film"],
    intro: "The line is printed on the skis. We made the film for it.",
    text: [
      "A film and a photo series for Ogso, about skis, a backpack and the look you get when you see a line you want to ski.",
      "It starts with a dark door standing in the snow. Behind it, an eye, a beam of light and then the mountain."
    ],
    // The texts are drafts and need to be checked by the team.
    story: [
      { layout: "lead", photos: ["assets/img/ogso-01.webp", "assets/img/ogso-02.webp"], title: "Skis on, bag packed", text: "White bag, white sky. Up close, drops of water sit on the birch trees printed on the ski." },
      { layout: "wide", photos: ["assets/video/ogso-effects.mp4"], title: "Trying things out", text: "One of our effect tests. The skis leave the ground and circle the skier." },
      { layout: "steps", photos: ["assets/img/ogso-03.webp", "assets/img/ogso-04.webp"], title: "Black and white", text: "A ski rushing past, and a mountain face turned on its side with two people on it." },
      { layout: "wide-left", photos: ["assets/img/ogso-05.webp"], title: "Snow still on it", text: "The skis after a run, the way they should look." }
    ]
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
    film: "assets/video/contour-film.mp4", // The new Contour GUIDE 2.0 climbing skins
    poster: "assets/img/contour-film-poster.jpg",
    stills: [
      "assets/img/contour-still-01.webp", "assets/img/contour-still-02.webp", "assets/img/contour-still-03.webp", "assets/img/contour-still-04.webp",
      "assets/img/contour-still-05.webp", "assets/img/contour-still-06.webp", "assets/img/contour-still-07.webp", "assets/img/contour-still-08.webp"
    ],
    services: ["Concept", "Creative Direction", "Photography", "Moving Image"],
    intro: "Two launches. One in the studio, one above the Arctic Circle.",
    text: [
      "Two product launch campaigns for Contour: abstract, dynamic and built entirely around each product's key selling points.",
      "One production was shot fully in the studio, the other in the Lyngen Alps in northern Norway."
    ],
    // The texts are drafts and need to be checked by the team.
    story: [
      { layout: "lead", photos: ["assets/img/contour-01.webp", "assets/img/contour-02.jpg"], title: "Snow in the studio", text: "The first launch, for the GUIDE 2.0 climbing skins. One helmet, one light and a lot of flakes in the air." },
      { layout: "wide", photos: ["assets/img/drawyourline-cover.jpg"], title: "Two skins, one stage", text: "Petrol hangs from a stand, red sits on black cloth. Everything around them stays dark." },
      { layout: "quote", photos: ["assets/img/contour-03.webp", "assets/img/contour-04.webp"], quote: "First paint, then contour lines." },
      { layout: "wide-left", photos: ["assets/video/contour-lyngen-4x3.mp4"], title: "Limited. Edition. Only.", text: "The second launch, far up north. A climbing skin with a leopard print, pink and green, in a place that is mostly white." },
      { layout: "steps", photos: ["assets/img/contour-05.webp", "assets/img/contour-06.webp"], title: "From the pier to the peak", text: "Skis in hand by the water, skins on, and up through the birch trees." },
      { layout: "cover", photos: ["assets/img/contour-07.webp", "assets/img/contour-08.webp", "assets/img/contour-09.webp"], over: "Above the Arctic Circle.", title: "Skins off", text: "Up on top the leopard comes off the ski and goes back into the bag." },
      { layout: "end", photos: ["assets/img/contour-11.webp"], text: "One line down." }
    ]
  },
  {
    slug: "el-tony",
    client: "El Tony Mate",
    title: "Trust Our Madness",
    type: "Social Media, Lead Agency",
    year: "2026",
    location: "Kitzsteinhorn, Stubai, Innsbruck & Vienna",
    featured: true,
    cover: "assets/img/eltony-cover.jpg",
    film: "assets/video/eltony-film.mp4", // Freeski Action Austria
    poster: "assets/img/eltony-film-poster.jpg",
    stills: [
      "assets/img/eltony-still-01.webp", "assets/img/eltony-still-02.webp", "assets/img/eltony-still-03.webp", "assets/img/eltony-still-04.webp",
      "assets/img/eltony-still-05.webp", "assets/img/eltony-still-06.webp", "assets/img/eltony-still-07.webp", "assets/img/eltony-still-08.webp"
    ],
    services: ["Social Media", "Concept", "Film", "Photography"],
    intro: "Lead agency for all of El Tony Mate's social media.",
    text: [
      "El Tony is a Swiss mate brand on its way into Austria. We run its complete social media, from the idea to the finished reel.",
      "It started in the snow, with the Austrian freeski team. Then came Best Mates, a series about people who did something everyone else called crazy."
    ],
    // The texts are drafts and need to be checked by the team. Names and stories come from the films.
    story: [
      { layout: "lead", photos: ["assets/img/eltony-01.webp", "assets/img/eltony-02.webp"], title: "Two days of air", text: "Sam, Lukas and Hannes during their season prep. We followed them over the kickers and into the skate hall." },
      { layout: "wide", photos: ["https://youtu.be/IXBIScu3sgQ"], title: "Meet the team", text: "The Austrian freestyle team in its own film, on YouTube." },
      { layout: "quote", photos: ["assets/img/eltony-03.webp", "assets/img/eltony-04.webp"], quote: "Our followcam landed the biggest air of the day. By accident." },
      { layout: "trio", photos: ["assets/video/eltony-double-9x16.mp4", "assets/video/eltony-freedom-9x16.mp4", "assets/video/eltony-yogic-9x16.mp4"], title: "Best Mates", text: "Three portraits, one can of mate each. Adi from X-Double in Innsbruck, Luca and Fabio from Freedom Skateshop and Lina and Judy from Yogic Hive, both in Vienna." },
      { layout: "cover", photos: ["assets/img/eltony-05.webp", "assets/img/eltony-06.webp", "assets/img/eltony-07.webp"], title: "Crazy enough", text: "One opened a snowboard shop next to his studies, in 1996. Two took over a skate shop and painted it in the dark, because there was no power for a week. Two turned a sold-out yoga rave into a studio." },
      { layout: "end", photos: ["assets/img/eltony-08.webp"], text: "Trust the madness." }
    ]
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
    cover: "assets/img/skialpine-cover.webp",
    services: ["Photography"],
    intro: "The FIS Alpine World Ski Championships Saalbach 2025, from our side of the lens.",
    text: [
      "Two weeks of World Championships in Saalbach: race days, crowds and the quiet moments in between.",
      "Next to it, skiing without gates, bibs or a clock."
    ],
    // The texts are drafts and need to be checked by the team.
    story: [
      { layout: "lead", photos: ["assets/img/skialpine-01.webp", "assets/img/skialpine-02.webp"], title: "Follow the blue line", text: "From far away a race is two blue lines, a few gates and one very fast dot." },
      { layout: "steps", photos: ["assets/img/skialpine-03.webp", "assets/img/skialpine-04.webp"], title: "Before the start", text: "Away from the stands it gets quiet. Edges, a helmet, low cloud." },
      { layout: "cover", photos: ["assets/img/skialpine-05.webp", "assets/img/skialpine-06.webp", "assets/img/skialpine-07.webp"], over: "Everybody is watching.", title: "The other side of the fence", text: "Thousands of hats, flags and phones. We turned the camera around more than once." },
      { layout: "quote", photos: ["assets/img/skialpine-08.webp", "assets/img/skialpine-09.webp"], quote: "Blink and you missed it." },
      { layout: "lead", photos: ["assets/img/skialpine-10.webp", "assets/img/skialpine-11.webp"], title: "No gates", text: "The same sport without a clock. Long exposures, flash and a slope to ourselves." },
      { layout: "steps", photos: ["assets/img/skialpine-12.webp", "assets/img/skialpine-13.webp"], title: "Leave the blur in", text: "A sharp photo shows a skier. A blurred one shows how fast it was." },
      { layout: "end", photos: ["assets/img/skialpine-14.webp"], text: "Race, crowd, repeat." }
    ]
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
