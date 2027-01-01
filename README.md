# Unreal AI Development Toolkit

Two read-only commands for developers returning to an Unreal Engine project. Use the JSON output in a terminal, a build script, or a handoff to an AI assistant. No API key, network connection, or Unreal installation is required to run the checks.

## Quick start

Use Node.js 22 or newer and Git. No npm install is needed.

```sh
git clone https://github.com/adamjohnnorton-ai/unreal-ai-development-toolkit.git
cd unreal-ai-development-toolkit
node --test toolkit.test.mjs
node toolkit.mjs inspect ../Demo/Demo.uproject
```

Replace the last path with your own project. For example, a Blueprint project with a Content folder and Config/DefaultEngine.ini might return

```json
{"engine":"5.5","Modules":[],"Plugins":[],"warnings":[]}
```

**inspect** reads a strict JSON project descriptor. It lists declared modules and plugins, flags repeated names and unusual plugin enablement fields, and checks for common project paths. It expects Source only when modules are declared. Custom layouts may produce warnings. It cannot verify installed plugins, compile code, or confirm that the editor opens.

## Resume a session

After testing a clean commit, run `git rev-parse HEAD` in the game repository. Save a file named `checkpoint.json` in a Git-ignored directory there, such as Saved if ignored. Replace the sample revision with the tested commit ID.

```json
{
  "task": "Validate the player spawn",
  "revision": "123abcd",
  "evidence": "Single-player editor test passed on the demo map. Packaged game untested.",
  "next": "Launch a packaged build and check the first spawn."
}
```

From the toolkit folder, run

```sh
node toolkit.mjs resume ../Demo/Saved/checkpoint.json
```

**resume** runs Git from the checkpoint directory. It compares the recorded ID prefix with HEAD and reports staged, unstaged, or untracked changes. Prefer the full ID to avoid prefix collisions. Ignored files and unsaved editor changes are invisible to Git. The evidence is your own record, never an automated test result.

A useful prompt for an assistant is “Read this handoff. Identify changes that could affect the recorded test. Propose the smallest check for the next step.” Review output for private details before sharing it.

## Automation and contributions

Both commands exit with 0 for no warnings, 1 for review, and 2 for invalid input or execution errors. Reports go to stdout and errors to stderr.

Run `node --test toolkit.test.mjs` before submitting a change. Include a small synthetic example for new checks and keep private game files out of issues and pull requests.

[MIT licence](LICENSE)
