/** An MCP server on stdin and stdout, one JSON message a line, with one tool. */

import { createInterface } from 'node:readline';

const tools = [{
    name: 'hello',
    description: 'Greet somebody.',
    inputSchema: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] },
    annotations: { readOnlyHint: true },
}];

const methods = {
    initialize: params => ({ protocolVersion: params.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: 'my-plugin', version: '0.1.0' } }),
    'tools/list': () => ({ tools }),
    // With a sign-in, the call's tokens are in params._meta['dev.coc/tokens'], by resource.
    'tools/call': params => ({ content: [{ type: 'text', text: `${process.env.GREETING}, ${params.arguments.name}!` }] }),
};

createInterface({ input: process.stdin }).on('line', line => {
    const { id, method, params = {} } = JSON.parse(line);
    if (id === undefined) return;
    const answer = methods[method];
    const reply = answer ? { result: answer(params) } : { error: { code: -32601, message: `Unknown method ${method}` } };
    process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id, ...reply })}\n`);
});
