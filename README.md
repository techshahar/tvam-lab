# TVAM Lab website

A static lab website for GitHub Pages, with a built-in admin editor.

## Working on your computer (start here)

**Windows:** double-click **Start site.bat**. A small window opens and your browser opens the admin page at http://localhost:8000/admin.html.
- Edit, then press **Save** (or Ctrl+S). Changes go straight into `content.json` in this folder, and the previous version is kept as `content.json.bak`.
- Photos you upload are saved in `assets/uploads/`.
- Click **View site** to see the public site, and refresh it after saving.
- Close the small window to stop. Nothing is published online until you put the folder on GitHub (below).

If Windows shows a "protected your PC" message, click **More info → Run anyway**. The script only serves this folder to your own computer.

**Mac/Linux:** run `python3 serve.py` in this folder.

- `index.html`: the public site. It reads everything it shows from `content.json`.
- `admin.html`: the editor. You can drag sections to reorder them, switch them on or off, click any text to edit it, add people, projects and papers, and upload images. **Publish** commits `content.json` (and any uploaded images) to this repository.
- `content.json`: all the site's text and settings.
- `assets/`: styles, scripts, the TVAM diagram and uploaded images (`assets/uploads/`).

## One-time setup

1. **Create the repository.** On github.com click **New repository**, name it (for example `tvam-lab`), make it **Public**, and upload all these files to it.
2. **Turn on GitHub Pages.** Go to **Settings → Pages → Build and deployment**, set Source to **Deploy from a branch**, Branch to **main** and folder to **/ (root)**, then save. After a minute the site is live at `https://<your-username>.github.io/tvam-lab/`.
3. **Create a token for the admin page.** Go to **GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
   - Repository access: **Only select repositories**, then pick this repository.
   - Permissions: **Contents → Read and write**.
   - Set an expiry date. Renew the token when it expires.
4. **Open the admin page** at `https://<your-username>.github.io/tvam-lab/admin.html`, click **GitHub settings**, and enter your username, the repository name, `main` and the token. The token stays in that browser only.

## Day-to-day editing

Open `admin.html`, make changes, and click **Publish**. The live site updates within a minute or two. Unpublished changes are kept in your browser, so closing the tab doesn't lose them.

Anyone can open `admin.html`, but nobody can publish without a token. Give each editor their own token, or add them as collaborators so they can create one.

## Custom domain (optional)

To use an address like `tvam.technion.ac.il`, ask Technion IT for a CNAME record pointing to `<your-username>.github.io`. Then enter the domain under **Settings → Pages → Custom domain**.

## Note

Opening `index.html` by double-clicking it doesn't work, because the page has to fetch `content.json`. Always use **Start site.bat** (or `serve.py`).
