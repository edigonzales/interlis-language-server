'use strict';
const { spawn, execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');

const [home, version, revision] = process.argv.slice(2);
for (const file of ['LICENSE', 'licenses/LICENSE', 'licenses/NOTICE', 'licenses/UNICODE-LICENSE.txt',
  'licenses/Apache-2.0.txt', 'licenses/EPL-2.0.txt', 'licenses/THIRD-PARTY.txt', 'types/diagram-document.ts',
  'schemas/diagram-document-1.0.schema.json', 'schemas/diagram-options-1.0.schema.json',
  'bin/interlis-lsp', 'bin/interlis-lsp.bat']) {
  assert.ok(fs.statSync(path.join(home, file)).isFile(), file);
}
assert.match(fs.readFileSync(path.join(home, 'types/editor-protocol.ts'), 'utf8'), /'\.\/diagram-document'/);
for (const name of fs.readdirSync(path.join(home, 'lib'))) {
  assert.doesNotMatch(name, /^junit-|^antlr4-[0-9]|-tests\.jar$/);
}
assert.ok(!fs.existsSync(path.join(home, 'runtime')));

const windows = process.platform === 'win32';
const launcher = path.join(home, 'bin', windows ? 'interlis-lsp.bat' : 'interlis-lsp');
const command = windows ? process.env.ComSpec || 'cmd.exe' : launcher;
const args = flag => windows ? ['/d', '/s', '/c', '""' + launcher + '"' + (flag ? ' ' + flag : '') + '"']
  : flag ? [flag] : [];
const options = { windowsVerbatimArguments: windows, timeout: 30000, killSignal: 'SIGKILL' };
const identity = { name: 'interlis-language-server', version: version + '+' + revision };
assert.equal(execFileSync(command, args('--version'), options).toString().trim(), identity.name + ' ' + identity.version);

async function* frames(stdout) {
  let buffer = Buffer.alloc(0);
  for await (const chunk of stdout) {
    buffer = Buffer.concat([buffer, chunk]);
    while (buffer.length) {
      const end = buffer.indexOf('\r\n\r\n');
      if (end < 0) break;
      const header = buffer.subarray(0, end).toString('ascii');
      assert.match(header, /^Content-Length: [0-9]+$/i);
      const length = Number(header.split(':')[1]);
      if (buffer.length < end + 4 + length) break;
      yield JSON.parse(buffer.subarray(end + 4, end + 4 + length).toString('utf8'));
      buffer = buffer.subarray(end + 4 + length);
    }
  }
  assert.equal(buffer.length, 0);
}

async function check() {
  const child = spawn(command, args(), { ...options, stdio: ['pipe', 'pipe', 'inherit'] });
  const exited = require('node:events').once(child, 'close');
  const messages = frames(child.stdout);
  const send = (method, params, id) => {
    const body = JSON.stringify({ jsonrpc: '2.0', method, params, id });
    child.stdin.write('Content-Length: ' + Buffer.byteLength(body) + '\r\n\r\n' + body);
  };
  async function until(matches) {
    for (;;) {
      const { value, done } = await messages.next();
      assert.ok(!done, 'Server exited early');
      if (matches(value)) return value;
    }
  }
  async function request(id, method, params) {
    send(method, params, id);
    const response = await until(message => message.id === id);
    assert.equal(response.error, undefined);
    return response.result;
  }
  try {
    const init = await request(1, 'initialize', { capabilities: {} });
    assert.ok(init.capabilities.textDocumentSync);
    assert.deepEqual(init.serverInfo, identity);
    send('initialized', {});
    const model = path.resolve('testdata/models/base24.ili');
    const uri = pathToFileURL(model).href;
    const textDocument = { uri, version: 1 };
    send('textDocument/didOpen', { textDocument: { ...textDocument, languageId: 'interlis', text: fs.readFileSync(model, 'utf8') } });
    assert.equal((await request(2, 'interlis/compile', { mode: 'current', textDocument })).outcome, 'succeeded');
    const diagram = await request(3, 'interlis/diagram', {
      protocolVersion: 1, requestId: 'installed', textDocument, options: { schemaVersion: '1.0' }
    });
    assert.ok(diagram.document.nodes.some(node => node.label === 'BaseBuilding'));
    send('textDocument/didChange', { textDocument: { uri, version: 2 }, contentChanges: [{ text: 'INTERLIS 2.4; MODEL Broken =' }] });
    const diagnostics = await until(m => m.method === 'textDocument/publishDiagnostics' && m.params.uri === uri && m.params.version === 2);
    assert.ok(diagnostics.params.diagnostics.some(d => d.severity === 1));
    assert.equal(await request(4, 'shutdown', null), null);
    send('exit');
    child.stdin.end();
    for await (const message of messages) assert.ok(message.method);
    assert.deepEqual(await exited, [0, null]);
  } finally {
    if (child.exitCode === null) child.kill('SIGKILL');
  }
}
check().catch(error => { console.error(error); process.exitCode = 1; });
