# Crease Strength Trainer

The website includes a cricket and pickleball calendar, a suggested workout on the Training page, full and 30-minute gym plans, one-handed workout controls, automatic rest, workout recaps, set comparisons, treadmill tracking, and optional device sync.

## Open the app

On Windows, right-click the ZIP and choose **Extract All**. Open the extracted `crease-strength` folder. The HTML, JavaScript, CSS, and `media` directory should be together. For the full local preview, including YouTube embeds, use the local server below.

## Run locally

Unzip the archive. In a terminal inside the `crease-strength` folder, run `python3 sync.cgi serve` and open [localhost:8080](http://localhost:8080). Use `py sync.cgi serve` on Windows if that is your Python command. The local preview listens only on your computer.

## Use the training dashboard

The Training page puts the selected workout, weekly calendar, and day selector together. Tap the date above the workout to jump to the weekly calendar.

- Add cricket matches, pickleball games, or practice dates under **Calendar** on Training or **Sports calendar** in the desktop sidebar. The suggested gym session leaves the heavy leg day out of its suggestions within two days of a scheduled sport event.
- Pick **30-minute plan** on the Training page for a shorter session. Its set count and exercise list are saved with that workout. Actual workout length depends on your pace.
- Set **Automatic rest** on a strength exercise. On phones, **Save set** and **Next exercise** stay within reach. Enter reps for the set before saving it from the bottom controls.
- Select a training day and use **Add exercise** to browse suggestions with photos and videos, or **Create custom exercise** to enter your own sets, target, notes, and optional HTTPS photo and YouTube links.
- During a full or 30-minute workout, tap **Add exercise**, choose a suggested exercise or create a custom one, then tap **Add to this workout**. The app opens the new exercise for logging and keeps your saved sets. This adds it to the current session. To add it to future workouts, use **Edit day → Add exercise**.
- Use **Edit day** to replace, remove, or restore an exercise for future workouts. Use **Replace or skip** in an active workout to make a change just for that session while keeping completed sets. The default plans offer four to six substitutes per exercise. Customized plans can show fewer if some substitutes are already assigned. Each built-in substitute has an exercise or equipment photo and a YouTube demo.
- The **This week** calendar highlights today and marks gym, cricket, and pickleball days. Use **Sports calendar → Edit / log time** to enter minutes actually played. Total activity adds workout time and logged sports time. Treadmill time is already part of the workout and is displayed separately without being added twice.
- The rest timer and treadmill target play a chime while the app is active and sound is enabled. Use **Test sound** after opening the app on your device. Workout clocks use `h:mm:ss` after the first hour.
- After you log a set, the comparison shows what you did for that set last time. At the end of the workout, the recap shows duration, sets, treadmill time and pace when available, and personal bests.

## Upload to DreamHost and connect two devices

1. Upload the contents of `crease-strength` to the domain's web directory and enable HTTPS. Keep the relative paths together. The website files also run on a static host.
2. To enable sync, open your DreamHost shell in the directory that contains `sync.cgi`. Run `chmod 755 sync.cgi`, then run `python3 sync.cgi create-key`. The command prints a private key. If your server uses another Python path, update the first line of `sync.cgi` to match it.
3. Open the new HTTPS site on both devices. Use **Device sync** in the desktop sidebar or on the Progress screen and enter the same key on each device. You can also select **Sync now**. If both devices have local changes, **Merge and sync** combines their saved workout histories and keeps settings from the device initiating the merge where both have settings.

The sync database is created under `~/.crease-strength/`, outside the web directory. Sync covers saved workouts, preferences, favorites, and scheduled training and sport events. A workout in progress stays on the device where it started. The static website and local logging work without a connected device.

[DreamHost Python CGI setup](https://help.dreamhost.com/hc/en-us/articles/216128557-Guidelines-for-setting-up-a-Python-file-at-DreamHost)

## Move existing data

Download a JSON backup from **Progress → Backup and restore** on your old site. Import it on the updated site before pairing your second device. Existing Crease Strength backups work with this release.

On iPhone, open the hosted HTTPS site in Safari and choose **Share → Add to Home Screen**. Equipment videos use YouTube.

## Trainer dashboard

Open **Training → Set up training** to choose your main goal, target gym days, and typical session length. Use the readiness check on the Training page before you start. A 30-minute preference or low-energy check-in selects the shorter routine. The planner considers your saved training this week and the next cricket or pickleball date. You can choose any day manually.

The workout screen includes a warm-up checklist and exercise cues. At checkout, you can add a session rating. Your training preferences, daily check-in, and saved session ratings travel with backups and device sync. An in-progress warm-up checklist stays with your active workout and its local backup.
