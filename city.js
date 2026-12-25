// Pure layout rules, kept apart from the drawing so they can be tested.
export const COLOURS = { JavaScript: "#f1e05a", TypeScript: "#3178c6", Python: "#4b8bbe", Java: "#b07219", "C#": "#38a832",
  "C++": "#f34b7d", C: "#8a8a8a", HTML: "#e34c26", CSS: "#8e5cc4", PHP: "#777bb4", Go: "#00add8", Rust: "#dea584",
  Ruby: "#cc342d", Swift: "#f05138", Kotlin: "#a97bff", Dart: "#00b4ab", Shell: "#89e051", "Jupyter Notebook": "#da5b0b" };
export const OTHER = "#9aa7b8";
export const NAME = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;

export const heightFor = (repo) => 2 + Math.log2(1 + (repo.size || 0) / 50) * 0.7 + Math.log2(1 + (repo.stargazers_count || 0)) * 0.7;

export const isRecent = (repo, now = Date.now()) => now - Date.parse(repo.pushed_at) < 90 * 864e5;

/** Square spiral from the middle outwards, so the biggest buildings form the downtown. */
export function spiral(count) {
  const out = [];
  let x = 0, z = 0, dx = 1, dz = 0, leg = 1, done = 0, turns = 0;
  while (out.length < count) {
    out.push([x, z]);
    x += dx; z += dz;
    if (++done === leg) { done = 0; [dx, dz] = [-dz, dx]; if (++turns % 2 === 0) leg++; }
  }
  return out;
}

export function plan(repos, now = Date.now()) {
  const own = repos.filter((r) => !r.fork).sort((a, b) => heightFor(b) - heightFor(a)).slice(0, 100);
  const spots = spiral(own.length);
  return own.map((repo, i) => ({ repo, x: spots[i][0], z: spots[i][1], height: heightFor(repo), lit: isRecent(repo, now), colour: COLOURS[repo.language] || OTHER }));
}

export function stats(buildings) {
  return {
    repos: buildings.length,
    stars: buildings.reduce((n, b) => n + b.repo.stargazers_count, 0),
    active: buildings.filter((b) => b.lit).length,
    tallest: buildings[0]?.repo.name ?? "none",
  };
}
