// Catalog entries pair each exercise with a demonstration from the credited publisher.
const trainingCatalog = [
  ['incline-push','Incline push-up','Stable bench','8–12','reps','Brace in a straight line with your hands on the bench. Lower your chest to the edge and press away.','u5_UpqaNPkY','Steph Gaudreau'],
  ['floor-press','Dumbbell floor press','Dumbbells · Mat','8–12','reps','Lie with knees bent and lower until your upper arms touch the floor gently. Press the dumbbells back up.','PGpf1CPUpYs','Annie Miller'],
  ['smith-press','Smith machine bench press','Smith machine · Flat bench','8–10','reps','Center the bench and set the safety stops before loading. Lower the bar toward mid-chest and press smoothly.','CqSa88orYIc','KevTheTrainer'],
  ['assist-pull','Assisted pull-up','Assisted pull-up machine','6–10','reps','Use enough assistance to move without swinging. Pull up with your elbows and lower slowly. More selected weight means more assistance.','JcGwiiGyYFA','KevTheTrainer'],
  ['straight-pull','Straight-arm cable pulldown','High cable pulley','10–12','reps','Keep your elbows softly bent. Pull the handle toward your thighs without changing the elbow angle, then return slowly.','nAkTIeJ_Aus','OPEX Fitness'],
  ['stand-row','Standing single-arm cable row','Cable tower · D-handle','8–12','each side','Set the handle near chest height. Row toward your ribs while keeping your shoulders square.','JgjV4Gw6NYs','QuickCoach'],
  ['reverse-deck','Reverse pec deck','Rear-delt fly machine','12–15','reps','Face the pad with the handles near shoulder height. Open your arms out with a soft elbow bend, then return slowly.','jWOwdMdtAfk','Kaylee Jollota'],
  ['hammer-curl','Dumbbell hammer curl','Dumbbells','10–12','reps','Keep palms facing in as you curl. Keep your elbows by your sides and lower slowly.','CFBZ4jN1CMI','National Academy of Sports Medicine'],
  ['kickback','Dumbbell triceps kickback','Dumbbells','10–12','reps','Hinge forward, hold your upper arms by your ribs, and extend your elbows. Return slowly.','ol_34Vwh510','OriGym'],
  ['close-push','Close-grip push-up','Clear floor space','6–12','reps','Place hands near shoulder width, keep elbows close, and lower with your body in a straight line.','z9Wlc5-f8H4','MyTrainingPRO'],
  ['smith-squat','Smith machine squat','Smith machine','8–10','reps','Set safety stops first. Keep your feet planted as you lower to a comfortable depth and stand.','fC5urG2CCr8','KevTheTrainer'],
  ['step-up','Step-up','Low, stable step','8','each leg','Plant your whole foot on the step. Drive through the top leg and step down under control.','URHdW9js6DM','National Academy of Sports Medicine'],
  ['split-squat','Dumbbell split squat','Dumbbells','8','each leg','Keep both feet planted in a split stance. Bend both knees and drive through your front foot to rise.','Ca9P1Te6vvA',''],
  ['lying-curl','Lying leg curl','Lying leg curl machine','10–12','reps','Line up your knees with the pivot. Curl the roller toward your glutes while keeping your hips on the pad.','d6sg829PgNs','KevTheTrainer'],
  ['ball-curl','Stability-ball hamstring curl','Stability ball · Mat','8–12','reps','With heels on the ball, raise your hips and draw the ball toward you, then extend your legs slowly.','sn9ljNil_F4','HNL Movement'],
  ['one-bridge','Single-leg glute bridge','Mat','8–12','each leg','Push through one planted heel to lift your hips without rotating your pelvis. Lower slowly.','lHXShY-FivU','National Academy of Sports Medicine'],
  ['db-calf','Seated dumbbell calf raise','Bench · Dumbbell · Stable foot support','12–15','reps','Support the dumbbell over your thighs. Raise and lower your heels under control.','M5Pb5C7PgPc','Testosterone Nation'],
  ['one-calf','Single-leg calf raise','Stable support','12–15','each leg','Hold a stable support, rise on one forefoot and lower slowly. Switch sides.','a6YrB_aULZY','OPEX Fitness'],
  ['side-lunge','Lateral lunge to balance','Clear floor space','8','each leg','Step sideways, sit into the stepping hip and push back to a balanced standing position.','WFmIGf0kyEs','National Academy of Sports Medicine'],
  ['band-adduct','Standing band hip adduction','Band · Secure low anchor','12–15','each side','Stand side-on with the inside ankle attached. Sweep that leg toward your midline without turning your hips.','mX4EVBcATFo',''],
  ['dead-bug','Dead bug','Mat','8','each side','Brace your trunk, then slowly extend the opposite arm and leg. Return before switching sides.','bxn9FBrt4-A','National Academy of Sports Medicine'],
  ['bird-dog','Bird dog','Mat','8','each side','From hands and knees, reach the opposite arm and leg without rotating your trunk.','ZdAHe9_HeEw','National Academy of Sports Medicine'],
  ['suitcase-carry','Suitcase carry','One dumbbell · Clear walking lane','20–30','sec each side','Walk tall with a dumbbell by one side. Keep your shoulders level and switch hands halfway.','emxUmT3Gcg0','Steph Gaudreau'],
  ['recumbent','Recumbent bike','Recumbent exercise bike','8','minutes','Adjust the seat so your knee stays slightly bent at the far pedal. Pedal at an easy pace.','qkLUV9utS6c','KevTheTrainer'],
  ['elliptical','Easy elliptical','Elliptical machine','8','minutes','Use low resistance and a smooth pace. Hold the stationary handles while stepping on or off.','EesEvYohy5o','Rehab and Revive'],
  ['upright-bike','Upright bike','Upright exercise bike','8','minutes','Adjust the saddle to leave a small knee bend at the bottom of each pedal stroke. Start easy.','sM6X37l95B8','KevTheTrainer'],
  ['march','March in place','Clear floor space','8','minutes','March at a conversational pace and let your arms swing naturally. Record total minutes.','JHFEJNg0_sM',''],
  ['shuffle','Lateral shuffle','Clear floor space','10','meters','Stay low and take quick side steps without crossing your feet. Leave room to slow down.','8cPIZcnEf7o','Steph Gaudreau'],
  ['band-curl','Resistance-band curl','Resistance band','10–12','reps','Stand securely on the band, keep your elbows by your sides, and curl without leaning back.','sgP2i6_y4uk','Arthritis Foundation'],
  ['concentration','Dumbbell concentration curl','Dumbbell · Bench','10–12','each side','Sit and brace your upper arm against your inner thigh. Curl and lower without swinging.','Jvj2wV0vOYU','ScottHermanFitness'],
  ['band-face','Resistance-band face pull','Band · Secure face-height anchor','12–15','reps','Pull the band toward either side of your face, then return slowly while staying upright.','jIdTTbtUXGo',''],
  ['band-triceps','Resistance-band pressdown','Band · Secure high anchor','10–12','reps','Keep your upper arms by your sides as you straighten your elbows. Return slowly.','yEyY_MrMEqw','Jeremy Reid'],
  ['cable-adduct','Standing cable hip adduction','Low cable pulley · Ankle cuff','12–15','each side','Stand side-on, bring the inside leg toward your other foot, and return under control.','QWKZHPZhUTs',''],
  ['press-calf','Leg press calf raise','Leg press with suitable footplate','12–15','reps','Use light resistance and follow the machine setup. Move at the ankles with the balls of your feet securely on the platform.','dhRz1Ns60Zg',''],
  ['db-shoulder','Dumbbell overhead press','Dumbbells','8–12','reps','Press overhead with your ribs stacked over your pelvis. Lower to shoulder height under control.','7k7bP5sfhjY','The Fitness Experimenter'],
  ['db-side','Dumbbell lateral lunge','Dumbbells','8','each leg','Step to the side, bend the stepping knee and sit into that hip. Push back to standing.','HLDhxSqMQyE','Ashley Borden']
];

