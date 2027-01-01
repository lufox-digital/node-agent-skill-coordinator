// Frontmatter validation. Rules mirror the Composer plugin (SkillDiscovery::validateFrontmatter)
// so a skill that's valid in the PHP world is also valid here.

const NAME_RE = /^[a-z0-9-]{1,64}$/;
// Matching control chars in a regex is the entire point: the description
// must not be allowed to break out of <description>...</description> with
// a newline-and-forge-a-skill attack, so we explicitly check the C0 range
// plus DEL. eslint's no-control-regex rule fires on this — keep it disabled.
// eslint-disable-next-line no-control-regex
const C0_OR_DEL = /[\x00-\x1f\x7f]/;
const BIDI_OVERRIDE = /[\u202a-\u202e\u2066-\u2069]/;

/**
 * @param {Record<string, unknown>} fm
 * @returns {string | null} error message, or null if valid
 */
export function validateFrontmatter(fm) {
  if (typeof fm.name !== 'string' || fm.name.trim() === '') {
    return "Missing required field: 'name'";
  }
  if (typeof fm.description !== 'string' || fm.description.trim() === '') {
    return "Missing required field: 'description'";
  }

  const name = fm.name;
  const description = fm.description;

  if (!NAME_RE.test(name)) {
    return `Invalid name format '${name}'. Must be lowercase letters, numbers, and hyphens only (max 64 chars).`;
  }

  if (description.length > 1024) {
    return `Description exceeds maximum length of 1024 characters (${description.length} chars).`;
  }

  // The description gets rendered into AGENTS.md inside <description>...</description>.
  // XML-escaping doesn't strip newlines or other control chars, so a description
  // containing "\n</description>\n<skill>...evil..." would forge a sibling skill
  // entry that the agent reads as legitimate. Bidi-override codepoints likewise
  // produce visually misleading text. Block both ranges.
  if (C0_OR_DEL.test(description) || BIDI_OVERRIDE.test(description)) {
    return 'Description contains control characters or bidi-override codepoints.';
  }

  return null;
}
