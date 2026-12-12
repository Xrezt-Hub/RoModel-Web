# RoModel Official Website (`RoModel-Web`)

Blender-inspired dark studio website for **RoModel** (Android 3D Modeling, Rigging, Lighting & Google Filament PBR Studio), built with **Vite + React + Tailwind CSS + Three.js** and **Netlify Functions v2** for direct latest-build APK downloads from a private repository with zero GitHub redirects.

## Deploy on Netlify (Mobile Friendly)

1. Open [app.netlify.com](https://app.netlify.com) → **Add new site** → **Import an existing project**.
2. Select **`Xrezt-Hub/RoModel-Web`**.
3. Netlify automatically detects `netlify.toml` (`npm run build`, publish `dist`, functions `netlify/functions`).
4. Go to **Site configuration → Environment variables** and add:

| Variable | Value |
|---|---|
| `GITHUB_TOKEN` | Fine-Grained GitHub PAT scoped to `GoyDevv/RoModel` with **Actions: Read-only** |
| `GITHUB_OWNER` | `GoyDevv` |
| `GITHUB_REPO` | `RoModel` |
| `GITHUB_WORKFLOW_FILE` | `android-apk.yml` |

5. Trigger a redeploy — visitors can now click **Download RoModel APK** to download the latest `.apk` directly from your site without ever seeing or visiting GitHub.
