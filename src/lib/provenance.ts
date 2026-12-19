export interface ProvenanceSource {
  /** "owner/name" on GitHub. */
  repo: string;
  /** Full 40-character commit SHA: links never point at a branch. */
  commit: string;
  /** Path of the exported data file in that repo. */
  path: string;
}

/** The short commit shown to readers, and the link to the data file at the full commit. */
export function provenance({ repo, commit, path }: ProvenanceSource): { short: string; href: string } {
  if (!/^[0-9a-f]{40}$/.test(commit)) throw new Error(`Provenance commit must be a full SHA: ${commit}`);
  return { short: commit.slice(0, 7), href: `https://github.com/${repo}/blob/${commit}/${path}` };
}
