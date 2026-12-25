const E=require('../docs/engine.js'),vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const ids={},listeners={},storage={};const elem=(id,val='')=>ids[id]={value:String(val),textContent:'',innerHTML:'',checked:false,hidden:false};
['app','newBtn','rulesBtn','saveStatus'].forEach(id=>elem(id));
const context=vm.createContext({window:{Engine:E},document:{getElementById:id=>ids[id]||null,addEventListener:(k,f)=>listeners[k]=f,querySelectorAll:()=>[]},localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v},navigator:{},confirm:()=>true,alert:m=>{throw Error(m)},console});
vm.runInContext(fs.readFileSync('docs/app.js','utf8'),context);const state=()=>vm.runInContext('s',context);const click=(a,attrs={})=>listeners.click({target:{closest:()=>({dataset:{action:a,...attrs}})}});
function set(id,v){elem(id,v);return ids[id]}
function setup(mode,arch,market){set('mode',mode);set('difficulty','standard');set('rival','0');set('home',2);set('arch','').checked=arch;set('market','').checked=market;click('start');}
setup('advanced',true,true);assert.equal(state().phase,'explore');set('takeRegion',1);click('take');assert.equal(state().aiHand,5);assert.equal(state().youPrestige,1);click('next');assert.equal(state().phase,'player');click('next');assert.equal(state().phase,'reset');click('next');assert.equal(state().active,'ai');set('takeRegion',1);click('take');click('player-takes');click('next');assert.equal(state().phase,'draw');click('draw');assert.equal(state().phase,'deploy');click('next');assert.equal(state().phase,'market');click('next');assert.equal(state().phase,'exhibit');let count=E.actions[state().current].exhibit;for(let i=0;i<count;i++){set('exhibitVal',3);click('exhibit')}click('next');assert.equal(state().phase,'pool');click('next');assert.equal(state().phase,'discard');if(E.actions[state().current].discard&&state().aiHand>0)click('discard');else click('next');assert.equal(state().phase,'reset');click('next');assert.equal(state().round,2);assert.equal(state().active,'you');assert.equal(state().discard.length,1);assert(E.validateDeck(state()));assert(storage['museum-tabletop-v1']);click('undo');assert.equal(state().active,'ai');
setup('normal',false,false);set('takeRegion',1);click('take');click('next');click('next');click('next');set('takeRegion',1);click('take');click('next');click('draw');assert.equal(state().phase,'exhibit');for(let i=0;i<E.actions[state().current].exhibit;i++){set('exhibitVal',2);click('exhibit')}click('next');assert.equal(state().phase,'reset');click('next');assert.equal(state().round,2);assert(E.validateDeck(state()));
console.log('Passed UI-controller state transitions, undo, save, normal and combined advanced modes.');

// A known two-exhibition turn: verify visible receipts, persistence, keyboard entry and undo.
setup('normal',false,false);set('takeRegion',1);click('take');click('next');click('next');click('next');set('takeRegion',1);click('take');click('next');
const actionId=state().deck.find(id=>E.actions[id].exhibit===2);
state().deck=state().deck.filter(id=>id!==actionId);state().deck.push(actionId);
click('draw');assert.match(ids.app.innerHTML,/0 of 2 exhibition slots used/);
set('exhibitVal',4);click('exhibit');
assert.match(ids.app.innerHTML,/Exhibition 1 of 2 recorded/);assert.match(ids.app.innerHTML,/\+4 VP/);assert.match(ids.app.innerHTML,/1 exhibition remaining/);assert.match(ids.app.innerHTML,/Record exhibition 2 of 2/);
assert.equal(JSON.parse(storage['museum-tabletop-v1']).state.lastExhibitReceipt.value,4);
set('exhibitVal',5);let prevented=false;
listeners.keydown({key:'Enter',target:{id:'exhibitVal'},preventDefault:()=>{prevented=true}});
assert(prevented);assert.equal(state().exhibited,2);assert.equal(state().aiScore,9);
assert.match(ids.app.innerHTML,/Exhibition 2 of 2 recorded/);assert.match(ids.app.innerHTML,/\+5 VP · \+1 Prestige/);assert.match(ids.app.innerHTML,/All exhibitions complete/);
click('undo');assert.equal(state().exhibited,1);assert.match(ids.app.innerHTML,/Exhibition 1 of 2 recorded/);assert.doesNotMatch(ids.app.innerHTML,/Exhibition 2 of 2 recorded/);
click('undo');assert.equal(state().exhibited,0);assert.doesNotMatch(ids.app.innerHTML,/Exhibition 1 of 2 recorded/);
console.log('Passed exhibition confirmation, persistence, keyboard entry and undo checks.');
