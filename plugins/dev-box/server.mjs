/**
 * Microsoft Dev Box as an MCP server on stdin and stdout, over the Dev Center
 * REST API. It has no account of its own: CoC sends a short-lived token for
 * each Azure resource with every call.
 */

import { realpathSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const DEV_CENTER = 'https://devcenter.azure.com';
const MANAGEMENT = 'https://management.azure.com';
const API_VERSION = '2025-02-01';
const TIME_LIMIT_MS = 60_000;

const box = {
    type: 'object',
    properties: {
        name: { type: 'string', description: 'The dev box, as list_dev_boxes names it' },
        project: { type: 'string', description: 'Its project; only needed when two dev boxes share the name' },
    },
    required: ['name'],
    additionalProperties: false,
};
const none = { type: 'object', properties: {}, additionalProperties: false };

/** Every tool: what the agent reads, and what it does with `api`. */
const TOOLS = {
    list_dev_boxes: {
        description: "List the user's dev boxes with their project, size and state.",
        inputSchema: none, readOnly: true,
        run: async api => (await api.boxes()).map(({ endpoint: _, ...shown }) => shown),
    },
    get_dev_box_links: {
        description: 'Get the links that open a dev box in the browser or in the remote desktop app.',
        inputSchema: box, readOnly: true,
        run: async (api, args) => {
            const { webUrl, rdpConnectionUrl, cloudPcConnectionUrl } = await api.onBox(args, 'GET', '/remoteConnection');
            return { browser: webUrl, remoteDesktop: rdpConnectionUrl, windowsApp: cloudPcConnectionUrl };
        },
    },
    start_dev_box: action('start', 'Start a dev box. It takes a few minutes; list_dev_boxes shows its state.'),
    stop_dev_box: action('stop', 'Shut a dev box down. Unsaved work in it is lost.'),
    restart_dev_box: action('restart', 'Restart a dev box. Unsaved work in it is lost.'),
};

function action(verb, description) {
    return {
        description, inputSchema: box, readOnly: false,
        run: async (api, args) => ({ status: (await api.onBox(args, 'POST', `:${verb}`)).status }),
    };
}

/** `address` as an origin of a dev center; a token never goes anywhere else. */
function devCenter(address) {
    const url = URL.canParse(address) ? new URL(address) : undefined;
    if (url?.protocol !== 'https:' || !url.hostname.endsWith('.devcenter.azure.com') || url.port) {
        throw new Error(`"${address}" is not the address of a dev center, such as https://<id>-contoso.westeurope.devcenter.azure.com`);
    }
    return url.origin;
}

/** The Azure requests of one call, with that call's `tokens`. */
function azure({ tokens, configured, fetch }) {
    async function request(resource, url, method = 'GET', body = undefined) {
        const token = tokens?.[resource];
        if (!token) throw new Error(`CoC sent no token for ${resource}. This plugin only works in CoC.`);
        const response = await fetch(url, {
            method,
            headers: { authorization: `Bearer ${token}`, ...(body ? { 'content-type': 'application/json' } : {}) },
            body: body && JSON.stringify(body),
            redirect: 'error',
            signal: AbortSignal.timeout(TIME_LIMIT_MS),
        });
        const text = await response.text();
        let answer;
        try { answer = text ? JSON.parse(text) : {}; } catch { answer = undefined; }
        if (!response.ok) {
            const { code, message } = answer?.error ?? {};
            throw new Error(`${new URL(url).hostname} answered ${response.status}${code ? ` ${code}` : ''}${message ? `: ${message}` : ''}`);
        }
        if (answer === undefined) throw new Error(`${new URL(url).hostname} did not answer JSON`);
        return answer;
    }

    /** The dev centers of the projects the user may read. */
    async function endpoints() {
        if (configured) return [devCenter(configured)];
        const query = "resources | where type =~ 'microsoft.devcenter/projects' | where isnotempty(properties.devCenterUri) | distinct uri = tostring(properties.devCenterUri)";
        const { data = [] } = await request(MANAGEMENT, `${MANAGEMENT}/providers/Microsoft.ResourceGraph/resources?api-version=2022-10-01`, 'POST', { query });
        if (data.length === 0) {
            throw new Error('Azure shows this account no dev center project. Check the account, or fill in "Dev center address" in Plugins & Skills; the developer portal or your admin has it.');
        }
        return data.map(row => devCenter(row.uri));
    }

    async function boxesAt(endpoint) {
        const found = [];
        let next = `${endpoint}/users/me/devboxes?api-version=${API_VERSION}`;
        while (next) {
            if (devCenter(next) !== endpoint) throw new Error('The dev center answered a next page somewhere else');
            const page = await request(DEV_CENTER, next);
            found.push(...page.value);
            next = page.nextLink;
        }
        return found.map(b => ({
            name: b.name, project: b.projectName, pool: b.poolName, power: b.powerState, state: b.provisioningState, action: b.actionState,
            location: b.location, os: b.osType, cpus: b.hardwareProfile?.vCPUs, memoryGB: b.hardwareProfile?.memoryGB,
            lastConnected: b.lastConnectedTime, error: b.error?.message, endpoint,
        }));
    }

    const boxes = async () => (await Promise.all((await endpoints()).map(boxesAt))).flat();
    return {
        boxes,
        async onBox({ name, project }, method, path) {
            const same = (a, b) => a.toLowerCase() === b.toLowerCase();
            const all = await boxes();
            const found = all.filter(b => same(b.name, name) && (!project || same(b.project, project)));
            if (found.length === 0) throw new Error(`There is no dev box ${name}${project ? ` in ${project}` : ''}. There are: ${all.map(b => b.name).join(', ') || 'none'}`);
            if (found.length > 1) throw new Error(`${name} is in several projects, say which: ${found.map(b => b.project).join(', ')}`);
            const [b] = found;
            const url = `${b.endpoint}/projects/${encodeURIComponent(b.project)}/users/me/devboxes/${encodeURIComponent(b.name)}${path}?api-version=${API_VERSION}`;
            return request(DEV_CENTER, url, method);
        },
    };
}

function checked(tool, args) {
    for (const [key, value] of Object.entries(args)) {
        if (!Object.hasOwn(tool.inputSchema.properties, key)) throw new Error(`Unknown argument ${key}`);
        if (typeof value !== 'string') throw new Error(`${key} has to be a text`);
    }
    for (const key of tool.inputSchema.required ?? []) {
        if (!args[key]) throw new Error(`${key} is missing`);
    }
    return args;
}

/** Answers one MCP message; `undefined` for one that wants no answer. */
export function createServer({ configured = '', fetch = globalThis.fetch } = {}) {
    async function call({ name, arguments: args = {}, _meta }) {
        const tool = Object.hasOwn(TOOLS, name) ? TOOLS[name] : undefined;
        try {
            if (!tool) throw new Error(`There is no tool ${name}`);
            const api = azure({ tokens: _meta?.['dev.coc/tokens'], configured: configured.trim(), fetch });
            const result = await tool.run(api, checked(tool, args));
            return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
        } catch (error) {
            return { content: [{ type: 'text', text: error.message }], isError: true };
        }
    }
    const methods = {
        initialize: params => ({
            protocolVersion: params.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: 'dev-box', version: '1.0.0' },
        }),
        ping: () => ({}),
        'tools/list': () => ({
            tools: Object.entries(TOOLS).map(([name, { description, inputSchema, readOnly }]) => ({
                name, description, inputSchema, annotations: { readOnlyHint: readOnly, destructiveHint: !readOnly && name !== 'start_dev_box' },
            })),
        }),
        'tools/call': call,
    };
    return async ({ id, method, params = {} }) => {
        if (id === undefined) return undefined;
        const answer = Object.hasOwn(methods, method) ? methods[method] : undefined;
        if (!answer) return { jsonrpc: '2.0', id, error: { code: -32601, message: `Unknown method ${method}` } };
        return { jsonrpc: '2.0', id, result: await answer(params) };
    };
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const answer = createServer({ configured: process.env.DEV_CENTER });
    createInterface({ input: process.stdin }).on('line', async line => {
        if (!line.trim()) return;
        const reply = await answer(JSON.parse(line));
        if (reply) process.stdout.write(`${JSON.stringify(reply)}\n`);
    });
}
