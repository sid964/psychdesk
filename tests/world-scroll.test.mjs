import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {guideSegment} from '../world/guide-path.mjs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('scroll path has stable endpoints, smooth segments and clamps invalid input',()=>{
 assert.deepEqual(guideSegment(0,4),{from:0,to:1,mix:0});
 assert.deepEqual(guideSegment(1,4),{from:3,to:3,mix:0});
 assert.deepEqual(guideSegment(0.5,4),{from:1,to:2,mix:0.5});
 assert.deepEqual(guideSegment(-1,4),guideSegment(0,4));
 assert.deepEqual(guideSegment(2,4),guideSegment(1,4));
 assert.deepEqual(guideSegment(NaN,4),guideSegment(0,4));
 assert.throws(()=>guideSegment(0,0),RangeError);
});
test('reduced motion snaps to individual camera stops',()=>{
 for(const [progress,index] of [[0,0],[0.2,1],[0.5,2],[1,3]]){
  assert.deepEqual(guideSegment(progress,4,true),{from:index,to:index,mix:0});
 }
});
test('guide scripts parse as modules and are wired only within the world',()=>{
 for(const path of ['world/world.js','world/world-scroll.js','world/guide-path.mjs']){
  const check=spawnSync(process.execPath,['--input-type=module','--check'],{input:read(path),encoding:'utf8'});
  assert.equal(check.status,0,check.stderr);
 }
 const html=read('world/index.html'),guide=read('world/world-scroll.js'),sw=read('sw.js');
 assert.match(html,/id="worldGuide"[^>]*hidden/);
 assert.match(html,/id="worldGuidePanel"[^>]*hidden/);
 assert.equal((html.match(/class="world-guide-step"/g)||[]).length,4);
 assert.match(guide,/gsap\.registerPlugin\(ScrollTrigger\)/);
 assert.match(guide,/lenis\.on\('scroll',ScrollTrigger\.update\)/);
 assert.match(guide,/ticker\.remove\(tick\)/);
 assert.match(guide,/lenis\?\.destroy\(\)/);
 assert.doesNotMatch(read('index.html'),/world-scroll\.js|lenis\.min\.js|ScrollTrigger\.min\.js/);
 for(const path of ['world/world-scroll.js','world/world-scroll.css','world/guide-path.mjs'])assert.ok(sw.includes(path));
});
