// The prompt a person pastes into a coding agent: one that can run commands on their computer.
// README.md shows its general form under "Ask your agent"; tests/agent-prompt.test.mjs fails when the two differ.
// No imports here: the gallery shows this text in the browser.

// The public address of this repository. The gallery and the tests read it from here; when it changes, the tests name
// the files that must say the same.
export const REPOSITORY = 'https://github.com/mahfuzur/portfolio-builder'

// where the ways to install the skill are written down
export const INSTALL_GUIDE = `${REPOSITORY}/blob/main/docs/agents/installing.md`

// `design` is { name, slug }; without it, the prompt is the general one, and the person chooses a design later
export const agentPrompt = (design) =>
  `Make my portfolio website from my CV${design ? ` with the design "${design.name}" (${design.slug})` : ''}. Clone ${REPOSITORY}, open the clone, then read .claude/skills/portfolio/SKILL.md and follow it step by step. My CV is here: <path to the file, or paste the text>`