const movementGroups = [
  ['machine-chest','bench','incline','machine-incline','push-up','incline-push','floor-press','smith-press','close-push'],
  ['seated-row','machine-row','chest-row','single-row','stand-row','lat','assist-pull','straight-pull','db-pullover'],
  ['lat','assist-pull','straight-pull','db-pullover','stand-row','single-row','machine-row','chest-row'],
  ['face','db-reverse-fly','band-face','reverse-deck','chest-row','stand-row','lateral-raise','machine-row'],
  ['cable-curl','db-curl','hammer-curl','band-curl','concentration','assist-pull'],
  ['rope-pressdown','db-triceps','band-triceps','kickback','close-push','floor-press','incline-push'],
  ['plank','pallof','band-pallof','suitcase-carry','dead-bug','bird-dog','woodchop','band-chop'],
  ['woodchop','band-chop','throw','band-pallof','suitcase-carry','dead-bug','bird-dog'],
  ['kneeling','db-shoulder','lateral-raise','incline','floor-press','incline-push','reverse-deck'],
  ['leg','goblet','bodyweight-squat','smith-squat','split-squat','step-up','lunge','db-side','side-lunge'],
  ['seated-leg-curl','lying-curl','ball-curl','hamstring-walkout','rdl','one-bridge','thrust'],
  ['hip-adduction','lying-adduction','band-adduct','cable-adduct','side-lunge','db-side'],
  ['seated-calf','db-calf','calf','one-calf','press-calf','step-up'],
  ['treadmill','walk-floor','elliptical','upright-bike','recumbent','march'],
  ['sprint','shuffle','vertical','jump','step-up','march','walk-floor','side-lunge'],
  ['vertical','jump','sprint','shuffle','step-up','bodyweight-squat','split-squat']
];

const daySuggestions = [
  ['floor-press','assist-pull','reverse-deck','hammer-curl','db-triceps','db-shoulder','band-pallof','stand-row','incline-push'],
  ['lying-curl','split-squat','side-lunge','one-calf','dead-bug','step-up','one-bridge','elliptical','cable-adduct'],
  ['throw','shuffle','db-shoulder','floor-press','stand-row','suitcase-carry','band-chop','split-squat','recumbent']
];
