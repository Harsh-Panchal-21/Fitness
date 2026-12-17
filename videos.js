// Start times are taken from the publisher's chapter list.
const exerciseVideos = {
  'push-up': {id:'WDIpL0pjun0',channel:'National Academy of Sports Medicine',title:'Push-up form and technique'},
  'bodyweight-squat': {id:'n6VKu3CqdIM',channel:'QuickCoach',title:'Bodyweight squat demonstration'},
  'walk-floor': {id:'Vlr6Ga5UVdw',title:'Walking technique and posture'},
  'db-pullover': {id:'KMHZQBfMGS8',channel:'Fitway - Workout Trainer',title:'Dumbbell pullover on a flat bench'},
  'db-reverse-fly': {id:'kFbx_KdzUKY',channel:'OriGym',title:'Bent-over dumbbell reverse fly'},
  'db-curl': {id:'d_TfENBv38s',title:'Standing dumbbell biceps curl'},
  'db-triceps': {id:'m4ujXuSuQ0I',channel:'MyTraining App',title:'Two-hand overhead dumbbell triceps extension'},
  'band-pallof': {id:'wd8TgI3zZW0',channel:'Dubai Wala Coach',title:'Standing resistance-band Pallof press'},
  'hamstring-walkout': {id:'7Ni46OtElu8',channel:'Therapeutic EDGE',title:'Hamstring bridge walkout'},
  'lying-adduction': {id:'EIfuDxip26w',channel:'BEYOND Physical Therapy',title:'Side-lying hip adduction',note:'The demo supports the top knee on a block. You can also plant the top foot on the floor in front of the working leg.'},
  'band-chop': {id:'2AvO-FyLiEY',channel:'Bodylastics',title:'High-to-low resistance-band wood chop',note:'The video uses a high anchor. You can start with the band secured at shoulder height.'},
  treadmill: {id:'S3N5cv5iKI8',channel:'KevTheTrainer',title:'How to use a treadmill at Planet Fitness'},
  'machine-chest': {id:'QOm_qH4O-88',channel:'KevTheTrainer',title:'Planet Fitness chest press setup and technique',start:9},
  'machine-row': {id:'TXPefiUFMvw',channel:'KevTheTrainer',title:'How to use the Planet Fitness seated row machine'},
  'seated-row': {id:'oL6hgd29DFE',channel:'Wavvy Fitness',title:'Seated cable row at Planet Fitness'},
  kneeling: {id:'d3CRIDSCOhw',channel:'Horton Barbell',title:'Half-kneeling single-arm dumbbell shoulder press'},
  lat: {id:'grz-WsiBbrw',channel:'Planet Fitness',title:'How to do a lat pulldown'},
  face: {id:'5ZC4LagfDQ4',channel:'OPEX Fitness',title:'Cable rope face pull'},
  'cable-curl': {id:'l4rYJJH22Mk',channel:'KevTheTrainer',title:'Cable straight-bar biceps curl at Planet Fitness'},
  'rope-pressdown': {id:'aHfbuBf1TJk',channel:'KevTheTrainer',title:'Cable rope triceps pressdown at Planet Fitness'},
  pallof: {id:'syYBcVbEAFk',channel:'OPEX Fitness',title:'Standing cable Pallof press'},
  sprint: {id:'GzZjzBm-56k',channel:'Simple Speed Coach',title:'Standing sprint start technique',note:'Use the split-stance start shown here for your 15-meter reps.'},
  leg: {id:'CnGWry8yekI',channel:'Planet Fitness',title:'How to use a leg press machine'},
  'seated-leg-curl': {id:'pasQYajR_eI',channel:'KevTheTrainer',title:'Seated leg curl machine at Planet Fitness'},
  'hip-adduction': {id:'iPLvw74e7Tk',channel:'KevTheTrainer',title:'Hip adductor machine at Planet Fitness'},
  rdl: {id:'QFbZevA7dps',channel:'National Academy of Sports Medicine',title:'Dumbbell Romanian deadlift form and technique'},
  lunge: {id:'WGLZEcxnggY',channel:'QuickCoach',title:'Bodyweight reverse lunge'},
  'seated-calf': {id:'qJjqt0Q2WqU',channel:'KevTheTrainer',title:'Plate-loaded seated calf raise at Planet Fitness'},
  plank: {id:'ZpBJIRLGEgg',channel:'National Academy of Sports Medicine',title:'How to do a forearm side plank'},
  vertical: {id:'MBZHfGiq40E',channel:'The Art of Jumping',title:'Standing vertical jump mechanics'},
  woodchop: {id:'he4IhLc1d5k',channel:'Live Lean TV Daily Exercises',title:'Standing high-to-low cable wood chop',note:'This video uses a higher pulley position. For your workout, start around shoulder height and pull toward the opposite hip.'},
  goblet: {id:'2NoGqVYAY70',channel:'Nikki Naab-Levy',title:'How to do a dumbbell goblet squat'},
  'machine-incline': {id:'fGKgYWmVy7I',channel:'KevTheTrainer',title:'Plate-loaded incline chest press at Planet Fitness',start:27,note:'The video shows a plate-loaded model. Your club may use a weight stack.'},
  'single-row': {id:'dFzUjzfih7k',channel:'Max Euceda',title:'One-arm dumbbell row using a flat bench'},
  thrust: {id:'LxdfGyNBuRU',channel:'OPEX Fitness',title:'Dumbbell hip thrust with shoulders on a bench'},
  'lateral-raise': {id:'XPPfnSEATJA',channel:'National Academy of Sports Medicine',title:'How to do a dumbbell lateral raise'},
  bench: {id:'4_QuyfOCI5U',channel:'National Academy of Sports Medicine',title:'How to do a flat dumbbell bench press'},
  'chest-row': {id:'DheTWL5x9Zw',channel:'Fight by Design',title:'Chest-supported incline dumbbell row'},
  calf: {id:'H6WptvjXkgw',channel:'J2FIT Strength & Conditioning',title:'Standing dumbbell calf raise'},
  throw: {id:'o9BC7lgN1bo',channel:'Live Lean TV Daily Exercises',title:'Standing rotational medicine-ball throw against a wall'},
  jump: {id:'j30wp54JzMs',channel:'Gymkee Fitness Exercises',title:'Box jump with a step down'},
  incline: {id:'_NrQUYg7Nlc',channel:'National Academy of Sports Medicine',title:'How to do an incline dumbbell bench press'}
};

const exerciseStills = new Set([
  'push-up','bodyweight-squat','walk-floor','db-pullover','db-reverse-fly','db-curl','db-triceps',
  'band-pallof','hamstring-walkout','lying-adduction','band-chop','bench','chest-row','calf','goblet','incline','plank','throw','jump','vertical','sprint'
]);

for (const [id,name,,,,,video,channel] of trainingCatalog) {
  exerciseVideos[id]={id:video,title:name+' demonstration',channel};
  exerciseStills.add(id);
}
