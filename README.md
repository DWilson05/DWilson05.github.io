# Home Portal

A static project directory with search, category filters, and a browser-only unit converter. The site has no runtime dependencies or build step.

## Preview locally

From the parent of the repository folder, with the folder named `home-portal`, run:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

On Windows, use `py -m http.server 8000 --bind 127.0.0.1` if the `python3` command is unavailable. Open [localhost:8000/home-portal/](http://localhost:8000/home-portal/). Serving via HTTP lets the homepage load the JSON catalog and reproduces the GitHub Pages project path.

## Add a project

Append an entry to the array in `data/projects.json`:

```json
{
  "title": "Unit Converter",
  "category": "Web Apps",
  "description": "Convert between metric and US customary units of length in your browser.",
  "tags": ["JavaScript", "Utility"],
  "sample": true,
  "demo": "./demos/unit-converter/"
}
```

Choose `Web Apps`, `School Projects`, or `Write-ups` for `category`. Use `sample: true` for example entries and omit it for regular projects. The optional `demo`, `source`, and `writeup` fields accept paths relative to the homepage or full HTTP(S) URLs, including demo URLs from other repositories. Omit unused fields.

For a bundled demo, create `demos/your-demo/index.html` alongside any files it needs. Link to it with `"./demos/your-demo/"`. From that demo page, use `../../` to link back to the portal. Preview the card and its links, then commit the catalog and demo together from the repository root:

```sh
git add data/projects.json demos/your-demo/
git commit -m "Add your demo to Home Portal"
git push origin main
```

For a link-only project, stage just `data/projects.json`.

## Publish on GitHub Pages

1. Create an empty public GitHub repository named `home-portal`. Add it as the `origin` remote if needed.
2. Commit the initial site files and run `git push -u origin main`.
3. In the repository, open **Settings → Pages**. Choose **Deploy from a branch**, select **main** and **/(root)**, then save.
4. Open the Pages URL shown by GitHub. The default format is `https://YOUR-USERNAME.github.io/home-portal/`. Later pushes to `main` publish updates.

Keep demo files and project data suitable for a public repository. Link to separately hosted apps when they require a backend.
