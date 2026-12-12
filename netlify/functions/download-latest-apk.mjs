import { unzipSync } from 'fflate';

export default async () => {
  const token = process.env.GITHUB_TOKEN;
  const owner = process.env.GITHUB_OWNER || 'GoyDevv';
  const repo = process.env.GITHUB_REPO || 'RoModel';
  const workflowFile = process.env.GITHUB_WORKFLOW_FILE || 'android-apk.yml';

  if (!token) {
    return Response.json(
      { error: 'Download service not configured. Add GITHUB_TOKEN in Netlify environment variables.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const ghHeaders = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'RoModel-Web',
  };

  try {
    // 1. Find latest successful workflow run
    const runsRes = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/actions/workflows/${workflowFile}/runs?status=success&per_page=1`,
      { headers: ghHeaders }
    );
    if (!runsRes.ok) {
      return Response.json({ error: 'Failed to locate latest build.' }, { status: 502 });
    }

    const runsData = await runsRes.json();
    const latestRun = runsData.workflow_runs?.[0];
    if (!latestRun) {
      return Response.json({ error: 'No successful builds found.' }, { status: 404 });
    }

    // 2. Find the APK artifact from that run
    const artifactsRes = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/actions/runs/${latestRun.id}/artifacts?per_page=10`,
      { headers: ghHeaders }
    );
    if (!artifactsRes.ok) {
      return Response.json({ error: 'Failed to load build artifacts.' }, { status: 502 });
    }

    const artifactsData = await artifactsRes.json();
    const validArtifacts = (artifactsData.artifacts || []).filter((a) => !a.expired);
    const apkArtifact =
      validArtifacts.find((a) => a.name.toLowerCase().includes('apk')) || validArtifacts[0];

    if (!apkArtifact) {
      return Response.json({ error: 'Latest build artifact has expired or is missing.' }, { status: 404 });
    }

    // 3. Download artifact ZIP server-side (follows signed Azure blob redirect server-side only)
    const zipRes = await fetch(apkArtifact.archive_download_url, {
      headers: ghHeaders,
      redirect: 'follow',
    });
    if (!zipRes.ok) {
      return Response.json({ error: 'Could not retrieve build archive.' }, { status: 502 });
    }

    const zipBytes = new Uint8Array(await zipRes.arrayBuffer());
    const extracted = unzipSync(zipBytes);

    const apkEntry = Object.entries(extracted).find(([name]) =>
      name.toLowerCase().endsWith('.apk')
    );

    if (!apkEntry) {
      return Response.json({ error: 'No .apk file found inside latest build artifact.' }, { status: 404 });
    }

    const [, apkBytes] = apkEntry;
    const filename = `RoModel-build-${latestRun.run_number}.apk`;

    // 4. Stream raw APK bytes directly to browser (zero GitHub redirect)
    const CHUNK_SIZE = 64 * 1024;
    const stream = new ReadableStream({
      start(controller) {
        for (let offset = 0; offset < apkBytes.byteLength; offset += CHUNK_SIZE) {
          controller.enqueue(apkBytes.subarray(offset, offset + CHUNK_SIZE));
        }
        controller.close();
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.android.package-archive',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': String(apkBytes.byteLength),
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (err) {
    return Response.json(
      { error: `Build delivery error: ${err?.message || 'unknown'}` },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
};
