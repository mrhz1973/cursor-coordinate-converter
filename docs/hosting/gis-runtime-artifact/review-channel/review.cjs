'use strict';
// Trusted desktop tool, not code supplied by a runtime candidate.
// Run from the canonical repository after an independent PASS_SCOPED on this exact SHA-256.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const cp = require('node:child_process');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');

const win = process.platform === 'win32';
assert.ok(win || process.platform === 'darwin');
const station = win ? 'windows' : 'mac';
const sshDir = path.join(os.homedir(), '.ssh');
const key = path.join(sshDir, 'tmar-gis-review-' + station + '_ed25519');
const sshBin = win ? 'C:/Windows/System32/OpenSSH/' : '/usr/bin/';
const gitBin = win ? 'C:/Program Files/Git/cmd/git.exe' : '/usr/bin/git';
const repository = 'mrhz1973/cursor-coordinate-converter';
const prod = 'docs/hosting/gis-runtime-artifact/production/';
const base = 'docs/orchestrator/evidence/';
const role = 'GPT_SUBSTITUTE_PASS_SCOPED';
const scope = 'tmar-gis-review-v1';
const sha = data => crypto.createHash('sha256').update(data).digest('hex');
const canonical = doc => Buffer.from(JSON.stringify(doc, (_, v) =>
  v && typeof v === 'object' && !Array.isArray(v) ?
    Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v) + '\n');

function exec(program, args, input) {
  const p = cp.spawnSync(program, args, { input, timeout: 45000, maxBuffer: 34000000, windowsHide: true,
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never',
      GIT_NO_REPLACE_OBJECTS: '1', SSH_ASKPASS_REQUIRE: 'never' } });
  if (p.status !== 0) throw new Error('Command failed. Reconcile remote state before retrying.');
  return p.stdout;
}
const git = (...args) => exec(gitBin, ['-c', 'http.sslVerify=true', '-c', 'http.followRedirects=false', ...args]);
const line = (...args) => git(...args).toString().trim();
function blob(id, file) {
  assert.match(id, /^[0-9a-f]{40}$/);
  return git('cat-file', 'blob', id + ':' + file);
}
function json(id, file) {
  const raw = blob(id, file), doc = JSON.parse(raw);
  assert.equal(sha(canonical(doc)), sha(raw));
  return doc;
}
function regular(name) {
  const s = fs.lstatSync(name);
  assert.ok(s.isFile() && s.nlink === 1);
  if (!win) assert.ok(s.uid === process.getuid() && !(s.mode & 0o077));
}

