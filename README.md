# Karwa Lo
_ab to karwa lo....._

A single-organizer party planner for friends. Built with HTML, CSS and JavaScript. All images, icons and fonts are included. No package installation, build step, API keys or database required.

## Update an existing Karwa Lo site

Replace only the original app.js in the same GitHub Pages folder. Commit the change and wait for Pages deployment. Refresh the site without clearing storage. Keep the same website address and browser for existing organiser records.

## Send a party-specific link

Open the published site, select or create a party and optionally add a message under Edit party. Choose Share invite → Copy party link or Share on WhatsApp. Preview as guest shows the read-only invitation. The recipient can save it under My parties → Saved invites on their browser, bookmark the link or send an RSVP via WhatsApp. The organiser records replies manually.

Each #party=v1 link contains the name, date, local event time, location, guest message and an invitation identifier. Anyone with it can read, modify or forward those details. Only include information suitable for sharing. Invite links do not include people, expenses, contributions or tasks. The event time is shown as entered without timezone conversion.

The link captures details at sharing time. Resend after an edit. Old links cannot be revoked and do not update. Keep the same site path and support for the v1 format so links continue working. Opening the base address alone shows the local planner. Test a link in a private window before sending.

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
- Use the published site for invitations. Local file links cannot be shared across devices.

## Privacy and limitations

Party edits stay in the current browser's local storage. Clearing site data removes them. Switching to another device, browser or domain does not transfer them. Publishing source does not upload your saved parties. The base URL opens the planner. Shared links open a guest view. No live collaboration, payment processing or automatic messaging is included.

## Development

Edit `index.html`, `styles.css` and `app.js` directly. Keep asset paths relative for project sites. Run `node test.cjs` from this directory with Node.js 18+ for 10,000 budget and settlement scenarios. No npm install needed.

Outfit font and Lucide icons have separate notices in `font-license.txt` and `icons-license.txt`. The supplied photo logo is included for this project.
