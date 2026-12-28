# Profile Automation Setup

This repository hosts the custom SVG profile README for **[@im-abdulhadi](https://github.com/im-abdulhadi)**.

## Daily Contribution Heatmap

The workflow `.github/workflows/profile-heatmap.yml` runs daily at `05:30 UTC` (and supports manual runs via `workflow_dispatch`):

1. `node scripts/fetch-contributions.mjs` reads public contribution calendar data into `data/contributions.json`.
2. `node scripts/build-heatmap-svg.mjs` renders `assets/contribution-heatmap.svg` with the animated serpentine snake in the obsidian-indigo palette.
3. Changes are automatically committed back to `main` when updated.

## Local Usage

```bash
GH_USERNAME=im-abdulhadi node scripts/fetch-contributions.mjs
node scripts/build-heatmap-svg.mjs
```
