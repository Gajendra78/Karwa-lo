# Karwa Lo
_ab to karwa lo....._

A single-organizer party planner for friends. Built with HTML, CSS and JavaScript. All images, icons and fonts are included. No package installation, build step, API keys or database required.

## Publish with GitHub Pages

1. Create a new repository named `karwa-lo` at https://github.com/new. Choose Public only if you want the source and your photo logo to be publicly visible.
2. Extract the ZIP. Upload all files inside it using **uploading an existing file** or **Add file → Upload files**. Commit to `main`. Check that `index.html` is directly at the repository root.
3. Open **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, select **main** and **/ (root)**, then **Save**.
4. After deployment finishes, open the site link shown in Pages. The usual project address is `https://YOUR-USERNAME.github.io/karwa-lo/`.

[GitHub Pages guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Try locally

Open `index.html` for a quick look. For consistent local storage, run `python -m http.server 8000` in the extracted folder (Windows users can use `py -m http.server 8000`) and open http://localhost:8000/.

## Plan a party

- Explore Friday Night Chill or press **New party** (the plus on mobile).
- In **Squad**, enter each person's maximum contribution in whole rupees. Only Going friends count. A ₹0 limit is allowed.
- Add planned costs and change them to Paid when purchased. Record the actual payer. The budget warns when costs exceed the limits.
- Assign tasks. Check for reassignment after changing someone's RSVP.
- Confirm the final guest list before settling. The app divides paid costs equally up to each limit, distributing rounding differences in whole rupees. A cancelled payer keeps credit for purchases. Uncovered costs block settlement suggestions.
- Share invite prepares editable text for WhatsApp or copying. It excludes individual limits.

## Privacy and limitations

Party edits stay in the current browser's local storage. Clearing site data removes them. Switching to another device, browser or domain does not transfer them. Publishing source does not upload your saved parties. Other people opening the website start with their own sample data. No live collaboration, payment processing or automatic messaging is included.

## Development

Edit `index.html`, `styles.css` and `app.js` directly. Keep asset paths relative for project sites. Run `node test.cjs` from this directory with Node.js 18+ for 10,000 budget and settlement scenarios. No npm install needed.

Outfit font and Lucide icons have separate notices in `font-license.txt` and `icons-license.txt`. The supplied photo logo is included for this project.
