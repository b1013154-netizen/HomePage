// Run with Node 22.13+ from the repository root.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {profiles,dice,shuffled} from '../public/history-engine.js';
import {createSets,activeSets} from '../public/history-sets.js';
import {play,modes} from '../public/history-play.js';

const people=profiles(JSON.parse(readFileSync('public/history-people.json','utf8')).map((p,i)=>({...p,id:i+1})));
const sets=createSets(people);
assert.equal(new Set(people.map(p=>p.motif)).size,1000);
assert.equal(activeSets(sets,people).length,sets.length);
assert.equal(activeSets(sets,[people[139],people[139]]).length,0);
assert.equal(activeSets(sets,[people[139],people[142]])[0].title,'本能寺、再び');
for(const mode of modes){
  const endings=new Set();
  for(let i=0;i<1000;i++){
    const seed=(i*16377933)>>>0;
    const ids=shuffled(people,dice(seed)).slice(0,mode.size).map(p=>p.id);
    const game={mode:mode.id,seed,option:i%mode.options.length,ids,choice:i%3};
    const r=play(game,people,sets);
    assert.deepEqual(play(game,people,sets),r);
    assert.equal(r.roles.length,mode.size);
    assert.ok(r.score>=0&&r.score<=100);
    assert.doesNotMatch(JSON.stringify(r),/undefined|NaN/);
    endings.add(r.ending);
  }
  console.log(mode.name,endings.size,'distinct closing texts / 1000');
  assert.ok(endings.size>600);
}
