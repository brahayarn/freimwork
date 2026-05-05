import { fetchWithRetry } from '#utils/fetch.utils';

function ghHeaders(token) {
  const h = { 'User-Agent': 'smart-home-lab6', Accept: 'application/vnd.github+json' };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

async function ghJson(url, token) {
  const res = await fetchWithRetry(url, { retries: 3, timeout: 10000, headers: ghHeaders(token) });
  return res.json();
}

// v1: REST-only. For each contributor, list their repos via REST; tally shared owners.
export async function sharedReposV1(repoPath, token, { contributorsLimit = 30, reposPerUser = 20 } = {}) {
  const [owner, repo] = repoPath.split('/');
  if (!owner || !repo) throw new Error('Invalid repo path, expected "owner/repo"');

  const contributors = await ghJson(
    `https://api.github.com/repos/${owner}/${repo}/contributors?per_page=${contributorsLimit}`,
    token,
  );

  const counts = new Map();
  for (const user of contributors) {
    const repos = await ghJson(
      `https://api.github.com/users/${user.login}/repos?per_page=${reposPerUser}&sort=pushed`,
      token,
    );
    for (const r of repos) {
      if (r.full_name.toLowerCase() === repoPath.toLowerCase()) continue;
      if (r.fork) continue;
      counts.set(r.full_name, (counts.get(r.full_name) || 0) + 1);
    }
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([fullName, sharedContributors]) => ({ repo: fullName, sharedContributors }));
}

// v2: REST for contributors, GraphQL batched query for each user's repos (fewer requests).
export async function sharedReposV2(repoPath, token, { contributorsLimit = 30 } = {}) {
  if (!token) return sharedReposV1(repoPath, token, { contributorsLimit });

  const [owner, repo] = repoPath.split('/');
  if (!owner || !repo) throw new Error('Invalid repo path, expected "owner/repo"');

  const contributors = await ghJson(
    `https://api.github.com/repos/${owner}/${repo}/contributors?per_page=${contributorsLimit}`,
    token,
  );
  const logins = contributors.map((c) => c.login);
  const counts = new Map();
  const batchSize = 10;

  for (let i = 0; i < logins.length; i += batchSize) {
    const batch = logins.slice(i, i + batchSize);
    const query = `query {
${batch
  .map(
    (login, idx) => `  u${idx}: user(login: ${JSON.stringify(login)}) {
    repositories(first: 20, isFork: false, orderBy: {field: PUSHED_AT, direction: DESC}) {
      nodes { nameWithOwner }
    }
  }`,
  )
  .join('\n')}
}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    const r = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      signal: controller.signal,
      headers: { ...ghHeaders(token), 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
    });
    clearTimeout(timer);
    if (!r.ok) throw new Error(`GraphQL HTTP ${r.status}`);
    const body = await r.json();

    for (const key of Object.keys(body.data || {})) {
      const user = body.data[key];
      if (!user) continue;
      for (const node of user.repositories.nodes) {
        if (node.nameWithOwner.toLowerCase() === repoPath.toLowerCase()) continue;
        counts.set(node.nameWithOwner, (counts.get(node.nameWithOwner) || 0) + 1);
      }
    }
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([fullName, sharedContributors]) => ({ repo: fullName, sharedContributors }));
}
