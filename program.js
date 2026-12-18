const originalDays = [
  {name:'Upper body strength', short:'Upper Body', focus:'Strength', icon:'training', tip:'Keep the last reps controlled', guidance:'Use a weight that leaves you about two good reps in reserve. Rest 60–90 seconds between sets, or longer if you need it to keep your form.', exercises:[
    ['bench','Dumbbell bench press','Dumbbells · Flat bench',3,'8–10','reps','Plant your feet and set your shoulder blades against the bench. Lower the dumbbells beside your chest with your elbows angled slightly toward your sides, then press up without bouncing.'],
    ['chest-row','Chest-supported dumbbell row','Dumbbells · Incline bench',3,'8–12','reps','Set your chest against an incline bench and let the dumbbells hang. Pull your elbows toward your ribs, then lower slowly while keeping your chest on the pad.'],
    ['kneeling','Half-kneeling single-arm dumbbell press','Dumbbell',2,'8','each side','Kneel on the same side as the pressing arm with the other foot planted. Brace with your ribs over your pelvis, press overhead, and lower to your shoulder under control.'],
    ['lat','Lat pulldown','Cable machine',3,'8–12','reps','Secure your thighs under the pads. Pull your elbows down and bring the bar toward your upper chest, then let your arms extend slowly without swinging.'],
    ['face','Cable face pull','Cable · Rope attachment',2,'12–15','reps','Set the rope around eye level. Pull the ends toward either side of your face, letting your elbows spread, then return slowly without leaning back.'],
    ['pallof','Pallof press','Cable or resistance band',2,'10','each side','Stand sideways to a cable set around chest height. Hold the handle at your chest, press straight forward, and resist turning toward the cable. Switch sides.']
  ]},
  {name:'Lower body and sprint speed', short:'Lower Body', focus:'Speed', icon:'bolt', tip:'Keep the sprints quick', guidance:'Rest 90–120 seconds between sprints. Use a flat, clear area with room to slow down. Start with controlled efforts in week one, then build up to faster starts.', exercises:[
    ['sprint','Short sprints from a standing start','Flat running space',4,'15','meters','Start with one foot forward. Drive through the ground, swing your arms, and build speed for 15 meters. Ease down after the line and rest 90–120 seconds.'],
    ['leg','Leg press','Leg press machine',3,'8–10','reps','Place both feet on the platform and keep your hips against the pad. Lower until you can still keep your pelvis steady, then drive through your whole foot.'],
    ['rdl','Dumbbell Romanian deadlift','Dumbbells',3,'8–10','reps','Soften your knees and push your hips back. Keep the dumbbells close to your legs. Stop when you feel your hamstrings stretch without rounding your back, then stand tall.'],
    ['lunge','Reverse lunge','Bodyweight or dumbbells',2,'8','each leg','Step backward and bend both knees, keeping your weight centered over the front foot. Push through that foot to stand, then repeat on the other leg.'],
    ['calf','Standing calf raise','Bodyweight or dumbbells',2,'12–15','reps','Stand tall and rise onto the balls of both feet. Pause briefly, then lower your heels with control. Use a support if you need help balancing.'],
    ['plank','Side plank','Mat',2,'20–30','sec each side','Place your elbow under your shoulder and stack or stagger your feet. Lift your hips until your body forms a straight line. Breathe steadily and repeat on the other side.']
  ]},
  {name:'Full body and batting power', short:'Full Body', focus:'Power', icon:'target', tip:'Do power work first', guidance:'Start with the throws and jumps while you’re fresh. Use a wall rated for medicine-ball throws and a low, stable box. Land softly and step down after each jump.', exercises:[
    ['throw','Rotational medicine-ball throw','Medicine ball · Suitable wall',3,'5','each side','Stand sideways to a wall approved for throws. Load the hip away from the wall, drive through your feet, and turn your hips as you release the ball. Reset between reps.'],
    ['jump','Low box jump','Low, stable box',2,'3','reps','Bend slightly at the hips and knees, swing your arms, and jump onto the box. Land softly with both feet, stand tall, and step down after each rep.'],
    ['goblet','Goblet squat','Dumbbell',3,'8–10','reps','Hold the dumbbell against your chest. Sit down between your hips, keeping your whole foot grounded, then drive back up with your chest and hips rising together.'],
    ['incline','Dumbbell incline press','Dumbbells · Incline bench',2,'8–10','reps','Set the bench to a low incline and keep your shoulder blades supported. Lower to either side of your upper chest and press up smoothly.'],
    ['single-row','Single-arm dumbbell row','Dumbbell · Flat bench',2,'10','each side','Support yourself with one hand on the bench. Keep your hips and shoulders square, row the dumbbell toward your hip, and lower it slowly.'],
    ['thrust','Dumbbell hip thrust','Dumbbell · Flat bench',2,'10–12','reps','Rest your upper back against a stable bench with the dumbbell across your hips. Push through your feet and lift until your hips are in line with your torso. Lower under control.']
  ]}
];

