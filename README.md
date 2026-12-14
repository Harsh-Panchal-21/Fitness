# Crease Strength

This is the standalone source for the three-day Planet Fitness cricket training app, exported from the published app. It includes the workout planner, guided set logging, exercise photos and videos, machine swaps, exercise trends, match calendar, and JSON backup and restore.

## Run locally

Unzip the archive. In a terminal, open the `crease-strength` folder and run:

```sh
python3 -m http.server 8080
```

Open [localhost:8080](http://localhost:8080/) on that computer. On Windows, use `py -m http.server 8080` if the `python3` command is unavailable.

## Host the app

Upload the contents of `crease-strength` to the web root or an HTTPS subfolder on a static web host. Keep the script files, `sw.js`, `manifest.webmanifest`, and the `media/` folder together. For DreamHost, use your domain's web directory. The app runs as static HTML, CSS, and JavaScript with no build step, database, or API key.

On iPhone, open your hosted HTTPS address in Safari, tap **Share**, then **Add to Home Screen**. The exercise videos use YouTube and need an internet connection. Equipment photos and animations are included in the app. Image and video credits appear on the exercise screens.

The original site's ChatGPT sign-in is provided by its hosting platform. Configure access controls on your hosting service if you want your copy to be private.

## Move your workout history

History and settings are saved in the browser for each website address. On the original site, open **Progress → Backup and restore → Download backup**. On your hosted copy, use the same screen to import that JSON file. This source archive contains the app and its assets.

## Main files

| File | What it controls |
| --- | --- |
| `index.html` and `style.css` | App structure and visual layout |
| `program.js` | The training days, exercise instructions, sets, and reps |
| `app.js` | Guided workouts, logging, navigation, rest timer, and history |
| `schedule.js` | Custom exercises and training-day additions |
| `extras.js` and `extras-ui.js` | Progression, swaps, matches, charts, and backup |
| `equipment.js`, `demos.js`, and `videos.js` | Photo credits, animated illustrations, and YouTube references |
| `manifest.webmanifest` and `sw.js` | Home Screen installation and offline app files |
| `media/` | Equipment photos, header image, and app icons |
