// The prompt a person pastes into a coding agent: one that can run commands on their computer.
// README.md shows its general form under "Ask your agent"; tests/agent-prompt.test.mjs fails when the two differ.
// No imports here: the gallery shows this text in the browser.

// STUB (needs the owner): the public address of this repository, in place of OWNER/REPO. This is the one place the
// gallery and the tests read it from. After changing it, run `node --test tests/agent-prompt.test.mjs`: it names the
// lines in README.md and .claude/skills/portfolio/SKILL.md that must say the same.
export const REPOSITORY = 'https://github.com/OWNER/REPO'

// false while the address above is still the placeholder; the gallery then shows no address and no link to it
export const isPublic = (repository = REPOSITORY) => !repository.includes('OWNER/REPO')

// The words themselves. `source` is what to clone; `design` is { name, slug }, or nothing for the general form.
export const writePrompt = (source, design) =>
  `Make my portfolio website from my CV${design ? ` with the design "${design.name}" (${design.slug})` : ''}. Clone ${source}, open the clone, then read .claude/skills/portfolio/SKILL.md and follow it step by step. My CV is here: <path to the file, or paste the text>`

// the prompt as the gallery shows it
export const agentPrompt = (design, repository = REPOSITORY) => writePrompt(isPublic(repository) ? repository : 'the Portfolio Builder repository', design)

// where the ways to install the skill are written down, or null while the address is not known
export const installGuide = (repository = REPOSITORY) => (isPublic(repository) ? `${repository}/blob/main/docs/agents/installing.md` : null)
