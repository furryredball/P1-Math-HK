#!/usr/bin/env node
"use strict";

/*
 * Dependency-free check for the question cycle in index.html.
 * Fails if a question repeats before its pool is used up, or if a
 * worksheet contains the same question twice.
 *
 *   node check-questions.js
 */

const fs = require("fs");
const path = require("path");
const vm = require("vm");

function fail(message){
  console.error("FAIL: "+message);
  process.exit(1);
}

const htmlPath = path.join(__dirname, "index.html");
const html = fs.readFileSync(htmlPath, "utf8");
const starts = html.match(/\/\* QUESTION_POOL_START \*\//g) || [];
const ends = html.match(/\/\* QUESTION_POOL_END \*\//g) || [];
if(starts.length!==1 || ends.length!==1){
  fail("index.html must contain the question-pool markers exactly once");
}
const extracted = html.match(/\/\* QUESTION_POOL_START \*\/([\s\S]*?)\/\* QUESTION_POOL_END \*\//);
const source = extracted[1];

function memoryStorage(){
  const data = new Map();
  return {
    getItem(key){ return data.has(key) ? data.get(key) : null; },
    setItem(key, value){ data.set(String(key), String(value)); },
    removeItem(key){ data.delete(key); }
  };
}

function makeContext(storage){
  const math = Object.create(Math);
  // Deal the first remaining id. The no-repeat rule must hold even
  // when every roll is as unlucky as this, so the check is not random.
  math.random = () => 0;
  const context = {
    Math: math,
    JSON, Object, Array, Set, String, Number, Error, console,
    localStorage: storage
  };
  vm.createContext(context);
  vm.runInContext(source, context, {filename: "index.html"});
  if(typeof context.drawQuestion!=="function"){
    fail("question pool did not export drawQuestion");
  }
  return context;
}

function sameIds(actual, expected, label){
  const a = actual.slice().sort();
  const e = expected.slice().sort();
  if(a.length!==e.length) fail(label+" has "+a.length+" questions, expected "+e.length);
  for(let i=0;i<a.length;i++){
    if(a[i]!==e[i]) fail(label+" catalog mismatch at "+a[i]+" vs "+e[i]);
  }
}

function pairs(prefix, a0, a1, b0, b1){
  const ids = [];
  for(let a=a0; a<=a1; a++){
    for(let b=b0; b<=b1; b++) ids.push(prefix+a+":"+b);
  }
  return ids;
}

function expectedCatalogs(){
  const make10 = [];
  for(let a=6; a<=9; a++){
    for(let b=11-a; b<=9; b++) make10.push("make10:"+a+":"+b);
  }
  const break10 = [];
  for(let a=11; a<=18; a++){
    for(let b=a-9; b<=9; b++) break10.push("break10:"+a+":"+b);
  }
  const missing = pairs("missing:", 5, 9, 4, 9);
  const comparison = pairs("comparison:", 7, 14, 4, 8);
  const bus = [];
  for(let start=20; start<=32; start++){
    for(let off=6; off<=10; off++){
      for(let on=5; on<=12; on++) bus.push("bus:"+start+":"+off+":"+on);
    }
  }
  const money = pairs("money:", 12, 22, 11, 18);
  const sub = [];
  for(let at=3; at<=9; at++){
    for(let ao=0; ao<=8; ao++){
      for(let bt=1; bt<=at-1; bt++){
        for(let bo=ao+1; bo<=9; bo++) sub.push("sub:"+at+":"+ao+":"+bt+":"+bo);
      }
    }
  }
  const mul = pairs("mul:", 2, 5, 2, 7);
  const share = pairs("share:", 2, 5, 2, 5);
  const group = pairs("group:", 2, 5, 2, 5);
  const queue = pairs("queue:", 4, 8, 4, 7);
  const sawing = pairs("sawing:", 3, 6, 2, 4);
  const age = pairs("age:", 3, 6, 4, 9);
  const shapes = [];
  for(let i=0; i<6; i++) shapes.push("concept:"+i);
  ["cylinder","cube","cuboid","cone","sphere","pyramid"].forEach(key=>{
    shapes.push("everyday:"+key);
    ["flat","curved","vertices","edges"].forEach(type=>{
      shapes.push("count:"+key+":"+type);
    });
  });
  return {
    "p1_num": make10.concat(break10, missing),
    "p1_word": comparison.concat(bus, money),
    "p2_adv:sub": sub,
    "p2_adv:mul": mul,
    "p2_adv:share": share,
    "p2_adv:group": group,
    "p2_adv:mixed": sub.concat(mul, share, group),
    "olympiad": queue.concat(sawing, age),
    "shapes3d": shapes
  };
}

function assertPlayable(ctx, q){
  if(!q.zh || !q.en || !q.level || q.ans===undefined || q.ans===null){
    fail("missing question text for "+q.qid);
  }
  if(!Array.isArray(q.options) || q.options.length!==4 || !q.options.includes(q.ans)){
    fail("options for "+q.qid+" are "+JSON.stringify(q.options)+" answer "+q.ans);
  }
  if(!q.clueZh || !q.clueEn || !q.solutionZh || !q.solutionEn){
    fail("missing hint or solution for "+q.qid);
  }
  if(ctx.stemKey(q)!==q.zh+"\n"+q.en) fail("stemKey drifted for "+q.qid);
}

function assertDistinct(questions, label){
  const qids = questions.map(q=>q.qid);
  const stems = questions.map(q=>q.zh+"\n"+q.en);
  if(new Set(qids).size!==questions.length) fail(label+" repeats a question id");
  if(new Set(stems).size!==questions.length) fail(label+" repeats a question");
}

function seenOf(ctx, poolId){
  const raw = ctx.localStorage.getItem(ctx.SEEN_STORAGE_KEY);
  const map = raw ? JSON.parse(raw) : {};
  return map[poolId] || [];
}

function assertNoRepeatBeforePoolUsedUp(ctx, poolId){
  ctx.clearSeenState();
  const ids = ctx.catalogIds(poolId);
  const drawn = new Set();
  for(let i=0; i<ids.length; i++){
    const q = ctx.drawQuestion(poolId);
    if(drawn.has(q.qid)){
      fail(poolId+" repeated "+q.qid+" at question "+(i+1)+" of "+ids.length+" before the pool was used up");
    }
    if(!ids.includes(q.qid)) fail(poolId+" drew unknown id "+q.qid);
    drawn.add(q.qid);
  }
  if(drawn.size!==ids.length) fail(poolId+" finished the cycle without using every question");
  const extra = ctx.drawQuestion(poolId);
  if(!ids.includes(extra.qid)) fail(poolId+" restarted with an unknown question");
  const cycle = seenOf(ctx, poolId);
  if(cycle.length!==1 || cycle[0]!==extra.qid){
    fail(poolId+" did not start a fresh cycle after the pool was used up");
  }
}

function assertReloadContinuesCycle(poolId){
  const storage = memoryStorage();
  const ids = makeContext(storage).catalogIds(poolId);
  const held = ids[ids.length-1];
  storage.setItem("redball_seen_v1", JSON.stringify({[poolId]: ids.slice(0, -1)}));
  const reloaded = makeContext(storage);
  const q = reloaded.drawQuestion(poolId);
  if(q.qid!==held){
    fail(poolId+" repeated a question after reload before the pool was used up (drew "+q.qid+", only "+held+" was left)");
  }
  const extra = reloaded.drawQuestion(poolId);
  const cycle = seenOf(reloaded, poolId);
  if(cycle.length!==1 || cycle[0]!==extra.qid){
    fail(poolId+" did not restart after the reloaded cycle was finished");
  }
}

const printFn = html.slice(html.indexOf("function executePrintJob"), html.indexOf("function executePrintJob")+700);
if(!printFn.includes("sectionPrintQuestions(currentMod,p2Mode,10)")){
  fail("the section worksheet does not draw distinct questions");
}
if(!printFn.includes("mixedPrintQuestions()")) fail("the mixed worksheet is not using the distinct sampler");
if(printFn.includes("makeQuestion") || printFn.includes("ProceduralGenerator")){
  fail("the worksheet still generates questions independently");
}
if(html.includes("questions.length===1?10:100")) fail("worksheet score still assumes a 10-question paper");

const expected = expectedCatalogs();
const ctx = makeContext(memoryStorage());
Object.keys(expected).forEach(poolId=>{
  sameIds(ctx.catalogIds(poolId), expected[poolId], poolId);
});
if(!ctx.catalogIds("p2_adv:sub").includes(ctx.P2_SAMPLE_ID)){
  fail("the subtraction example is not in the subtraction pool");
}
if(expected["p2_adv:share"].length!==16 || expected["p2_adv:group"].length!==16){
  fail("division pools should each have 16 questions");
}
if(expected["p2_adv:mul"].length!==24) fail("multiplication pool should have 24 questions");

const stems = new Map();
Object.keys(expected).forEach(poolId=>{
  if(poolId==="p2_adv:mixed") return;
  expected[poolId].forEach(id=>{
    const q = ctx.buildQuestion(id);
    assertPlayable(ctx, q);
    if(q.qid!==id) fail("buildQuestion changed id "+id+" to "+q.qid);
    const stem = ctx.stemKey(q);
    if(stems.has(stem)) fail("same question built as "+id+" and "+stems.get(stem));
    stems.set(stem, id);
    if(ctx.stemKey(ctx.buildQuestion(id))!==stem) fail("question text changed between builds for "+id);
  });
});

function num(id){
  const q = ctx.buildQuestion(id);
  if(q.answerValue===undefined) fail(id+" has no numeric answer");
  return q.answerValue;
}
if(num("make10:6:5")!==11) fail("make10 arithmetic");
if(num("break10:15:7")!==8) fail("break10 arithmetic");
if(num("missing:5:4")!==4) fail("missing-addend arithmetic");
if(num("comparison:7:4")!==11) fail("comparison arithmetic");
if(num("bus:20:6:5")!==19) fail("bus arithmetic");
if(num("money:12:11")!==27) fail("money arithmetic");
if(num("mul:2:2")!==4) fail("multiplication arithmetic");
if(num("share:2:2")!==2 || ctx.buildQuestion("share:2:2").total!==4) fail("sharing arithmetic");
if(num("group:2:2")!==2 || ctx.buildQuestion("group:2:2").mode!=="group") fail("grouping arithmetic");
if(num("queue:4:4")!==7) fail("queue arithmetic");
if(num("sawing:3:2")!==4) fail("sawing arithmetic");
if(num("age:3:4")!==3) fail("age arithmetic");
if(num("count:cube:edges")!==12) fail("cube edges");
if(num("count:sphere:flat")!==0) fail("sphere faces");

const sample = ctx.buildQuestion(ctx.P2_SAMPLE_ID);
if(sample.a!==53 || sample.b!==29 || sample.answerValue!==24 || sample.mode!=="sub"){
  fail("subtraction example is no longer 53 − 29 = 24");
}
if(sample.at!==5 || sample.ao!==3 || sample.bt!==2 || sample.bo!==9){
  fail("subtraction example no longer drives the borrowing helper");
}
const concept = ctx.buildQuestion("concept:1");
if(!concept.galleryKeys.includes("cone") || concept.helperType!=="threejs-gallery" || !concept.printOptions){
  fail("shape-property question lost its 3D comparison");
}
const everyday = ctx.buildQuestion("everyday:cube");
if(everyday.shapeKey!=="cube" || !String(everyday.ans).includes("骰子")){
  fail("everyday shape question changed");
}
if(!ctx.buildQuestion("queue:4:4").isOlympiad) fail("olympiad flag dropped");

ctx.clearSeenState();
const firstSub = ctx.drawQuestion("p2_adv:sub", {prefer: ctx.P2_SAMPLE_ID});
if(firstSub.qid!==ctx.P2_SAMPLE_ID) fail("a new subtraction cycle did not open with 53 − 29");

const seeded = memoryStorage();
seeded.setItem("redball_seen_v1", JSON.stringify({"p2_adv:sub": [ctx.P2_SAMPLE_ID]}));
const afterSample = makeContext(seeded).drawQuestion("p2_adv:sub", {prefer: ctx.P2_SAMPLE_ID});
if(afterSample.qid===ctx.P2_SAMPLE_ID) fail("53 − 29 was shown again before the subtraction pool was used up");

const finished = memoryStorage();
const subIds = expected["p2_adv:sub"];
finished.setItem("redball_seen_v1", JSON.stringify({"p2_adv:sub": subIds.slice()}));
const restarted = makeContext(finished).drawQuestion("p2_adv:sub", {prefer: ctx.P2_SAMPLE_ID});
if(restarted.qid===ctx.P2_SAMPLE_ID){
  fail("a finished subtraction pool always restarted on the same example");
}

Object.keys(expected).forEach(poolId=>{
  assertNoRepeatBeforePoolUsedUp(ctx, poolId);
  assertReloadContinuesCycle(poolId);
});

ctx.clearSeenState();
const shareShown = new Set();
expected["p2_adv:share"].forEach(()=>shareShown.add(ctx.drawQuestion("p2_adv:share").qid));
const groupQ = ctx.drawQuestion("p2_adv:group");
if(!groupQ.qid.startsWith("group:") || shareShown.has(groupQ.qid)){
  fail("sharing and grouping are not separate pools");
}
const mixedQ = ctx.drawQuestion("p2_adv:mixed");
if(!mixedQ.qid.startsWith("sub:")) fail("mixed pool did not deal from its own cycle");

function assertSheet(questions, label, length){
  if(questions.length!==length) fail(label+" has "+questions.length+" questions, expected "+length);
  assertDistinct(questions, label);
}
assertSheet(ctx.sectionPrintQuestions("p2_adv", "share", 10), "sharing worksheet", 10);
assertSheet(ctx.sectionPrintQuestions("p2_adv", "group", 100), "short grouping worksheet", 16);
assertSheet(ctx.sectionPrintQuestions("p2_adv", "mul", 10), "multiplication worksheet", 10);
assertSheet(ctx.mixedPrintQuestions(), "mixed worksheet", 10);
Object.keys(expected).forEach(poolId=>{
  const size = expected[poolId].length;
  const ten = ctx.takeDistinctQuestions(poolId, 10);
  assertSheet(ten, poolId+" sheet of 10", Math.min(10, size));
  const all = ctx.takeDistinctQuestions(poolId, size+50);
  assertSheet(all, poolId+" sheet larger than the pool", size);
});

const practice = memoryStorage();
const printer = makeContext(practice);
printer.drawQuestion("p2_adv:share");
printer.drawQuestion("p1_num");
const beforePrint = practice.getItem(printer.SEEN_STORAGE_KEY);
printer.sectionPrintQuestions("p2_adv", "share", 10);
printer.mixedPrintQuestions();
printer.takeDistinctQuestions("p2_adv:group", 100);
if(practice.getItem(printer.SEEN_STORAGE_KEY)!==beforePrint){
  fail("printing changed which questions practice will show next");
}

const corrupt = memoryStorage();
corrupt.setItem("redball_seen_v1", "{");
const recovered = makeContext(corrupt).drawQuestion("p2_adv:mul");
if(!recovered || !String(recovered.qid).startsWith("mul:")) fail("corrupt saved cycle broke question generation");

const junk = memoryStorage();
junk.setItem("redball_seen_v1", JSON.stringify({"p2_adv:share": ["not-a-question", "share:2:2"], "nope": "x"}));
const skipped = makeContext(junk).drawQuestion("p2_adv:share");
if(skipped.qid==="share:2:2") fail("a seen division question was shown again");

console.log("ok: "+Object.keys(expected).length+" pools, no early repeats, worksheets are distinct");
