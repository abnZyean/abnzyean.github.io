/* case-data.js — the numbers behind this case study.
   Edit this file, not ../../assets/case.js.
   Every value below is SAMPLE data so the template runs. Replace each one with
   your own Grasshopper / Ladybug results before you publish, and set sample:false. */

window.CASE = {
  sample: true,

  /* One façade bay, in metres (SAMPLE). Section: floor-to-floor, slab, sill, window head. */
  bay: { width: 3.6, depth: 5.0, floor: 3.2, slab: 0.2, sill: 0.3, head: 2.7 },

  /* Sun profile angle in the section of the west façade, degrees (SAMPLE).
     Take these from Ladybug for your site, date and times. */
  date: '21 April',
  dateDe: '21. April',
  sun: [
    { key: '1400', label: '14:00', alt: 52 },
    { key: '1600', label: '16:00', alt: 31 },
    { key: '1700', label: '17:00', alt: 17 }
  ],
  /* Which sun time the study is judged at (index into sun). */
  judgeAt: 1,

  /* Balcony depths tested (SAMPLE). */
  variants: [
    { id: 'base', name: 'Baseline', de: 'Bestand',    depth: 0.6 },
    { id: 'a',    name: 'Option A', de: 'Variante A', depth: 1.2 },
    { id: 'b',    name: 'Option B', de: 'Variante B', depth: 1.8 }
  ],
  /* The decision. Tokens in {braces} are filled from the numbers above. */
  decision: {
    id: 'a', rejected: 'b',
    why: 'Shades {pick} of the glazing at {time}, against {base} for the baseline, and adds {area} of balcony per bay.',
    whyDe: 'Verschattet um {time} {pick} der Verglasung, gegenüber {base} im Bestand, und schafft {area} Balkon je Feld.',
    whyNot: 'Shades {rej} at {time}, {gain} more than {pickName}, for {extra} more cantilevered slab per bay.',
    whyNotDe: 'Verschattet um {time} {rej}, {gain} mehr als {pickName}, für {extra} mehr auskragende Platte je Feld.'
  },

  /* Apartment plan zones, metres: x from the core (0) to the west façade, y along the façade (SAMPLE).
     The balcony zone takes its depth from the selected variant. */
  plan: { length: 9.0, width: 10.8 },
  zones: [
    { id: 'core',  name: 'Corridor and core', de: 'Flur und Kern', r: [0, 0, 2.4, 10.8],
      rule: 'Fixed. Sets the structural grid of 3.6 m bays.', ruleDe: 'Fest. Gibt das Raster von 3,6 m vor.' },
    { id: 'kit',   name: 'Kitchen', de: 'Küche', r: [2.4, 0, 3.0, 3.6],
      rule: 'Not affected by the façade study.', ruleDe: 'Von der Fassadenstudie nicht betroffen.' },
    { id: 'bath',  name: 'Bath', de: 'Bad', r: [2.4, 3.6, 3.0, 2.4],
      rule: 'Not affected by the façade study.', ruleDe: 'Von der Fassadenstudie nicht betroffen.' },
    { id: 'bed2',  name: 'Bedroom 2', de: 'Zimmer 2', r: [2.4, 6.0, 3.0, 4.8],
      rule: 'East-facing. Outside the study.', ruleDe: 'Nach Osten. Außerhalb der Studie.' },
    { id: 'live',  name: 'Living room', de: 'Wohnraum', r: [5.4, 0, 3.6, 7.2],
      rule: 'West glazing 2.4 m high. The room the study protects.', ruleDe: 'Westverglasung 2,4 m hoch. Der Raum, den die Studie schützt.' },
    { id: 'bed1',  name: 'Bedroom 1', de: 'Zimmer 1', r: [5.4, 7.2, 3.6, 3.6],
      rule: 'West glazing, shaded by the balcony above.', ruleDe: 'Westverglasung, vom Balkon darüber verschattet.' },
    { id: 'balc',  name: 'Balcony', de: 'Balkon', r: [9.0, 0, 'd', 7.2], balcony: true,
      rule: 'Depth d is the tested parameter.', ruleDe: 'Die Tiefe d ist der getestete Parameter.' }
  ],

  /* Related cases for the chapter list at the end of the page. */
  more: [
    { href: '../metro-r12/', name: 'Metro station R12 that checks itself', de: 'Metrostation R12, die sich selbst prüft', kind: 'axo' },
    { href: '../daad-5-1/', name: 'Virtual Game Development Centre, rebuilt from SketchUp', de: 'Virtual Game Development Centre, nachgebaut aus SketchUp', kind: 'grid' },
    { href: '../htp-thesis-20/', name: 'High Tech Park: the towers under code review', de: 'High Tech Park: die Türme im Code-Review', kind: 'plan' },
    { href: '../teaching-and-tools/', name: 'Teaching and tools', de: 'Lehre und Werkzeuge', kind: 'grid' }
  ]
};
