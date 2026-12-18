/*
  The map of the ride: Salzburg and the valley around it.
  Everything is real-world latitude / longitude; world.js turns it into metres.

  Terrain: salzburg-height.png is a 385 × 385 map of heights in metres
  (red × 256 + green, north at the top), made by tools/terrain.py from the open Terrarium elevation tiles
  (Mapzen / AWS Open Data). It covers about 19.5 × 19.5 km.
*/

export const AREA = {
  west: 12.93, east: 13.19, south: 47.672, north: 47.847,
  grid: 385,          // points per side in salzburg-height.png
  widthKm: 19.46,     // real width of the area
  scale: 0.5,         // the world is Salzburg at half size, so a ride across takes ~12 minutes
  sea: 400            // real altitude that becomes y = 0
};

// Where the ride begins: on the bank of the Salzach, looking up the river to the fortress.
export const START = { at: [47.8048, 13.0402], lookAt: [47.7950, 13.0470] };

// The Salzach, upstream (Hallein) to downstream (Freilassing).
export const RIVER = {
  width: 60, // metres, real
  path: [
    [47.672, 13.108], [47.685, 13.093], [47.700, 13.084], [47.715, 13.082], [47.730, 13.081],
    [47.745, 13.079], [47.760, 13.075], [47.775, 13.073], [47.787, 13.068], [47.7935, 13.0605],
    [47.7965, 13.0545], [47.7995, 13.0490], [47.8017, 13.0445], [47.8022, 13.0418],
    [47.8040, 13.0393], [47.8070, 13.0372], [47.814, 13.0350], [47.823, 13.0315],
    [47.832, 13.0225], [47.840, 13.0160], [47.847, 13.0040]
  ]
};

// Built-up areas. radius in real metres, gap = average distance between houses (real),
// floors = [min, max], fill = share of plots that get a house.
export const TOWNS = [
  // Salzburg city
  { name: "Altstadt",     at: [47.7990, 13.0435], radius: 330, gap: 22, floors: [4, 5], fill: .95 },
  { name: "Nonntal",      at: [47.7920, 13.0540], radius: 330, gap: 30, floors: [3, 4], fill: .8 },
  { name: "Neustadt",     at: [47.8085, 13.0470], radius: 620, gap: 30, floors: [3, 5], fill: .85 },
  { name: "Mülln",        at: [47.8040, 13.0330], radius: 300, gap: 30, floors: [3, 4], fill: .8 },
  { name: "Lehen",        at: [47.8140, 13.0300], radius: 560, gap: 36, floors: [3, 7], fill: .8 },
  { name: "Maxglan",      at: [47.7980, 13.0190], radius: 650, gap: 38, floors: [2, 4], fill: .7 },
  { name: "Gnigl",        at: [47.8180, 13.0640], radius: 700, gap: 38, floors: [2, 4], fill: .7 },
  { name: "Parsch",       at: [47.7960, 13.0740], radius: 650, gap: 44, floors: [2, 3], fill: .6 },
  { name: "Aigen",        at: [47.7840, 13.0830], radius: 520, gap: 50, floors: [2, 3], fill: .5 },
  { name: "Josefiau",     at: [47.7840, 13.0620], radius: 420, gap: 40, floors: [2, 4], fill: .7 },
  { name: "Liefering",    at: [47.8290, 13.0150], radius: 750, gap: 44, floors: [2, 3], fill: .6 },
  { name: "Taxham",       at: [47.8100, 13.0040], radius: 480, gap: 40, floors: [2, 4], fill: .7 },
  { name: "Morzg",        at: [47.7750, 13.0480], radius: 560, gap: 52, floors: [1, 2], fill: .5 },
  { name: "Leopoldskron", at: [47.7760, 13.0300], radius: 650, gap: 60, floors: [1, 2], fill: .4 },
  // Villages around it
  { name: "Grödig",       at: [47.7380, 13.0340], radius: 600, gap: 46, floors: [1, 3], fill: .6, church: true },
  { name: "Anif",         at: [47.7490, 13.0650], radius: 450, gap: 50, floors: [1, 2], fill: .55, church: true },
  { name: "Elsbethen",    at: [47.7660, 13.0830], radius: 420, gap: 50, floors: [1, 2], fill: .55, church: true },
  { name: "Puch",         at: [47.7150, 13.0930], radius: 450, gap: 50, floors: [1, 2], fill: .55, church: true },
  { name: "Wals",         at: [47.7830, 12.9800], radius: 650, gap: 46, floors: [1, 3], fill: .6, church: true },
  { name: "Siezenheim",   at: [47.8080, 12.9880], radius: 500, gap: 48, floors: [1, 2], fill: .55, church: true },
  { name: "Bergheim",     at: [47.8400, 13.0300], radius: 500, gap: 48, floors: [1, 2], fill: .55, church: true },
  { name: "Freilassing",  at: [47.8380, 12.9770], radius: 800, gap: 44, floors: [1, 3], fill: .6, church: true },
  { name: "Hallein",      at: [47.6880, 13.0960], radius: 500, gap: 36, floors: [2, 4], fill: .7, church: true },
  { name: "St. Leonhard", at: [47.7290, 13.0470], radius: 300, gap: 50, floors: [1, 2], fill: .5, church: true },
  { name: "Koppl",        at: [47.8100, 13.1530], radius: 300, gap: 50, floors: [1, 2], fill: .5, church: true },
  { name: "Ebenau",       at: [47.7930, 13.1700], radius: 260, gap: 50, floors: [1, 2], fill: .5, church: true }
];

// Landmarks, drawn by world.js. clear = real radius kept free of houses.
export const LANDMARKS = [
  { type: "fortress",  name: "Festung Hohensalzburg", at: [47.7950, 13.0470], clear: 170 },
  { type: "cathedral", name: "Salzburger Dom",        at: [47.7980, 13.0473], clear: 80 },
  { type: "palace",    name: "Schloss Mirabell",      at: [47.8058, 13.0419], clear: 110, size: [80, 26, 22] },
  { type: "palace",    name: "Schloss Hellbrunn",     at: [47.7628, 13.0610], clear: 120, size: [60, 24, 20] },
  { type: "palace",    name: "Schloss Leopoldskron",  at: [47.7905, 13.0395], clear: 90,  size: [44, 20, 22], pond: true },
  { type: "basilica",  name: "Maria Plain",           at: [47.8389, 13.0389], clear: 80 },
  { type: "mast",      name: "Gaisberg",              at: [47.8051, 13.1128], clear: 40 },
  { type: "cableway",  name: "Untersbergbahn",        at: [47.7230, 13.0417], to: [47.7226, 13.0079], clear: 40 },
  { type: "runway",    name: "Flughafen Salzburg",    at: [47.7933, 13.0043], length: 2750, heading: 155, clear: 160 }
];
