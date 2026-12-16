# Crease Strength Trainer

The website includes a cricket and pickleball calendar, a suggested workout on the Training page, full and 30-minute gym plans, one-handed workout controls, automatic rest, workout recaps, set comparisons, treadmill tracking, and optional device sync.

## Run locally

Unzip the archive. In a terminal inside the `crease-strength` folder, run `python3 sync.cgi serve` and open [localhost:8080](http://localhost:8080). Use `py sync.cgi serve` on Windows if that is your Python command. The local preview listens only on your computer.

## Use the training dashboard

- Add cricket matches, pickleball games, or practice dates under **Calendar** on Training or **Sports calendar** in the desktop sidebar. The suggested gym session leaves the heavy leg day out of its suggestions within two days of a scheduled sport event.
- Pick **30-minute plan** on the Training page for a shorter session. Its set count and exercise list are saved with that workout. Actual workout length depends on your pace.
- Set **Automatic rest** on a strength exercise. On phones, **Save set** and **Next exercise** stay within reach. Enter reps for the set before saving it from the bottom controls.
- During a workout, tap **Equipment busy or unavailable?** to see matching substitutes and their equipment and setup cues. Tap **Photo and video** to preview a substitute, or choose **Use this exercise** to switch and open its guide. Exercise photos are saved with the app. Demo videos are credited in the guide and stream from YouTube. Saved sets stay with the exercise you performed. **Change exercise** lets you restore the original. An easy walk is available if the treadmill is busy. Time it separately and enter the minutes.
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
