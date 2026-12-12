export default async () => {
  const token = process.env.GITHUB_TOKEN;
  const owner = process.env.GITHUB_OWNER || 'GoyDevv';
  const repo = process.env.GITHUB_REPO || 'RoModel';
  const workflowFile = process.env.GITHUB_WORKFLOW_FILE || 'android-apk.yml';

  if (!token) {
    return Response.json(
      { error: 'Build service not configured yet.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'RoModel-Web',
  };

  try {
    const runsRes = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/actions/workflows/${workflowFile}/runs?status=success&per_page=1`,
      { headers }
    );

    if (!runsRes.ok) {
      return Response.json({ error: 'Unable to query latest build.' }, { status: 502 });
    }

    const runsData = await runsRes.json();
    const latestRun = runsData.workflow_runs?.[0];
    if (!latestRun) {
      return Response.json({ error: 'No successful builds available yet.' }, { status: 404 });
    }

    const artifactsRes = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/actions/runs/${latestRun.id}/artifacts?per_page=10`,
      { headers }
    );
    const artifactsData = artifactsRes.ok ? await artifactsRes.json() : { artifacts: [] };
    const artifacts = (artifactsData.artifacts || []).filter((a) => !a.expired);
    const apkArtifact =
      artifacts.find((a) => a.name.toLowerCase().includes('apk')) || artifacts[0] || null;

    return Response.json(
      {
        buildNumber: latestRun.run_number,
        shortSha: latestRun.head_sha ? latestRun.head_sha.slice(0, 7) : null,
        updatedAt: latestRun.updated_at,
        sizeBytes: apkArtifact?.size_in_bytes ?? null,
        artifactReady: Boolean(apkArtifact),
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, max-age=60, s-maxage=60',
        },
      }
    );
  } catch {
    return Response.json({ error: 'Build status temporarily unavailable.' }, { status: 500 });
  }
};
