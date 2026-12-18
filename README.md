# Crease Strength Trainer — GitHub Pages + Vercel

This release keeps the existing Crease Strength navy-and-white mobile and desktop interface, including workout plans, exercise demonstrations, extra sets, training preferences, sports calendar, treadmill, progress, food scanner and meal history. No DreamHost, Python CGI or database is required.


## Custom workouts and activity calendar

- Select **Training → Custom** to build a reusable workout from any library exercise or create your own with custom sets and repetitions. The original three workouts are unchanged. Use **Edit day** to edit or remove exercises, and **Add exercise** while a workout is active to add an exercise to that session only.
- Select **Calendar** to see the full month and the selected day's activity list. Solid markers indicate logged activity; outlined markers indicate scheduled activities. Gym workouts appear automatically when finished. Use **Schedule gym** to select a workout plan, date, optional time and location. Start the scheduled workout on that date to link it to the completed session automatically.
- Use **Add sport** to schedule cricket, pickleball, or another activity. Enter minutes played once the activity is completed. Edit or remove entries from the day agenda or upcoming schedule.
- The custom plan, gym schedule, sports entries and completed workouts are stored on your device and included in the existing JSON backup. No new server or database is needed.


## 1. Before updating — protect your saved history

On each device, open your existing app, go to **Progress → Backup and restore → Download backup**, and keep the JSON file. If you keep the same GitHub Pages website origin and browser profile, existing local workouts and meals will remain available. If you change the domain or browser, import the backup on the new site. Do not clear browser website data.

This release does not perform automatic device sync. It stores workouts, meal history and preferences on each device and supports backup/restore. If your previous version actually used a working sync server, make sure all devices have exported their latest records before switching. Scanner credentials never travel with backup files.

## 2. Update your GitHub Pages repository

1. Extract the ZIP. It contains a folder named `crease-strength`. Copy its **contents**, including the `vercel-api` folder, into the existing GitHub repository where your app's `index.html` currently lives. Preserve your repository's .git directory and existing Pages settings. Publish from the same folder/branch you already use.
2. Delete the obsolete `sync.cgi`, `nutrition_server.py` and `sync.js` files from that repository. They are not used by this release. Keep any unrelated files.
3. Commit and push the updated code. For example, from the repository root after copying files:

   ```sh
   git add -A
   git commit -m "Add Vercel nutrition scanner"
   git push
   ```

   Check your staged files before committing. The included .gitignore ignores local environment files; do not commit API credentials, private keys or personal backups. If your repository already has a .gitignore, merge these ignore rules rather than replacing unrelated rules.
4. Keep your existing GitHub Pages URL, for example `https://YOUR-USERNAME.github.io/crease-strength/`. The app will work with manual logging and workouts even before the scanner is connected.

For local UI testing only: serve the folder with `python -m http.server 8080` or `npx serve .`. A local static server cannot run the nutrition API. AI lookups require the deployed HTTPS frontend with its origin configured below.

## 3. Create your Vercel backend