const programVersion = 4;
const previousFitnessDays = [
  {...originalDays[0], guidance:'Start with a light warm-up set on the chest press and row. For working sets, leave about two good reps in reserve. Rest 60–90 seconds, or up to two minutes on heavier sets.', exercises:[
    ['machine-chest','Machine chest press','Chest press machine',3,'8–10','reps','Set the seat so the handles start around mid-chest. Keep your back against the pad and feet flat. Press forward smoothly, then bring the handles back under control. Use a dumbbell bench press if the machine is busy.'],
    ['seated-row','Seated cable row','Cable row station · Neutral-grip handle',3,'8–12','reps','Brace your feet and sit tall with a slight bend in your knees. Pull the handle toward your lower ribs without rocking your torso. Reach forward slowly. A seated row machine also works.'],
    ...originalDays[0].exercises.slice(2)
  ]},
  {...originalDays[1], guidance:'Warm up before sprinting. Do your four 15-meter starts in a clear outdoor area with room to slow down, then lift at the gym. Rest 90–120 seconds between sprints and build speed gradually in week one.', exercises:[
    ...originalDays[1].exercises.slice(0,4),
    ['seated-calf','Seated calf raise','Seated calf machine',2,'12–15','reps','Place the balls of your feet on the platform and set the pad just above your knees. Lower your heels, then lift and pause at the top. If your club has no seated calf machine, use a supported standing calf raise with a dumbbell.'],
    originalDays[1].exercises[5]
  ]},
  {...originalDays[2], tip:'Start with jumps and rotation', guidance:'Do the jumps in a clear area where your club allows them, or outside the gym. Reset between reps and land softly. Use light resistance on the cable chop so you can turn smoothly and control the return.', exercises:[
    ['vertical','Standing vertical jump','Bodyweight · Clear floor space',2,'3','reps','Dip at the hips and knees, swing your arms, and jump straight up. Land softly with both feet, let your knees bend, then fully reset before the next rep.'],
    ['woodchop','Standing cable wood chop','Cable tower · Single handle',3,'8','each side','Set the cable near shoulder height. Stand sideways to the tower, hold the handle with both hands, and turn your hips and chest as you pull diagonally toward the opposite hip. Let your feet pivot naturally. Return slowly and switch sides.'],
    originalDays[2].exercises[2],
    ['machine-incline','Incline machine chest press','Incline press machine',2,'8–10','reps','Set the seat so the handles start near your upper chest. Keep your back on the pad, press up and slightly forward, then lower with control. If your club only has a flat chest press, use dumbbells on an incline bench.'],
    ...originalDays[2].exercises.slice(4)
  ]}
];

const strengthFitnessDays = [
  {...previousFitnessDays[0], muscles:['Chest','Back','Shoulders','Biceps','Triceps','Core'], exercises:[
    ...previousFitnessDays[0].exercises.slice(0,5),
    ['cable-curl','Standing cable biceps curl','Cable tower · Straight bar',2,'10–12','reps','Set the pulley low and clip on a straight bar. Keep your upper arms by your sides and curl the bar up without rocking backward. Lower it slowly until your arms are straight.'],
    ['rope-pressdown','Cable rope triceps pressdown','Cable tower · Rope attachment',2,'10–12','reps','Set the rope high. Keep your elbows near your ribs as you straighten your arms and bring the rope toward your thighs. Let your forearms rise slowly while your upper arms stay still.'],
    previousFitnessDays[0].exercises[5]
  ]},
  {...previousFitnessDays[1], muscles:['Quads','Glutes','Hamstrings','Calves','Inner thighs','Core'], exercises:[
    ...previousFitnessDays[1].exercises.slice(0,4),
    ['seated-leg-curl','Seated leg curl','Seated leg curl machine',2,'10–12','reps','Line up your knees with the machine’s pivot. Set the lap pad snugly over your thighs and the moving pad above your heels. Keep your hips in the seat as you curl your heels down and back. Return slowly.'],
    previousFitnessDays[1].exercises[4],
    ['hip-adduction','Seated hip adduction','Inner-thigh machine',2,'12–15','reps','Set the pads against the inside of your thighs and start at a comfortable width. Keep your back against the seat as you bring your thighs together. Let the pads open slowly without forcing a stretch.'],
    previousFitnessDays[1].exercises[5]
  ]},
  {...previousFitnessDays[2], muscles:['Legs','Glutes','Chest','Back','Side shoulders','Rotational core'], exercises:[
    ...previousFitnessDays[2].exercises,
    ['lateral-raise','Dumbbell lateral raise','Dumbbells',2,'12–15','reps','Choose light dumbbells. With elbows slightly bent, raise your arms out and a little forward to about shoulder height. Lower slowly without shrugging or swinging your torso.']
  ]}
];

const treadmillWalk = [
  'treadmill','Treadmill walk','Treadmill',1,'8','minutes',
  'Clip on the treadmill safety key if available and start at an easy walking pace. Use the treadmill controls for speed and incline. Start the app timer when you begin walking and tap Save time when you finish.'
];
const planetFitnessDays = [
  {...strengthFitnessDays[0],exercises:[
    [...treadmillWalk,'Warm-up'],...strengthFitnessDays[0].exercises
  ]},
  {...strengthFitnessDays[1],exercises:[
    ...strengthFitnessDays[1].exercises,[...treadmillWalk,'Easy cooldown']
  ]},
  {...strengthFitnessDays[2],exercises:[
    ...strengthFitnessDays[2].exercises,[...treadmillWalk.slice(0,4),'10',...treadmillWalk.slice(5),'Easy finish']
  ]},
  {name:'Custom workout',short:'Custom',focus:'Your plan',icon:'plus',tip:'Build your own routine',guidance:'Add exercises from the library or create your own. Your saved plan is reusable; changes to an active workout stay in that session.',exercises:[]}
];
const customDayIndex=planetFitnessDays.length-1;

function programDays(version) {
  if (version===programVersion) return planetFitnessDays;
  if (version===3) return strengthFitnessDays;
  if (version===2) return previousFitnessDays;
  return originalDays;
}

function sessionDay(session) {
  const day=baseSessionDay(session);
  if (!session.swaps) return day;
  return {...day,exercises:day.exercises.map((exercise,index)=>
    sessionVariants(session,index).find(option=>option[0]===session.swaps[index])??exercise)};
}
