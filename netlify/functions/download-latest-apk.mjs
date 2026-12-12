import { unzipSync } from 'fflate';

const GITHUB_API = 'https://api.github.com';

export default async () => {
  const token = process.env.GITHUB_TOKEN;
  const owner = process.env.GITHUB_OWNER || 'GoyDevv';
  const repo = process.env.GITHUB_REPO || 'RoModel';
  const workflow = process.env.GITHUB_WORKFLOW_FILE || 'android-apk.yml';

  if (!token) {
    return new Response(
      JSON.stringify({ error: 'Download server is not configured.' }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const ghHeaders = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'User-Agent': 'RoModel-Web-DownloadProxy',
    'X-GitHub-Api-Version': '2022-11-28',
  };

  try {
    // 1. Find latest successful workflow run
    const runsRes = await fetch(
      `${GITHUB_API}/repos/${owner}/${repo}/actions/workflows/${encodeURIComponent(workflow)}/runs?status=success&per_page=1`,
      { headers: ghHeaders }
    );
    if (!runsRes.ok) {
      return new Response('Unable to fetch latest build.', { status: 502 });
    }
    const runsJson = await runsRes.json();
    const latestRun = runsJson.workflow_runs?.[0];
    if (!latestRun) {
      return new Response('No successful build available yet.', { status: 404 });
    }

    // 2. Find the APK artifact from that run
    const artRes = await fetch(latestRun.artifacts_url, { headers: ghHeaders });
    if (!artRes.ok) {
      return new Response('Unable to list build artifacts.', { status: 502 });
    }
    const artJson = await artRes.json();
    const artifacts = (artJson.artifacts || []).filter((a) => !a.expired);
    const apkArtifact =
      artifacts.find((a) => /apk|release/i.test(a.name)) || artifacts[0];

    if (!apkArtifact) {
      return new Response('Latest build artifact has expired or is missing.', { status: 404 });
    }

    // 3. Request artifact archive (follow redirect manually so Authorization header is not sent to Azure Blob)
    const zipRedirectRes = await fetch(apkArtifact.archive_download_url, {
      headers: ghHeaders,
      redirect: 'manual',
    });

    let zipRes = zipRedirectRes;
    if (zipRedirectRes.status >= 300 && zipRedirectRes.status < 400) {
      const signedUrl = zipRedirectRes.headers.get('location');
      if (!signedUrl) {
        return new Response('Artifact download link missing.', { status: 502 });
      }
      zipRes = await fetch(signedUrl);
    }

    if (!zipRes.ok) {
      return new Response('Failed to download build archive.', { status: 502 });
    }

    // 4. Extract the .apk file server-side so users get a direct .apk download (no .zip, no GitHub redirect)
    const zipBytes = new Uint8Array(await zipRes.arrayBuffer());
    const entries = unzipSync(zipBytes);
    const apkEntryName = Object.keys(entries).find((name) =>
      name.toLowerCase().endsWith('.apk')
    );

    if (!apkEntryName) {
      return new Response('No APK found inside latest build artifact.', { status: 500 });
    }

    const apkBytes = entries[apkEntryName];
    const filename = `RoModel-build-${latestRun.run_number}.apk`;

    // Stream raw APK bytes directly to the browser
    const stream = new ReadableStream({
      start(controller) {
        const chunkSize = 64 * 1024;
        for (let offset = 0; offset < apkBytes.length; offset += chunkSize) {
          controller.enqueue(
            apkBytes.subarray(offset, Math.min(offset + chunkSize, apkBytes.length))
          );
        }
        controller.close();
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.android.package-archive',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': String(apkBytes.length),
        'Cache-Control': 'no-store, max-age=0',
        'X-RoModel-Build': String(latestRun.run_number),
      },
    });
  } catch {
    return new Response('Internal error while preparing APK download.', { status: 500 });
  }
};