1. Sign in to [Vercel](https://vercel.com/) using your GitHub account. Select **Add New → Project** and import the same GitHub repository.
2. Set **Root Directory** to `vercel-api` (if your app files are in a folder such as `docs`, set it to `docs/vercel-api`). Choose framework preset **Other**. Leave the Build Command, Install Command and Output Directory at defaults. The backend uses Node.js with no external npm packages. The static landing page is in `public/`; the server function is in `api/nutrition.js`.
3. Generate your own scanner access key on your computer with Node.js (do this in a terminal, not in GitHub):

   ```sh
   node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
   ```

   Copy the resulting 43-character private key. Keep it in a password manager. Use a different value from any OpenAI key or old sync key.
4. Create an API project/key at [platform.openai.com/api-keys](https://platform.openai.com/api-keys) and configure API billing. API usage is separate from a ChatGPT subscription.
5. Add the following **Environment Variables** in your Vercel project. Set them for Production, or for Preview too if you intentionally test previews.

   | Name | Value |
   |---|---|
   | OPENAI_API_KEY | Your actual OpenAI API key (private; never put in GitHub or app settings) |
   | CREASE_SCAN_KEY | The 43-character key generated in step 3 |
   | CREASE_ALLOWED_ORIGINS | `https://YOUR-USERNAME.github.io` (use your actual GitHub Pages host; no repository path) |

   If your frontend has a custom domain, set its HTTPS origin instead, e.g. `https://training.example.com`. Several exact HTTPS origins can be comma separated. Do not include repository paths or use a wildcard. Scanner settings use the Vercel deployment's URL, **not** the GitHub Pages URL.

   Optional environment variable: `CREASE_NUTRITION_MODEL` defaults to `gpt-6.1-terra`; if you set another model it must support image input and structured outputs via OpenAI Responses API.

6. Deploy. If your Vercel project is already deployed, redeploy after adding/changing environment variables. Use its stable production URL, e.g. `https://your-crease-scanner.vercel.app`. The production scanner route must be accessible to your GitHub Pages app; if Vercel Deployment Protection intercepts it with a login page, configure production access for this scanner-only project. The endpoint itself always requires your scanner key for requests.
7. Visit the production URL and confirm it shows a Crease Strength Scanner landing page. The landing page does not test your OpenAI API key.

## 4. Connect scanner and start using the app

1. Open your existing GitHub Pages Crease Strength app. Open **Nutrition → Scanner settings** (also available from the desktop sidebar and Progress).
2. Paste your Vercel deployment URL and the private **CREASE_SCAN_KEY** value. Select **Save and test connection**. This checks the deployment and scanner key and detects whether an OpenAI API key is configured on the server; it does not make a paid AI call or prove model access.
3. Choose **Nutrition → Scan food → Take photo** or **Choose photo**. Select Meal photo or Nutrition label; add portion notes (optional); select **Analyze photo**. Review and correct the returned foods, amounts, serving units, calories, protein, carbohydrates and fat. Select **Save meal**.
4. For packaged foods, use **Scan package**, enter the barcode digits or photograph it, then tap **Look up barcode**. If the product is missing or incomplete, scan its label or enter values manually. Barcode lookups use Open Food Facts and do not require an OpenAI API key.
5. Use daily logs and the 7-day history to review recorded meals. Meal photos are re-encoded and stripped of EXIF metadata before transmission. The photo and notes are sent to Vercel and OpenAI only if you analyze the photo. The app stores the editable numeric estimates, not the photos.

Estimates are not measurements: a photo cannot reliably determine exact quantities, cooking oil or hidden ingredients. Label values and measured portions can be more accurate. Unknown macros remain unknown rather than being counted as zero. The Nutrition daily log includes an editable daily calorie reference (initially 2,200 kcal), calories logged, remaining calories, and a progress bar for the selected date. Select **Edit target** to change it or turn it off. The reference is a flexible estimate, not a restriction; needs may vary with activity. Targets are saved locally and included in backups. The app does not give diet advice.

## 5. Privacy, costs and troubleshooting

- The OpenAI API key is used only by the Vercel server. Your separate scanner access key is stored in your device's browser for requests and is not saved in GitHub or exported in backups. Protect it like a password. Anyone with the scanner key could make requests, even if they spoof a browser's Origin header; CORS is not authentication.
- There is no server-side database or durable global request quota. The API validates the key, exact allowed origin, request size and photo data, and caps AI output and request time. Paid AI usage still depends on your requests. Set usage alerts and appropriate provider/project limits, monitor charges, and rotate the scanner key if it leaks. Reconnect your devices after rotation. Server logs/provider retention policies may apply to requests; the app itself does not keep photos or logs on Vercel.
- **Could not reach scanner**: check the HTTPS Vercel production URL, the exact GitHub Pages HTTPS origin in `CREASE_ALLOWED_ORIGINS`, environment variables, production deployment protection and internet connection. Redeploy after changing environment variables.
- **Incorrect key**: use the 43-character generated scanner key, not your OpenAI API key. If settings display Connected but photo scan fails, check the API key's billing/model access. Manual logging is still available.
- **Old screen / private sync key**: be sure you uploaded the full release; wait for Pages deployment, close and reopen the site, reload once while online. The service worker cache version was updated. Do not clear site data without first exporting a backup.
- **iPhone install**: open the GitHub Pages address in Safari → Share → Add to Home Screen. Launch that icon consistently to keep the same local records.
- **New phone or computer**: export and import a backup under Progress. Automatic cross-device synchronization is intentionally not included; this avoids a database. Connect the scanner separately on each device.

## Project structure

```
crease-strength/       # Copy contents into existing Pages publish folder
  index.html
  *.css                # Existing navy/white design
  *.js                 # Training, workouts, scanner and meal log
  manifest.webmanifest
  sw.js
  media/
  vendor/
  .nojekyll
  .gitignore
  README.md
  vercel-api/          # Vercel Root Directory
    api/nutrition.js   # Authenticated POST endpoint
    public/index.html
    package.json
    vercel.json
    .env.example       # Empty placeholders only
    test/
```

Run the backend's mocked API tests locally with `cd vercel-api && npm test`. These tests check authorization, CORS, input rejection, provider-response handling and barcode fallback. Live paid service calls require your own keys and deployment.

References: [Vercel Node.js functions](https://vercel.com/docs/functions/runtimes/node-js), [Vercel environment variables](https://vercel.com/docs/environment-variables), [OpenAI model documentation](https://developers.openai.com/api/docs/models/gpt-6.1-terra).

The scanner integration uses no third-party npm packages. The existing barcode decoder and exercise images remain bundled with their original credits.
