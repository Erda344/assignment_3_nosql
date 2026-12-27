// Offline consistency checks only. This is NOT a MongoDB integration test.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const names = ['members','trainers','plans','plan_assignments','workouts','daily_activity'];
const raw = Object.fromEntries(names.map(n => [n, JSON.parse(fs.readFileSync(path.join(root,'data','samples',n+'.json'),'utf8'))]));
const oid = s => { assert.match(s,/^[a-fA-F0-9]{24}$/); return s; };
const integer = s => { assert.match(s,/^-?\d+$/); const v=Number(s); assert(Number.isInteger(v)&&v>=-2147483648&&v<=2147483647); return v; };
const date = s => { const v=new Date(s); assert(Number.isFinite(+v)); return v; };
function unwrap(x) {
  if(Array.isArray(x)) return x.map(unwrap);
  if(x && typeof x==='object') {
    if('$oid' in x) { assert.equal(Object.keys(x).length,1); return oid(x.$oid); }
    if('$date' in x) { assert.equal(Object.keys(x).length,1); return date(x.$date); }
    if('$numberInt' in x) { assert.equal(Object.keys(x).length,1); return integer(x.$numberInt); }
    if('$numberDouble' in x) { assert.equal(Object.keys(x).length,1); assert(Number.isFinite(Number(x.$numberDouble))); return Number(x.$numberDouble); }
    return Object.fromEntries(Object.entries(x).map(([k,v])=>[k,unwrap(v)]));
  }
  return x;
}
const data = Object.fromEntries(names.map(n=>[n,unwrap(raw[n])]));
const {members:m,trainers:t,plans:p,plan_assignments:a,workouts:w,daily_activity:d}=data;
for(const n of names) assert(raw[n]._id.$oid);
assert.equal(new Set(names.map(n=>data[n]._id)).size,6);
assert.equal(p.trainerId,t._id); assert.equal(a.memberId,m._id); assert.equal(a.planId,p._id);
assert.equal(w.memberId,m._id); assert.equal(w.assignmentId,a._id); assert.equal(w.planNameSnapshot,p.name);
assert.equal(d.memberId,m._id); assert(m.joinedAt<=a.startDate && a.startDate<=w.startedAt);
function range(x,min,max){assert(typeof x==='number'&&x>=min&&x<=max);}
function text(x,max){assert(typeof x==='string'&&x.length>=1&&x.length<=max);}
function intE(x,min,max){assert(x&&typeof x.$numberInt==='string');range(integer(x.$numberInt),min,max);}
function arr(x,min,max){assert(Array.isArray(x));range(x.length,min,max);}
text(m.name,80); assert(['active','inactive'].includes(m.status));
text(t.name,80); arr(t.specialties,0,8); t.specialties.forEach(x=>text(x,40));
text(p.name,100); assert(['strength','endurance','mobility','general'].includes(p.goal));
arr(p.targets,1,20); for(const e of raw.plans.targets){text(e.exercise,80); intE(e.sets,1,20);intE(e.reps,1,100);}
assert(['active','completed','cancelled'].includes(a.status));
function workout(x){text(x.planNameSnapshot,100);range(x.durationMin,1,300);arr(x.exercises,1,20);
  for(const e of x.exercises){text(e.name,80);range(e.sets,1,20);range(e.reps,1,100);range(e.weightKg,0,500);}
  assert.equal(x.totalSets,x.exercises.reduce((s,e)=>s+e.sets,0));assert.equal(x.memberId,a.memberId);
  assert.equal(x.assignmentId,a._id);assert.equal(x.planNameSnapshot,p.name);assert(x.startedAt>=a.startDate);}
workout(w); intE(raw.workouts.durationMin,1,300); intE(raw.workouts.totalSets,1,400);
for(const e of raw.workouts.exercises){intE(e.sets,1,20);intE(e.reps,1,100);assert.equal(typeof e.weightKg.$numberDouble,'string');}
intE(raw.daily_activity.steps,0,100000);intE(raw.daily_activity.activeMinutes,0,1440);
assert.equal(d.date.toISOString().slice(11),'00:00:00.000Z');
console.log('PASS: six JSON/EJSON samples, IDs, types, bounds, ownership, totalSets and day normalization');
function run(file,db){vm.runInNewContext(fs.readFileSync(path.join(root,'queries','a3',file),'utf8'),{db,ObjectId:oid,NumberInt:n=>integer(String(n)),Date});}
let seen=0;
run('q01.js',{workouts:{find(filter,proj){assert.equal(filter.memberId,w.memberId);for(const k of Object.keys(proj))assert(k in w);assert.equal(proj.totalSets,1);return{sort(s){assert.equal(s.startedAt,-1);return{limit(n){assert.equal(n,10);seen++;}};}};}}});
run('q02.js',{workouts:{insertOne(row,options){workout(row);assert.equal(options.writeConcern.w,'majority');assert.notEqual(+row.startedAt,+w.startedAt);seen++;}}});
run('q03.js',{daily_activity:{find(filter,proj){assert.equal(filter.memberId,d.memberId);assert(d.date>=filter.date.$gte&&d.date<filter.date.$lt);for(const k of Object.keys(proj))assert(k in d);return{sort(s){assert.equal(s.date,1);seen++;}};}}});
assert.equal(seen,3);
console.log('PASS: three JS queries parsed and exercised against mocked collection calls; filters and payload match sample data');
console.log('LIMITATION: no actual MongoDB server, BSON driver serialization, index execution, or latency benchmark.');
