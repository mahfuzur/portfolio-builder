# Installing the portfolio skill

The skill is a set of written steps that a coding agent follows to turn your CV into a website. It lives in one file, `.claude/skills/portfolio/SKILL.md`. Every way of installing below uses that file.

## Recommended: clone the repository

A clone is all you need. The skill runs this repository's own commands, so it has to work inside a clone in any case.

```bash
git clone https://github.com/mahfuzur/portfolio-builder.git portfolio-builder
cd portfolio-builder
```

Then start your agent in that folder.

- **Claude Code** finds the skill by itself. Type `/portfolio`.
- **Any other coding agent**: say "Follow the steps in `.claude/skills/portfolio/SKILL.md`" and give it your CV.

## Claude Code plugin

Use this if you want the skill in every folder. Type this in Claude Code:

```text
/plugin install portfolio-builder --marketplace mahfuzur/portfolio-builder
```

Or run this in your shell:

```bash
claude plugin install portfolio-builder --marketplace mahfuzur/portfolio-builder
```

The first needs Claude Code 2.1.275 or newer, the second 2.1.292 or newer. On an older version, run two commands in your shell:

```bash
claude plugin marketplace add mahfuzur/portfolio-builder
claude plugin install portfolio-builder@portfolio-builder
```

If you installed from the shell, start a new session, or type `/reload-plugins` in one that is already open. Then type `/portfolio-builder:portfolio`.

If the repository is private, git on your computer must already be able to clone it. Claude Code does not ask for a password. `gh auth login` is one way to set this up.

Claude Code downloads the repository to read the list, and gives up after 120 seconds. On a slow connection, add the marketplace with only the two folders it needs, then install as above:

```bash
claude plugin marketplace add mahfuzur/portfolio-builder --sparse .claude-plugin .claude
claude plugin install portfolio-builder@portfolio-builder
```

### Why you may see the skill twice

If you installed the plugin and you also open Claude Code inside a clone, both of these appear:

- `/portfolio` comes from the clone.
- `/portfolio-builder:portfolio` comes from the plugin.

They are the same steps. Inside a clone, use `/portfolio`, because it always matches the code you have.

### Update or remove the plugin

```bash
claude plugin marketplace update portfolio-builder
claude plugin update portfolio-builder@portfolio-builder
```

To remove it, uninstall the plugin and then remove the marketplace, which holds the downloaded copy of the repository:

```bash
claude plugin uninstall portfolio-builder@portfolio-builder
claude plugin marketplace remove portfolio-builder
```

## Other agents, with the `skills` installer

[`skills`](https://github.com/vercel-labs/skills) is a separate tool that copies a skill to the place each agent looks. It needs Node 22.20 or newer, which is newer than this project needs. Run the line for your agent in the folder where you want to work:

```bash
npx skills add mahfuzur/portfolio-builder --skill portfolio -a codex
npx skills add mahfuzur/portfolio-builder --skill portfolio -a cursor
npx skills add mahfuzur/portfolio-builder --skill portfolio -a gemini-cli
npx skills add mahfuzur/portfolio-builder --skill portfolio -a claude-code
```

Add `-g` to install it for every folder. The first three put the skill in `.agents/skills/`. The last one puts it in `.claude/skills/`.

The tool collects anonymous usage data. Put `DISABLE_TELEMETRY=1` in front of the command to turn that off.

## When the skill starts outside a clone

An installed skill is only the written steps. The designs and the commands are in this repository. So when you start the skill in a folder that is not a clone, the agent:

1. asks where to put the repository (`./portfolio-builder` if you have no preference);
2. clones it there;
3. carries on inside that folder.

Your résumé file and your finished site stay in that folder on your computer. Removing the plugin or the skill does not delete them.

## Where each agent looks

Read from each tool's own documentation on 2026-12-27.

| Agent | Skill folders in a project | Source |
|---|---|---|
| Claude Code | `.claude/skills/` | [Skills](https://code.claude.com/docs/en/skills), [Install plugins](https://code.claude.com/docs/en/plugins/install) |
| Codex | `.agents/skills/` | [Build skills](https://learn.chatgpt.com/docs/build-skills) |
| Cursor | `.agents/skills/`, `.cursor/skills/`, and `.claude/skills/` for compatibility | [Agent skills](https://docs.grok.com/build/agents-window/skills). Cursor's own address for this page now leads here, and the page calls the product Grok Build. The folders are the ones it gives for the Agents Window; its Terminal UI uses others. |
| Gemini CLI | `.agents/skills/`, `.gemini/skills/` | [Agent Skills](https://github.com/google-gemini/gemini-cli/blob/main/docs/cli/skills.md) |
| `skills` installer | finds `.claude/skills/` in this repository | [Creating skills](https://github.com/vercel-labs/skills/blob/main/docs/creating-skills.md), [Supported agents](https://github.com/vercel-labs/skills/blob/main/docs/agents.md) |

## For maintainers

- `.claude-plugin/marketplace.json` lists one plugin, and its source is the skill's own folder. Do not change the source to `./`. Claude Code downloads the repository when the marketplace is added, and again when it is updated and there are new commits. With `./` it would also copy all of it, with all 200 designs, into its plugin folder and install the npm packages there.
- `.claude-plugin/plugin.json` describes the repository itself as a plugin. It is for trying the skill without installing it: `claude --plugin-dir .`
- Neither file has a `version`. Claude Code then uses the commit, so people get each change when they update. With a `version`, they stay on the old copy until someone changes that number.
- After changing these files or the skill, run all three checks. The first does not notice a broken heading block in `SKILL.md`. The second notices most of them. The third is the `skills` installer, which is stricter: it refuses a description that has a colon followed by a space and no quotes around it.

```bash
claude plugin validate .
claude plugin validate .claude/skills
npx skills@latest add . --list
```
