export interface SurvivalGuide {
  id: string;
  title: string;
  category: 'natural' | 'civil' | 'health' | 'drill';
  isDrill?: boolean;
  summary: string;
  sourceTitle: string;
  sourceUrl: string;
  first5Minutes: string[];
  kitPriorities: string[];
  avoid: string[];
}

export const SURVIVAL_GUIDES: SurvivalGuide[] = [
  {
    id: 'flood',
    title: 'Flood & Flash Flood',
    category: 'natural',
    summary: 'Rapidly rising surface or river water threatening basements, ground floors, and roads.',
    sourceTitle: 'FEMA Ready.gov & BBK Ratgeber',
    sourceUrl: 'https://www.ready.gov/floods',
    first5Minutes: [
      'Move people, medicines, IDs, and phone chargers to an upper floor immediately.',
      'Turn off basement electricity only if it is completely dry and safe.',
      'Keep emergency water, radio, and shoes ready by the exit.',
      'Leave early if anyone needs mobility help.',
    ],
    kitPriorities: ['Waterproof ID pouch', '9 L water per person (72 h)', 'Flashlight & batteries', 'First-aid kit'],
    avoid: ['Walking or driving through moving water', 'Entering flooded basements or garages'],
  },
  {
    id: 'earthquake',
    title: 'Earthquake & Aftershocks',
    category: 'natural',
    summary: 'Sudden ground shaking with falling glass, masonry, and possible gas leaks.',
    sourceTitle: 'USGS & Red Cross',
    sourceUrl: 'https://www.ready.gov/earthquakes',
    first5Minutes: [
      'Drop to your hands and knees before shaking knocks you down.',
      'Cover your head and neck under a sturdy table or interior wall.',
      'Hold on until shaking stops, then expect aftershocks.',
      'Check for gas smell or damaged wires.',
    ],
    kitPriorities: ['Closed shoes by the bed', 'Whistle for signaling', 'N95 dust mask', 'Power bank'],
    avoid: ['Standing in doorways', 'Running outside during active shaking', 'Using elevators'],
  },
  {
    id: 'tsunami',
    title: 'Tsunami & Coastal Wave',
    category: 'natural',
    summary: 'Dangerous sea waves triggered by offshore earthquakes or landslides.',
    sourceTitle: 'NOAA & UNESCO IOC',
    sourceUrl: 'https://www.ready.gov/tsunamis',
    first5Minutes: [
      'Move inland and uphill immediately (above 10 m or 2 km inland).',
      'Go on foot if roads are jammed.',
      'Do not wait for a second warning after strong coastal shaking.',
      'Stay on high ground until the official all-clear.',
    ],
    kitPriorities: ['Go-bag ready', 'Critical medications', 'Water bottles', 'Weather radio'],
    avoid: ['Watching waves near the coast', 'Returning after the first wave'],
  },
  {
    id: 'wildfire',
    title: 'Wildfire & Smoke',
    category: 'natural',
    summary: 'Fast-moving fire fronts, embers, and hazardous fine smoke.',
    sourceTitle: 'NFPA & Ready.gov',
    sourceUrl: 'https://www.ready.gov/wildfires',
    first5Minutes: [
      'Close all windows, vents, and doors to block embers and smoke.',
      'Load essentials and park facing the exit.',
      'Wear an N95/FFP2 respirator outdoors.',
      'Leave immediately at the first evacuation order.',
    ],
    kitPriorities: ['N95/FFP2 masks', 'Goggles & cotton clothes', 'Passports & meds', 'Pet carrier and leash'],
    avoid: ['Staying to fight flames with garden hoses', 'Driving through zero-visibility smoke'],
  },
  {
    id: 'blackout',
    title: 'Power Blackout',
    category: 'civil',
    summary: 'Extended loss of electricity affecting heat, water pumps, and mobile towers.',
    sourceTitle: 'Germany BBK Guide',
    sourceUrl: 'https://www.bbk.bund.de/',
    first5Minutes: [
      'Switch phones to low-power mode to preserve battery.',
      'Keep fridge and freezer doors closed.',
      'Use battery LED lanterns instead of candles.',
      'Check on neighbors using powered medical devices.',
    ],
    kitPriorities: ['Battery/crank radio', '20,000 mAh power bank', 'Small cash notes', 'Blankets & dry food'],
    avoid: ['Running gas generators or grills indoors (carbon monoxide risk)'],
  },
  {
    id: 'conflict',
    title: 'Armed Conflict & Shelter',
    category: 'civil',
    summary: 'Air-raid sirens or civil unrest requiring rapid interior cover.',
    sourceTitle: 'ICRC Civilian Safety Guidance',
    sourceUrl: 'https://www.icrc.org/',
    first5Minutes: [
      'Move immediately to a reinforced basement, metro, or interior windowless room (two-wall rule).',
      'Stay low and away from glass, exterior doors, and balconies.',
      'Keep IDs, meds, water, and emergency cash on your person.',
    ],
    kitPriorities: ['Original & copied IDs', 'Trauma bandage & meds', 'Small cash', 'Offline maps & flashlight'],
    avoid: ['Approaching unexploded debris', 'Posting live shelter locations publicly'],
  },
  {
    id: 'radiation',
    title: 'Nuclear & Radiological',
    category: 'civil',
    summary: 'Fallout hazard where concrete walls and indoor shelter sharply reduce exposure.',
    sourceTitle: 'FEMA Ready.gov',
    sourceUrl: 'https://www.ready.gov/nuclear-explosion',
    first5Minutes: [
      'Get inside concrete or basement shelter immediately.',
      'Stay away from roofs and outer walls for at least 24 hours.',
      'Remove outer clothes if caught outside and wash gently with soap.',
    ],
    kitPriorities: ['Sealed bottled water', 'Canned food', 'Plastic sheeting & tape', 'Battery radio'],
    avoid: ['Looking at a flash', 'Driving while fallout is settling'],
  },
  {
    id: 'outbreak',
    title: 'Outbreak & Hygiene',
    category: 'health',
    summary: 'Infectious disease surges requiring isolation planning and clean water.',
    sourceTitle: 'WHO & CDC',
    sourceUrl: 'https://www.who.int/emergencies',
    first5Minutes: [
      'Follow official health-ministry isolation and testing guidance.',
      'Wash hands with soap for 20 seconds or use sanitizer.',
      'Keep a ventilated room ready if someone shows symptoms.',
    ],
    kitPriorities: ['FFP2/N95 masks', 'Oral rehydration salts', 'Soap & disinfectant', '2-week medication buffer'],
    avoid: ['Unverified home cures', 'Overloading ERs for mild symptoms'],
  },
  {
    id: 'zombie-drill',
    title: 'Zombie Drill (Readiness)',
    category: 'drill',
    isDrill: true,
    summary: 'Practice drill modeled on the US CDC Preparedness 101 campaign to build the exact same 72-hour kit and rally plan.',
    sourceTitle: 'US CDC Preparedness 101',
    sourceUrl: 'https://stacks.cdc.gov/view/cdc/13290',
    first5Minutes: [
      'Grab your real 72-hour kit (9 L water/person, dry food, meds, radio).',
      'Confirm your two family meeting places.',
      'Check everyone in via the Family tab before moving.',
    ],
    kitPriorities: ['Water & ready food', 'First aid kit', 'Crank radio & flashlight', 'Offline map & IDs'],
    avoid: ['Treating fiction as a real warning', 'Splitting up without a meeting time'],
  },
];