function authorize(mode, head, branch, reviewed, report) {
  assert.ok(['register', 'check', 'prepare-check'].includes(mode));
  assert.match(head, /^[a-f0-9]{40}$/);
  assert.match(branch, /^codex\/web-[0-9]+-[a-z0-9-]{1,80}$/);
  assert.match(reviewed, /^[a-f0-9]{64}$/);
  assert.match(report, /^docs\/orchestrator\/evidence\/[0-9]{4}-[0-9]{2}-[0-9]{2}-gis-[a-z0-9-]{1,95}-[0-9]+\/REPORT\.md$/);
  assert.ok(['https://github.com/', 'git@github.com:'].some(prefix =>
    line('remote','get-url','origin').replace(/\.git$/,'') === prefix + repository));
  const req = json(head, prod + 'RELEASE-REQUEST.json');
  const { baseline, target, evidence } = req;
  assert.equal(req.schema, 'TMAR_GIS_WEB_INTENT_V1');
  assert.equal(req.review, role);
  assert.equal(req.source, target.source_commit);
  assert.equal(target.sha256, reviewed);
  assert.equal(target.build, baseline.build + 1);
  assert.ok(branch.startsWith('codex/web-' + target.build + '-'));
  assert.ok(report.endsWith('-' + target.build + '/REPORT.md'));
  assert.match(evidence, /^[a-f0-9]{40}$/);
  assert.equal(line('rev-list','--parents','-1',head), head + ' ' + evidence);
  assert.equal(line('diff-tree','--no-commit-id','--name-only','-r',head), prod + 'RELEASE-REQUEST.json');
  for (const id of [baseline, target]) {
    const raw = blob(id.source_commit, 'coordinate_converter Claude.html');
    assert.equal(raw.length, id.size_bytes);
    assert.equal(sha(raw), id.sha256);
    assert.equal(line('rev-parse',id.source_commit + ':coordinate_converter Claude.html'), id.git_blob_oid);
  }
  assert.equal(sha(blob(head, 'coordinate_converter Claude.html')), reviewed);
  for (const id of [baseline.source_commit,req.source]) git('merge-base','--is-ancestor',id,evidence);
  const previous = json(head, prod + 'history/' + baseline.build + '/VERIFIED.json');
  assert.equal(previous.runtime, baseline.sha256);
  assert.equal(previous.build, baseline.build);
  const auto = base + 'gis-web-automatic/' + target.build + '.json';
  const desktop = json(head, auto);
  assert.deepEqual(desktop,{ schema:'TMAR_GIS_DESKTOP_CHECK_V1', live_sha256:previous.observation_sha256,
    observed_main:previous.head, base:baseline.sha256, target:reviewed, source:req.source,
    desktop:'PASS', review:role, live_assets:5, routing:'PASS', transfer:'PASS', rollback:'PASS', synthetic_only:true });
  const files = {};
  for (const p of [report, auto]) {
    const raw = blob(evidence,p);
    assert.ok(raw.length > 0 && raw.length <= 131072 && raw.includes(reviewed) && raw.includes(baseline.sha256));
    assert.ok(raw.includes(role) && raw.includes(req.source));
    files[p] = sha(raw);
    assert.equal(sha(blob(head,p)),files[p]);
  }
  const actual = line('ls-remote','--heads','origin','refs/heads/main','refs/heads/' + branch).split(/\r?\n/);
  assert.deepEqual(actual.sort(),[evidence + '\trefs/heads/main',head + '\trefs/heads/' + branch].sort());
  const review = { schema:'TMAR_GIS_INDEPENDENT_REVIEW_V1',head,baseline,target,qa:'PASS_SCOPED',review:role,
    rollback:'PASS',evidence,files,nonce:req.nonce,expires:req.valid_until };
  const now = Math.floor(Date.now()/1000);
  assert.ok(req.requested_at <= now && now + 1900 < req.valid_until && req.valid_until <= req.requested_at + 86400);
  const proof = {schema:'TMAR_GIS_REVIEW_PROOF_V1', station, repository, ref:'refs/heads/main',
    operation: mode === 'register' ? 'register' : 'check', issued_at:now, intent:req, desktop, review};
  regular(key);
  const sig = exec(sshBin + 'ssh-keygen', ['-Y','sign','-n',scope,'-f',key], canonical(proof))
    .toString('ascii').replace(/\r\n/g,'\n');
  assert.ok(sig.startsWith('-----BEGIN SSH SIGNATURE-----\n') && sig.endsWith('-----END SSH SIGNATURE-----\n'));
  const packet = canonical({proof,signature:Buffer.from(sig).toString('base64')});
  assert.ok(packet.length < 32768);
  if (mode === 'prepare-check') {
    process.stdout.write(packet);
    return;
  }
  const profile = path.join(sshDir, 'tmar-gis-deploy.conf');
  assert.ok(fs.lstatSync(profile).isFile());
  const args = ['-T','-F',profile];
  for (const opt of ['BatchMode=yes','StrictHostKeyChecking=yes','UpdateHostKeys=no','ControlMaster=no',
    'ControlPath=none','ForwardAgent=no','ClearAllForwardings=yes','ConnectionAttempts=1','ConnectTimeout=10'])
    args.push('-o',opt);
  const transport = 'import socket,sys;s=socket.socket(socket.AF_UNIX);s.settimeout(22);' +
    's.connect("/run/tmar-gis-review.sock");s.sendall(sys.stdin.buffer.read(32769));s.shutdown(socket.SHUT_WR);' +
    'sys.stdout.buffer.write(s.makefile("rb").read(160))';
  const result = exec(sshBin + 'ssh', [...args,'tmar-gis-deploy',"/usr/bin/python3 -ISB -c '" + transport + "'"], packet);
  const expected = (mode === 'register' ? 'GIS_REVIEW_REGISTERED ' : 'GIS_REVIEW_CHECKED ') + sha(canonical(review));
  if (result.toString().trim() !== expected) throw new Error('Check protected record before any other submission.');
  console.log(expected);
}
try {
  assert.equal(process.argv.length,7);
  authorize(...process.argv.slice(2));
} catch (e) {
  console.error('REVIEW_STOP',e.code || 'VERIFY',String(e.stack).split('\n').find(s=>s.includes('at authorize')) || '');
  process.exitCode = 1;
}
