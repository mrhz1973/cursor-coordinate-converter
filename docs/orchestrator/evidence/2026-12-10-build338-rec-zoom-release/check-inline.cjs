'use strict';
const fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const b=fs.readFileSync('gps-integration-local.html'),m=JSON.parse(fs.readFileSync('MANIFEST.json','utf8'));
assert.equal(crypto.createHash('sha256').update(b).digest('hex'),m.releaseCandidateSha256);
let n=0;for(const s of b.toString('utf8').matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){if(/type\s*=\s*['"](?:application\/(?:json|ld\+json)|importmap)/i.test(s[1]))continue;if(/\bsrc\s*=/i.test(s[1]))throw Error('external script');new vm.Script(s[2],{filename:'inline-'+(++n)+'.js'})}
assert.equal(n,2);console.log('INLINE_SYNTAX_PASS '+n);