# Discovery Evaluation Protocol

This repository validates installability and search discoverability against fixed bilingual intent queries defined in `tests/discovery_queries.json`.

## Local Preflight (Deterministic, Offline)

```bash
npm run test:discovery
```

Checks:
1. Canonical Skill frontmatter name matches `lego-style-video`.
2. Required installable bundle paths exist under `skills/lego-style-video/`.
3. Documented install commands (`gh skill install`, `npx skills add`) are present across README and machine-readable metadata.
4. Every fixed query's required intent terms appear across `SKILL.md`, `README.md`, `README.zh-CN.md`, `llms.txt`, `CITATION.cff`, and plugin manifests.

## Live Registry Audit (Post-Release)

```bash
npm run test:discovery:remote -- --out discovery-report.json
```

Runs `gh skill search` and `gh skill preview` against the live GitHub Skill index and fails explicitly on missing matches or API rate limits.
