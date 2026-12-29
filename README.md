# Song League

Your Spotify listening history as a league: every song is a team.

**Song League.** Bring in your Extended Streaming History, sort songs into the nine genres, then watch every league, cup and award play out month by month, with song and artist pages, a record book and a trophy room.

## Put it on GitHub

1. On GitHub, create a new **public** repository, for example `song-league`.
2. Click **Add file → Upload files** and drag in `index.html`, `styles.css`, `app.js`, `engine.js`, `trophies.js`, `league.js`, `views.js`, `pages.js` and this `README.md`. Or use **Add file → Create new file** and paste each one in with the same name. Then click **Commit changes**.
3. Go to **Settings → Pages**. Under **Build and deployment**, set **Source** to **Deploy from a branch**, pick **main** and **/(root)**, and click **Save**.
4. After a minute or two, the site is live at `https://YOUR-USERNAME.github.io/song-league/`.

Updating later works the same way: upload the new files over the old ones.

**After the December 11 update:** import your Spotify zip once more. Album names are now read from your files, and The Album Royale and Album of the Month need them. Results you've already seen don't change.

## Using it

1. Open the site and choose **Import**. Pick the zip Spotify emailed you (`my_spotify_data.zip`), or the `Streaming_History_Audio_….json` files inside it.
2. Go to **Settings → Load starting sorts** and choose `starting-sorts.json`. This fills in your existing genre sorts so you only sort what's left. **Don't upload that file to GitHub**; it's your personal data.
3. Choose **Check matches**. For each group of look-alike songs (a live take, a radio edit, a cover), select the songs and choose **Same song**, **Alternate versions** or **Separate**, then **Done with this group**.
4. Choose **Sort** and work through the list. Your progress saves after every song.
5. Once everything is sorted, pick one of the three ways in: **month by month from the start**, **month by month since your last import**, or **jump to the present**. Each month has a summary, and **Explore the league** shows the tables, cups, awards and rankings as they stood that month.

## Where your data lives

Your history, sorts and song links are saved in the browser on the device you import from. Nothing goes to GitHub or anywhere else. Use **Settings → Save a backup** now and then, and **Restore a backup** on a new device or browser.

## Saves on GitHub

**Settings → Saves on GitHub** can store each backup as its own file in this repository, in `my saves/CalyxanBackups/`. Opening the app on another device loads the newest save automatically. If that device has changes it hasn't saved, it asks first.

- **Reading saves** needs nothing extra, because the repository is public.
- **Saving** needs a fine-grained token: on GitHub, go to Settings → Developer settings → Personal access tokens → Fine-grained tokens. Give it access to this repository only, with **Contents: Read and write**, and paste it into Settings on each device that saves. The token stays in that browser and never goes into a save.
- **What's in a save:** everything: your listening history, sorts, song links, settled history, replay progress and settings, zipped (a few MB). Another device needs nothing else.
- **Who can see it:** the repository is public, so anyone can read these saves.

## The rules it follows

- A stream is a play of 30 seconds or more. If Spotify's export lists the same play twice (same time, same song), it counts once.
- The same song means the same title and artist, with "Remastered" versions merged into the original.
- A song needs a genre once it passes 30 lifetime minutes or 10 minutes in one calendar month (Eastern time).
- **Same song** merges song IDs: their plays add together and they compete as one song under the most-played name. **Alternate versions** stay separate songs but carry a shared tag for later use. You can change either from the Library at any time.
- Once you've seen results, they're settled. Sorting or linking songs later only changes results from the next day you haven't seen, and a newer Spotify export never rewrites days you've already seen. A league song you move to another genre leaves its league, which plays the season one short, and one extra song is promoted at each level below.
- A song belongs to the album it was most often played from. Deluxe and remastered editions count as separate albums.
- A song's genre comes from your sort, then its artist's default genre. A song whose title is shared with another artist's song always needs your own sort.
