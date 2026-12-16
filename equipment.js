const equipmentPhotos = {
  treadmill: {
    alt:'Planet Fitness treadmills with a running belt, handrails, and a console',
    source:'The Art of Manliness',
    url:'https://www.artofmanliness.com/health-fitness/fitness/can-you-get-jacked-at-planet-fitness/'
  },
  chest: {
    alt:'Purple seated chest press with a tall back pad and two chest-height handles',
    source:'The Art of Manliness',
    url:'https://www.artofmanliness.com/health-fitness/fitness/can-you-get-jacked-at-planet-fitness/'
  },
  'machine-row': {
    alt:'Purple chest-supported seated row machine with a front chest pad and independent handles',
    source:"This Is Why I'm Fit",
    url:'https://www.thisiswhyimfit.com/planet-fitness-workout-plan-pdf/'
  },
  row: {
    alt:'Seated low cable row with a low pulley and footplates in front of the seat',
    source:'Wavvy Fitness',
    url:'https://www.youtube.com/watch?v=oL6hgd29DFE'
  },
  lat: {
    alt:'Purple lat pulldown station with an overhead bar, seat, and thigh pads',
    source:'Planet Fitness',
    url:'https://www.planetfitness.com/blog/articles/best-shoulder-exercises-for-beginners'
  },
  cable: {
    alt:'Purple multi-station cable tower with weight stacks, pulleys, and a hanging rope',
    source:'The Art of Manliness',
    url:'https://www.artofmanliness.com/health-fitness/fitness/can-you-get-jacked-at-planet-fitness/'
  },
  leg: {
    alt:'Seated leg press with a tall backrest and a wide footplate facing the seat',
    source:'Skimble',
    url:'https://s3assets.skimble.com/assets/545053/image_iphone.jpg'
  },
  'leg-curl': {
    alt:'Purple seated leg curl machine with a backrest, lap pad and ankle roller',
    source:"This Is Why I'm Fit",
    url:'https://www.thisiswhyimfit.com/planet-fitness-workout-plan-pdf/'
  },
  'hip-adduction': {
    alt:'Planet Fitness seated inner-thigh machine with opposing thigh pads',
    source:'Planet Fitness Beginner',
    url:'https://www.youtube.com/watch?v=iYcS9jCA6gE'
  },
  calf: {
    alt:'Seated calf raise with a low seat, padded thigh lever, and narrow foot platform',
    source:'Planet Fitness Australia',
    url:'https://planetfitnessaustralia.com.au/gyms/mackay/'
  },
  incline: {
    alt:'Purple plate-loaded incline chest press with an angled backrest and high handles',
    source:'Planet Fitness press kit',
    url:'https://assets.ctfassets.net/473zoc40547p/31IbiW8m97tbk2o3irIHGj/15ff1d009087e2bfa1533ab45534a37a/PF_Press_Kit_JUN25.pdf#page=1'
  },
  weights: {
    alt:'Two fixed-weight dumbbells from a Planet Fitness club, with the pound marking on one end',
    source:'The Art of Manliness',
    url:'https://www.artofmanliness.com/health-fitness/fitness/can-you-get-jacked-at-planet-fitness/'
  },
  bench: {
    alt:'A Planet Fitness member holding a dumbbell beside a padded gym bench',
    source:'Planet Fitness press kit',
    url:'https://assets.ctfassets.net/473zoc40547p/31IbiW8m97tbk2o3irIHGj/15ff1d009087e2bfa1533ab45534a37a/PF_Press_Kit_JUN25.pdf#page=1'
  }
};

const equipmentGuide = {
  treadmill: ['treadmill','Look for a long moving belt, handrails, and a speed console. Use the Start and Stop buttons on the machine itself.'],
  'machine-chest': ['chest','Look for “Chest Press,” an upright seat and two handles level with the middle of your chest.'],
  'machine-row': ['machine-row','Look for “Seated Row.” Use a station with a chest pad in front of the seat.'],
  'seated-row': ['row','Look for “Low Row” or “Seated Cable Row.” Use the low pulley, footplates, and a close-grip V handle.'],
  lat: ['lat','Look for “Lat Pulldown.” Find the wide bar overhead and the pad that sits across your thighs.'],
  face: ['cable','Use an adjustable pulley with a two-ended rope. Set the pulley around eye height.'],
  'cable-curl': ['cable','Clip a short straight bar to the lowest pulley. Look for a bar you can hold with both palms up.'],
  'rope-pressdown': ['cable','Clip a two-ended rope to a high pulley. Stand facing the tower.'],
  pallof: ['cable','Clip on a single D-handle and set the pulley at chest height. Stand sideways to the tower.'],
  woodchop: ['cable','Clip on a single D-handle and set the pulley near shoulder height. Start sideways to the tower.'],
  leg: ['leg','Look for “Leg Press.” Use the seat facing a broad platform where both feet can fit.'],
  'seated-leg-curl': ['leg-curl','Look for “Seated Leg Curl.” Find the lap restraint and a roller that moves against the backs of your lower legs.'],
  'hip-adduction': ['hip-adduction','Look for “Hip Adduction” or “Inner Thigh.” Arrange the pads against the insides of your thighs so the movement brings your knees together.'],
  'seated-calf': ['calf','Look for “Seated Calf Raise.” Find the padded lever for the tops of your thighs and the narrow step for the balls of your feet.'],
  'machine-incline': ['incline','Look for “Incline Chest Press.” The backrest tilts back and the handles travel upward and forward.'],
  bench: ['bench','Use two dumbbells and a flat bench.'],
  'chest-row': ['bench','Use two dumbbells and an adjustable bench. Tilt the backrest up to support your chest.'],
  kneeling: ['weights','Take one dumbbell to a clear floor area. A folded mat can cushion your back knee.'],
  rdl: ['weights','Choose a matching pair of dumbbells from the rack and stand in a clear area.'],
  lunge: ['weights','Use an open floor area. Start with bodyweight or hold one dumbbell in each hand.'],
  calf: ['weights','Find a stable support for balance. Add one dumbbell when you can do controlled reps.'],
  goblet: ['weights','Choose one dumbbell from the rack. Hold it vertically against your chest.'],
  'lateral-raise': ['weights','Choose a matching pair of light dumbbells. Use a clear area with room to raise your arms to both sides.'],
  incline: ['bench','Use two dumbbells and an adjustable bench set to a low incline.'],
  'single-row': ['bench','Use one dumbbell and a flat bench to support your free hand.'],
  thrust: ['bench','Use one dumbbell and a flat bench that stays in place while supporting your upper back.']
};

const floorGuide = {
  sprint:'No machine needed. Find a flat, clear outdoor stretch with space to slow down after 15 meters.',
  plank:'No machine needed. Use a mat in a clear floor area.',
  vertical:'No machine needed. Use a clear, flat area where jumping is allowed.'
};
