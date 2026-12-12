# RoModel Official Website (Netlify)

Blender-style dark 3D studio website for **RoModel** (`com.logosforgestudios.romodel`) with an interactive Three.js PBR viewport and a **private-repo-safe direct APK download proxy** powered by Netlify Functions v2.

## Deploy on Netlify

1. Import **`Xrezt-Hub/RoModel-Web`** in Netlify (**Add new site → Import an existing project**).
2. Netlify auto-detects `netlify.toml` (`npm run build`, publish `dist`, functions `netlify/functions`).
3. Add these **Environment Variables** in **Site configuration → Environment variables**:
   - `GITHUB_TOKEN`: Fine-Grained Personal Access Token scoped **only** to `GoyDevv/RoModel` with **Actions: Read-only** permission.
   - `GITHUB_OWNER`: `GoyDevv`
   - `GITHUB_REPO`: `RoModel`
   - `GITHUB_WORKFLOW_FILE`: `android-apk.yml`
4. Trigger a deploy — `/api/build-info` and `/api/download-latest-apk` will stream the latest compiled `.apk` directly to visitors with zero GitHub redirects.
