# CoC plugins

Plugins that connect CoC to a service, and how to write your own.

| Plugin | What it does | Needs |
| --- | --- | --- |
| Work IQ | Mail, calendar, Teams, files and people from Microsoft 365. Microsoft's own plugin; CoC only links to it. | A work account. An admin turns Work IQ and its billing on once. |
| Microsoft Dev Box | See, open, start, stop and restart your dev boxes. | `az login` and Node.js on CoC's computer. |

None is installed until you do: **Plugins & Skills > Browse**, then **Set up**.

## Write your own

A CoC plugin is a normal Claude Code plugin with one MCP server and one more file, `coc.json`. Copy [`template`](template) and change it:

| File | What it says |
| --- | --- |
| `.claude-plugin/plugin.json` | Name, version, and the settings form (`userConfig`) |
| `.mcp.json` | Your one MCP server: a program (`command`, `args`, `env`) or an address (`url`, `headers`) |
| `coc.json` | The sign-in, the hosts you talk to, and your tools in groups |

Then check it, and install it from its folder:

```sh
coc plugin check ./my-plugin
coc plugin install ./my-plugin
```

### Settings

Each entry of `userConfig` is a field: `type` is `string`, `number`, `boolean`, `file` or `directory`, and `title` is what the user reads. `description`, `required`, `default` and `sensitive` are optional. CoC keeps a `sensitive` one with its secrets and never shows it again.

Use a setting as `${user_config.<key>}` in `.mcp.json` or in the `signIn` of `coc.json`. A program also has `${CLAUDE_PLUGIN_ROOT}`, its own folder, and `${CLAUDE_PLUGIN_DATA}`, a folder that survives updates.

### `coc.json`

```json
{
  "version": 1,
  "signIn": { "type": "microsoft", "clientId": "<your app>", "tenant": "${user_config.tenant}" },
  "hosts": ["api.example.com"],
  "toolGroups": [
    { "title": "Read tickets", "tools": ["list", "read"], "on": true },
    { "title": "Change tickets", "tools": ["write"] }
  ]
}
```

- **`signIn`**
  - `none`: no account.
  - `microsoft`: the user signs in in the browser, for a server with a `url`. `tenant`, `clientId` and `scopes` are optional: any organization, the `oauthClientId` of the server in `.mcp.json`, and what the server itself asks for.
  - `azure-cli`: an account the user already has in `az`, with the `resources` you need tokens for.
- **`hosts`**: every host you talk to. The user sees them before installing. `*.example.com` covers subdomains.
- **`toolGroups`**: what the user can switch on and off. `on` is how a group starts. A tool in no group is never offered. Without groups each tool has its own switch, and only those marked `readOnlyHint` start on. Let a group that sends, changes or deletes start off unless it is harmless.

### Tokens

CoC keeps the account. You get a short-lived token with each call and never store one:

- A server with a `url` gets `Authorization: Bearer <token>`.
- A program gets `_meta["dev.coc/tokens"]` in the parameters of `tools/call`: an object with a token for each resource. [`dev-box/server.mjs`](dev-box/server.mjs) shows it.

Send a token only to the service it is for. A program runs as the user, like any other program they install, so say in your description what it does.

### Publish

Put the plugin in a GitHub repository. Others install it with `owner/repo` under **Add > Plugin from a repo**. For several plugins, add a `.claude-plugin/marketplace.json` like [the one here](.claude-plugin/marketplace.json).

To offer somebody else's plugin, link to it and put what would be its `coc.json` under `coc` in your entry, as Work IQ does here. If the plugin gets a `coc.json` of its own, that one counts.

An update that adds hosts, tools or another sign-in waits until the user agrees.
