const GITHUB_API = 'https://api.github.com';

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return 'Universal APK';
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

export default async () => {
  const token = process.env.GITHUB_TOKEN;
  const owner = process.env.GITHUB_OWNER || 'GoyDevv';
  const repo = process.env.GITHUB_REPO || 'RoModel';
  const workflow = process.env.GITHUB_WORKFLOW_FILE || 'android-apk.yml';

  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'RoModel-Web-BuildProxy',
    'X-GitHub-Api-Version': '2022-11-28',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  if (!token) {
    return new Response(
      JSON.stringify({
        available: false,
        status: 'unconfigured',
        message: 'Build server token not configured yet.',
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
        },
      }
    );
  }

  try {
    const runsRes = await fetch(
      `${GITHUB_API}/repos/${owner}/${repo}/actions/workflows/${encodeURIComponent(workflow)}/runs?status=success&per_page=1`,
      { headers }
    );

    if (!runsRes.ok) {
      return new Response(
        JSON.stringify({ available: false, status: 'upstream_error' }),
        { status: 502, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const runsData = await runsRes.json();
    const latestRun = runsData.workflow_runs?.[0];
    if (!latestRun) {
      return new Response(
        JSON.stringify({ available: false, status: 'no_builds' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const artRes = await fetch(latestRun.artifacts_url, { headers });
    const artData = artRes.ok ? await artRes.json() : { artifacts: [] };
    const artifacts = (artData.artifacts || []).filter((a) => !a.expired);
    const apkArtifact =
      artifacts.find((a) => /apk|release/i.test(a.name)) || artifacts[0];

    return new Response(
      JSON.stringify({
        available: Boolean(apkArtifact),
        buildNumber: latestRun.run_number,
        shortSha: (latestRun.head_sha || '').slice(0, 7),
        updatedAt: latestRun.updated_at || latestRun.created_at,
        sizeBytes: apkArtifact?.size_in_bytes || 0,
        sizeFormatted: formatBytes(apkArtifact?.size_in_bytes),
        artifactName: apkArtifact?.name || 'RoModel-Universal-APK',
        minAndroid: 'Android 8.0+',
        arch: 'Universal (arm64-v8a • armeabi-v7a • x86_64)',
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'public, max-age=60, s-maxage=60',
        },
      }
    );
  } catch {
    return new Response(
      JSON.stringify({ available: false, status: 'error' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
