const E=require('../docs/engine.js'),vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const ids={},listeners={},storage={};const elem=(id,val='')=>ids[id]={value:String(val),textContent:'',innerHTML:'',checked:false,hidden:false};
['app','newBtn','rulesBtn','saveStatus'].forEach(id=>elem(id));
const context=vm.createContext({window:{Engine:E},document:{getElementById:id=>ids[id]||null,addEventListener:(k,f)=>listeners[k]=f,querySelectorAll:()=>[]},localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v},navigator:{},confirm:()=>true,alert:m=>{throw Error(m)},console});
vm.runInContext(fs.readFileSync('docs/app.js','utf8'),context);const state=()=>vm.runInContext('s',context);const click=(a,attrs={})=>listeners.click({target:{closest:()=>({dataset:{action:a,...attrs}})}});
function set(id,v){elem(id,v);return ids[id]}
function setup(mode,arch,market){set('mode',mode);set('difficulty','standard');set('rival','0');set('home',2);set('arch','').checked=arch;set('market','').checked=market;click('start');}

function rig(exhibits,discard){
 const id=state().deck.find(id=>E.actions[id].exhibit===exhibits&&(discard===undefined||E.actions[id].discard===discard));
 assert.notEqual(id,undefined);state().deck=state().deck.filter(x=>x!==id);state().deck.push(id);return id;
}
function rigPriority(orderIndex){
 E.initPriorityDeck(state());
 const id=state().priorityDeck.find(id=>Math.floor(id/4)===orderIndex);assert.notEqual(id,undefined);
 state().priorityDeck=state().priorityDeck.filter(x=>x!==id);state().priorityDeck.push(id);return id;
}
function noExperts(){for(let i=0;i<3;i++){set('expertCat'+i,'None');set('expertCost'+i,'');}click('expert-plan');click('next');}
function startRival(mode,arch,market){
 setup(mode,arch,market);assert.equal(state().phase,'explore');set('takeRegion',1);click('take');assert.equal(state().aiHand,5);assert.equal(state().youPrestige,1);click('next');assert.equal(state().phase,'player');click('next');assert.equal(state().phase,'reset');click('next');assert.equal(state().active,'ai');set('takeRegion',1);click('take');click('player-takes');
}
function finishRival(){
 while(state().phase==='exhibit'&&state().exhibited<E.actions[state().current].exhibit&&state().aiHand>0){set('exhibitVal',3);click('exhibit')}
 click('next');if(state().mode==='advanced'){assert.equal(state().phase,'pool');click('next');assert.equal(state().phase,'discard');if(E.actions[state().current].discard&&state().aiHand>0)click('discard');else click('next')}
 assert.equal(state().phase,'reset');click('next');assert.equal(state().round,2);assert.equal(state().active,'you');assert.equal(state().discard.length,1);assert(E.validateDeck(state()));assert(storage['museum-tabletop-v1']);
}
for(const mode of ['normal','advanced'])for(const arch of [false,true])for(const market of [false,true]){
 startRival(mode,arch,market);const id=rig(2),n=state().deck.length;click('next');
 if(arch){assert.equal(state().phase,'deploy');assert.equal(state().current,null);assert.equal(state().deck.length,n);click('next')}
 if(market){assert.equal(state().phase,'market');assert.equal(state().current,null);assert.equal(state().deck.length,n);click('next')}
 assert.equal(state().phase,'exhibit');assert.equal(state().current,id);assert.equal(state().deck.length,n-1);assert.match(ids.app.innerHTML,/Action card/);
 finishRival();click('undo');assert.equal(state().active,'ai');
}
console.log('Passed delayed draw and full turn flow for all eight configurations.');

// Purchase selection is resolved only after the Action card is revealed.
function selectMarket(value=3){set('marketVal',value);set('marketPosition',0);set('marketCategory','civ:Roman');set('marketMembers',0);click('buy-market')}
for(const count of [0,1,2]){
 startRival('advanced',true,true);const id=rig(count),n=state().deck.length;
 state().aiPrestige=12;click('next');assert.equal(state().phase,'deploy');assert.equal(state().current,null);
 click('deploy',{region:1,slot:'prestige'});assert.equal(state().phase,'market');assert.equal(state().current,null);assert.equal(state().aiPrestige,8);assert.equal(state().deployDone,true);
 const hand=state().aiHand;selectMarket();
 assert.equal(state().phase,'exhibit');assert.equal(state().current,id);assert.equal(state().deck.length,n-1);assert.equal(state().deployDone,true);assert.equal(state().aiHand,hand);
 assert.equal(state().exhibited,count?1:0);assert.equal(state().aiScore,count?3:0);assert.equal(state().aiPrestige,count?5:8);assert.equal(state().aiMarketExhibited,count?1:0);
 assert.match(ids.app.innerHTML,count?/Black Market purchase recorded/:/Black Market purchase canceled/);
 assert.equal(JSON.parse(storage['museum-tabletop-v1']).state.marketReceipt.purchased,!!count);
 click('undo');assert.equal(state().phase,'market');assert.equal(state().current,null);assert.equal(state().aiPrestige,8);assert.equal(state().deployDone,true);assert.equal(state().deck.length,n);selectMarket();finishRival();
}
console.log('Passed purchase/zero-slot cancellation, accounting, persistence and undo checks.');

// Existing pre-draw and already-drawn v0.1.1 saves resume without drawing twice.
startRival('advanced',true,true);let n=state().deck.length;state().phase='draw';vm.runInContext('render()',context);assert.equal(state().phase,'deploy');assert.equal(state().deck.length,n);click('next');assert.equal(state().phase,'market');
rig(2);E.draw(state());const oldCard=state().current;const oldDeck=state().deck.length;state().aiPrestige=8;vm.runInContext('render()',context);selectMarket();assert.equal(state().current,oldCard);assert.equal(state().deck.length,oldDeck);assert.equal(state().exhibited,1);
startRival('normal',false,false);state().phase='draw';rig(2);vm.runInContext('render()',context);assert.equal(state().phase,'exhibit');assert.equal(state().current,null);assert.match(ids.app.innerHTML,/Reveal Action card/);click('draw');assert.equal(E.actions[state().current].exhibit,2);

// A known two-exhibition turn: visible receipts, persistence, keyboard entry and undo.
startRival('normal',false,false);rig(2);click('next');assert.match(ids.app.innerHTML,/0 of 2 exhibition slots used/);
set('exhibitVal',4);click('exhibit');
assert.match(ids.app.innerHTML,/Exhibition 1 of 2 recorded/);assert.match(ids.app.innerHTML,/\+4 VP/);assert.match(ids.app.innerHTML,/1 exhibition remaining/);assert.match(ids.app.innerHTML,/Record exhibition 2 of 2/);
assert.equal(JSON.parse(storage['museum-tabletop-v1']).state.lastExhibitReceipt.value,4);
set('exhibitVal',5);let prevented=false;
listeners.keydown({key:'Enter',target:{id:'exhibitVal'},preventDefault:()=>{prevented=true}});
assert(prevented);assert.equal(state().exhibited,2);assert.equal(state().aiScore,9);
assert.match(ids.app.innerHTML,/Exhibition 2 of 2 recorded/);assert.match(ids.app.innerHTML,/\+5 VP · \+1 Prestige/);assert.match(ids.app.innerHTML,/All exhibitions complete/);
click('undo');assert.equal(state().exhibited,1);assert.match(ids.app.innerHTML,/Exhibition 1 of 2 recorded/);assert.doesNotMatch(ids.app.innerHTML,/Exhibition 2 of 2 recorded/);
click('undo');assert.equal(state().exhibited,0);assert.doesNotMatch(ids.app.innerHTML,/Exhibition 1 of 2 recorded/);
console.log('Passed legacy save compatibility, exhibition confirmation, persistence, keyboard entry and undo.');

// An unrelated Mayan object may be bought if it completes a collection.
for(const count of [0,2]){
 startRival('advanced',false,true);rig(count);state().aiPrestige=5;click('next');assert.equal(state().phase,'market');
 set('marketVal',2);set('marketPosition',0);set('marketCategory','civ:Mayan');set('marketMembers',1);
 const before=JSON.stringify(state());assert.throws(()=>click('buy-market'),/at least 2 matching objects/);assert.equal(JSON.stringify(state()),before);
 set('marketMembers',2);click('buy-market');assert.equal(state().phase,'exhibit');assert.equal(state().marketReceipt.reason,'collection');assert.equal(state().marketReceipt.purchased,!!count);
 assert.equal(state().aiScore,count?2:0);assert.equal(state().aiPrestige,count?3:5);assert.equal(state().exhibited,count?1:0);
 assert.match(ids.app.innerHTML,count?/Completes or extends a scoring collection/:/Black Market purchase canceled/);
 click('undo');assert.equal(state().phase,'market');assert.equal(state().aiPrestige,5);assert.equal(state().current,null);
}
console.log('Passed off-priority Market purchase, rejection, zero-slot cancellation and undo.');

// Common Pool receipts are prominent, saved, and reversible.
startRival('advanced',false,false);rig(0,0);click('next');click('next');assert.equal(state().phase,'pool');
assert.match(ids.app.innerHTML,/No purchases to make/);state().aiPrestige=4;const youBefore=state().youPrestige,handBefore=state().aiHand,scoreBefore=state().aiScore;
set('poolFrom','you');set('poolVal',5);set('poolPayment','2, 2');click('pool-buy');
assert.equal(state().youPrestige,youBefore+2);assert.equal(state().aiPrestige,3);assert.equal(state().aiHand,handBefore-2);assert.equal(state().aiScore,scoreBefore+5);
assert.match(ids.app.innerHTML,/All purchases resolved/);assert.match(ids.app.innerHTML,/Common Pool purchase 1 recorded/);assert.match(ids.app.innerHTML,/\+5 VP · \+1 rival Prestige/);assert.match(ids.app.innerHTML,/2 Prestige transferred to you/);assert.match(ids.app.innerHTML,/2 payment cards \(total value 4\)/);
assert.equal(JSON.parse(storage['museum-tabletop-v1']).state.lastPoolReceipt.number,1);
state().aiPool=1;set('poolFrom','ai');set('poolVal',2);set('poolPayment','2');click('pool-buy');
assert.match(ids.app.innerHTML,/Common Pool purchase 2 recorded/);assert.match(ids.app.innerHTML,/No Prestige paid \(own-pool exchange\)/);
assert.equal(state().youPrestige,youBefore+2);click('undo');assert.match(ids.app.innerHTML,/Common Pool purchase 1 recorded/);assert.equal(state().lastPoolReceipt.number,1);
click('undo');assert.doesNotMatch(ids.app.innerHTML,/Common Pool purchase 1 recorded/);assert.match(ids.app.innerHTML,/No purchases to make/);assert.equal(state().youPrestige,youBefore);assert.equal(state().aiPrestige,4);
console.log('Passed Common Pool receipt, persistence, transfers and undo checks.');

// Strategic mode is opt-in; Experts precede the market, which may exhibit even on a zero card.
startRival('advanced',true,true);let enhanced=state();enhanced.enhanced=true;enhanced.aiPrestige=2;enhanced.aiHand=6;enhanced.regionPicks=[0,2,0,0];const zero=rig(0,0);rigPriority(0);click('next');assert.equal(state().phase,'deploy');assert.equal(state().current,zero);assert.match(ids.app.innerHTML,/role="status"><strong>Do not deploy<\/strong>/);
for(let i=0;i<4;i++)set('inv'+i,i===2?'4, 5':'');click('investment-save');assert.match(ids.app.innerHTML,/Deploy and record/);
click('deploy',{region:1,slot:'prestige'});assert.equal(state().phase,'experts');assert.equal(state().aiPrestige,2);assert.equal(state().aiHand,5);assert.equal(state().investmentCards.length,1);
for(let i=0;i<3;i++){set('expertCat'+i,i===0?'Roman':'None');set('expertCost'+i,2);}
click('expert-plan');assert.match(ids.app.innerHTML,/Recruit Expert 1: Roman/);click('expert-buy');assert.equal(state().phase,'market');assert.equal(state().aiHand,4);assert.equal(state().aiPrestige,2);assert.equal(state().aiExperts[0].category,'Roman');assert.match(ids.app.innerHTML,/Expert recruited/);
for(let i=0;i<4;i++)set('inv'+i,i===2?'3':'');click('investment-save');selectMarket();assert.equal(state().phase,'exhibit');assert.equal(state().current,zero);assert.equal(state().exhibited,0);assert.equal(state().aiMarketExhibited,1);assert.equal(state().aiScore,3);assert.equal(state().aiPrestige,2);assert.equal(state().aiHand,3);assert.match(ids.app.innerHTML,/Extra exhibition; regular allowance unchanged/);
assert.equal(JSON.parse(storage['museum-tabletop-v1']).state.aiExperts.length,1);
click('undo');assert.equal(state().phase,'market');assert.equal(state().aiHand,4);assert.equal(state().aiMarketExhibited,0);selectMarket();finishRival();
console.log('Passed strategic expedition funding, Expert evaluation and purchase, zero-action extra market exhibit, persistence and undo.');

// Separate tracker popups, human Common Pool receipt and single-input payment, undo.
setup('advanced',false,false);assert.match(ids.app.innerHTML,/your-tracker/);assert.match(ids.app.innerHTML,/rival-tracker/);assert.doesNotMatch(ids.app.innerHTML,/Compare available objects/);
set('takeRegion',1);click('take');click('next');assert.equal(state().phase,'player');
state().aiPool=2;state().youPrestige=5;
click('panel',{panel:'your-pool'});assert.match(ids.app.innerHTML,/id="activeDialog"/);set('yourPoolVal',5);set('yourPoolPayment','3, 1');click('your-pool-buy');
assert.equal(state().aiPool,3);assert.equal(state().aiPrestige,2);assert.equal(state().youPrestige,4);assert.equal(state().youScore,5);assert.match(ids.app.innerHTML,/Your Common Pool purchase 1 recorded/);assert.doesNotMatch(ids.app.innerHTML,/id="activeDialog"/);
click('undo');assert.equal(state().aiPool,2);assert.equal(state().youPrestige,5);assert.equal(state().youScore,0);
click('panel',{panel:'rival'});assert.match(ids.app.innerHTML,/Save rival totals/);assert.doesNotMatch(ids.app.innerHTML,/Save your totals/);click('close-panel');
click('panel',{panel:'you'});assert.match(ids.app.innerHTML,/Save your totals/);assert.doesNotMatch(ids.app.innerHTML,/Save rival totals/);click('close-panel');
click('panel',{panel:'movement'});set('moveFrom','external');set('moveTo','aiHand');set('moveCount',2);const previous=state().aiHand;click('move-objects');assert.equal(state().aiHand,previous+2);
console.log('Passed separate tracker panels, player Common Pool purchase, receipts, undo and manual card effects.');

// Expedition cells are state-aware: no extra form, no occupied spaces, no skipped tiers.
setup('advanced',true,false);click('panel',{panel:'expedition'});
function placementOptions(region){
 const match=ids.app.innerHTML.match(new RegExp(String.raw`<select[^>]*id="yourDeploy${region}"[^>]*>([\s\S]*?)</select>`));
 return match?[...match[1].matchAll(/<option value="([^"]+)"/g)].map(x=>x[1]):[];
}
function selectPlacement(region,slot){listeners.change({target:{id:'yourDeploy'+region,value:slot}});}
assert.doesNotMatch(ids.app.innerHTML,/Record your placement/);
assert.deepEqual(placementOptions(0),['entry']);assert.deepEqual(placementOptions(2),['favour','prestige','access']);
selectPlacement(0,'entry');assert.equal(state().arch[0].you.entry,true);assert.deepEqual(placementOptions(0),['favour','prestige','access']);
state().arch[0].ai.entry=true;state().arch[0].ai.mid='prestige';vm.runInContext('render()',context);
assert.deepEqual(placementOptions(0),['favour','access']);
selectPlacement(0,'prestige');assert.equal(state().arch[0].you.mid,null);assert.match(ids.app.innerHTML,/That deployment is not legal/);
selectPlacement(0,'access');assert.equal(state().arch[0].you.mid,'access');assert.deepEqual(placementOptions(0),['vp','cash']);
state().arch[0].ai.final='cash';state().arch[0].ai.order=1;vm.runInContext('render()',context);
assert.deepEqual(placementOptions(0),['vp']);const pBefore=state().youPrestige;
selectPlacement(0,'vp');assert.equal(state().arch[0].you.final,'vp');assert.equal(state().arch[0].you.order,2);assert.deepEqual(placementOptions(0),[]);assert.equal(state().youPrestige,pBefore);
assert.equal(JSON.parse(storage['museum-tabletop-v1']).state.arch[0].you.final,'vp');assert.match(ids.app.innerHTML,/Final \+4 VP/);
click('close-panel');click('undo');assert.equal(state().arch[0].you.final,null);click('panel',{panel:'expedition'});assert.deepEqual(placementOptions(0),['vp']);
// A rival's final placement is read-only and marker limits hide unavailable human placements.
state().arch[1].you={entry:true,mid:'prestige',final:'vp',order:1};state().arch[2].you={entry:true,mid:'favour',final:'cash',order:1};vm.runInContext('render()',context);
assert.equal(E.tokensUsed(state(),'you'),10);assert.deepEqual(placementOptions(3),[]);assert.match(ids.app.innerHTML,/No legal next space/);
assert.doesNotMatch(ids.app.innerHTML,/id="rivalDeploy/);
console.log('Passed inline expedition menus, legal progression, occupied spaces, marker limits, persistence and undo.');

// Expansion Expert display evaluation, named recruitment, automatic market effects,
// regional scoring, and persisted state all use the existing session/undo flow.
startRival('advanced',true,true);state().enhanced=true;state().aiPrestige=6;state().aiHand=4;state().arch[1].ai.mid='prestige';state().youScore=40;
state().phase='experts';state().investmentCards=[{region:0,value:4}];vm.runInContext('render()',context);
assert.match(ids.app.innerHTML,/Ida Imeskäya/);assert.match(ids.app.innerHTML,/Katrina Rakovic/);
for(let i=0;i<3;i++){set('expertCat'+i,i===0?'arch-europe':'None');set('expertCost'+i,i===0?4:'');}
click('expert-plan');assert.match(ids.app.innerHTML,/Recruit Expert 1: Ida/);assert.doesNotMatch(ids.app.innerHTML,/2 deployed \+ 1 projected/);click('panel',{panel:'help'});assert.match(ids.app.innerHTML,/2 deployed \+ 1 projected in Europe = 6 VP; net \+2/);click('close-panel');
set('expertCost0',5);assert.throws(()=>click('expert-buy'),/Evaluate the changed display/);set('expertCost0',4);
click('expert-buy');assert.equal(state().aiExperts[0].category,'arch-europe');assert.equal(state().phase,'market');assert.match(ids.app.innerHTML,/Expert recruited/);
click('undo');assert.equal(state().phase,'experts');assert.equal(state().aiExperts.length,0);click('expert-buy');
state().aiExperts.push({category:'market-discount'},{category:'market-prestige'});
state().aiPrestige=10;state().investmentCards=[];state().youScore=46;rig(0,0);selectMarket(5);
assert.equal(state().marketReceipt.cost,4);assert.equal(state().marketReceipt.expertPrestige,1);assert.equal(state().aiPrestige,7);assert.doesNotMatch(ids.app.innerHTML,/Prestige \(masterpiece\)/);
assert.match(ids.app.innerHTML,/Gareth Mc Dubs/);assert.equal(JSON.parse(storage['museum-tabletop-v1']).state.aiExperts.length,3);
state().finished=true;state().arch[1].ai.final='vp';state().arch[1].ai.order=1;vm.runInContext('render()',context);
assert.match(ids.app.innerHTML,/Regional Expert VP: 6/);
set('collectionVP',0);set('otherVP',0);set('yourFinal',70);click('score-final');
assert.equal(state().finalScore.total,state().aiScore+state().aiPrestige+19+6);
console.log('Passed named Expert UI, unchanged offers validation, purchase receipt, undo, market discount and Prestige, and final scoring.');

// Every spending permutation controls the real phase order, not just the label.
for(let order=0;order<6;order++){
 startRival('advanced',true,true);state().enhanced=true;state().aiPrestige=0;state().investmentCards=[];
 const action=rig(0,0),pid=rigPriority(order),beforeAction=state().deck.length,beforePriority=state().priorityDeck.length;
 click('next');assert.equal(state().current,action);assert.equal(state().priorityCurrent,pid);
 assert.equal(state().deck.length,beforeAction-1);assert.equal(state().priorityDeck.length,beforePriority-1);
 assert.match(ids.app.innerHTML,/Spending priorities:/);assert.match(ids.app.innerHTML,/Action card/);
 // Undo the joint draw and redraw the same two cards, without extra deck consumption.
 click('undo');assert.equal(state().phase,'explore');assert.equal(state().current,null);assert.equal(state().priorityCurrent,null);
 click('next');assert.equal(state().current,action);assert.equal(state().priorityCurrent,pid);
 for(const phase of E.priorityOrders[order]){
  assert.equal(state().phase,phase);assert.equal(state().current,action);assert.equal(state().priorityCurrent,pid);
  const snapshot=JSON.parse(storage['museum-tabletop-v1']).state;assert.equal(snapshot.priorityCurrent,pid);
  if(phase==='experts')noExperts();else click('next');
 }
 assert.equal(state().phase,'exhibit');assert.equal(state().deck.length,beforeAction-1);assert.equal(state().priorityDeck.length,beforePriority-1);
 finishRival();assert.equal(state().priorityCurrent,null);assert.equal(state().priorityDiscard.length,1);assert(E.validatePriorityDeck(state()));
}
console.log('Passed all six priority orders, joint draw and undo, persistence, one-pass purchases and discard.');

// Market first may spend from the entire available budget. The deployment then
// uses only what remains, and the following Expert respects the savings reserve.
startRival('advanced',true,true);state().enhanced=true;state().aiPrestige=4;state().aiHand=5;state().investmentCards=[{region:0,value:3}];
const marketFirstAction=rig(0,0);rigPriority(4);click('next');assert.equal(state().phase,'market');
assert.equal(E.investmentReserve(state()),0);
selectMarket(5);assert.equal(state().phase,'deploy');assert.equal(state().aiPrestige,2);assert.equal(state().aiHand,4);assert.equal(state().marketBought,true);
assert.match(ids.app.innerHTML,/Black Market purchase recorded/);assert.match(ids.app.innerHTML,/role="status"><strong>Do not deploy<\/strong>/);assert.equal(state().current,marketFirstAction);
click('undo');assert.equal(state().phase,'market');assert.equal(state().aiPrestige,4);assert.equal(state().aiHand,5);selectMarket(5);
click('next');assert.equal(state().phase,'experts');assert.equal(E.investmentReserve(state()),2);
for(let i=0;i<3;i++){set('expertCat'+i,i===0?'Roman':'None');set('expertCost'+i,i===0?2:'');}
click('expert-plan');assert.match(ids.app.innerHTML,/Do not recruit/);click('next');
assert.equal(state().phase,'exhibit');assert.equal(state().current,marketFirstAction);assert.equal(state().exhibited,0);
finishRival();
console.log('Passed market-first spending, payment, savings protection after expedition and no extra action draw.');

// Old v0.4.0 saves in the middle of a rival turn retain the old order.
startRival('advanced',true,true);state().enhanced=true;state().phase='market';state().aiPrestige=0;rig(0,0);
vm.runInContext('render()',context);assert.equal(state().priorityLegacy,true);assert.equal(state().priorityDeck.length,24);
assert.match(ids.app.innerHTML,/previous fixed order/);click('next');assert.equal(state().phase,'exhibit');assert.equal(state().priorityCurrent,null);
finishRival();assert.equal(state().priorityDeck.length,24);assert.equal(state().priorityDiscard.length,0);assert.equal(state().priorityLegacy,false);
console.log('Passed migration of an already-started rival purchase sequence without a retroactive draw.');

// Recruitment before expedition applies the new discount immediately.
startRival('advanced',true,true);state().enhanced=true;state().aiPrestige=5;state().aiHand=5;state().investmentCards=[{region:0,value:2}];
const expertFirstAction=rig(0,0);rigPriority(2);click('next');assert.equal(state().phase,'experts');
for(let i=0;i<3;i++){set('expertCat'+i,i===0?'arch-discount':'None');set('expertCost'+i,i===0?2:'');}
click('expert-plan');assert.match(ids.app.innerHTML,/Recruit Expert 1: Juliana Corbula/);click('expert-buy');
assert.equal(state().phase,'deploy');assert.equal(state().aiPrestige,5);assert.equal(E.proposeDeploy(state()).cost,3);assert.match(ids.app.innerHTML,/Expert recruited/);
click('deploy',{region:1,slot:'prestige'});assert.equal(state().phase,'market');assert.equal(state().aiPrestige,2);assert.equal(state().current,expertFirstAction);
click('next');finishRival();
console.log('Passed expert-first discount applied to the same turn’s expedition.');

// Inventory onboarding and acquisition use the same compact cascading form.
{
 set('enhanced','').checked=true;setup('advanced',true,true);
 assert.match(ids.app.innerHTML,/Register one starting object from each continent/);
 function enterCard(prefix,region,civ,domain,value){
  set(prefix+'Type','base');set(prefix+'Region',region);set(prefix+'Civ',civ);set(prefix+'Domain',domain);set(prefix+'Value',value);
 }
 for(const [region,civ] of [[0,'Mayan'],[1,'Roman'],[2,'Phoenician'],[3,'Japanese']]){
  enterCard('inv',region,civ,'Culture',3);click('inventory-add');
 }
 assert.match(ids.app.innerHTML,/4 of 4 entered/);click('inventory-finish');
 assert.equal(state().aiHand,4);assert(E.validateInventory(state()));assert.equal(state().aiScore,0);
 enterCard('take',1,'Roman','Architecture',5);click('take');
 assert.equal(state().aiHand,5);assert.equal(state().inventory.aiHand.at(-1).value,5);
 assert.equal(state().youPrestige,1);assert(E.validateInventory(state()));assert.equal(JSON.parse(storage['museum-tabletop-v1']).state.inventory.aiHand.length,5);
 click('undo');assert.equal(state().aiHand,4);
 set('enhanced','').checked=false;startRival('advanced',true,true);
 state().enhanced=true;state().aiScore=9;state().aiPrestige=4;vm.runInContext('render()',context);
 click('panel',{panel:'inventory'});click('inventory-start');assert.match(ids.app.innerHTML,/Registration does not change VP or Prestige/);
 set('inventoryZone','aiHand');enterCard('inv',1,'Roman','Architecture',5);click('inventory-add');
 set('inventoryZone','aiMuseum');enterCard('inv',1,'Roman','Culture',2);click('inventory-add');
 click('inventory-finish');assert.equal(state().aiScore,9);assert.equal(state().aiPrestige,4);assert.equal(state().aiMuseum,1);assert.equal(state().aiHand,1);
 assert(E.validateInventory(state()));state().phase='exhibit';rig(2);E.draw(state());vm.runInContext('render()',context);
 assert.match(ids.app.innerHTML,/Roman · Architecture · 5/);click('tracked-exhibit',{id:state().inventory.aiHand[0].id});
 assert.equal(state().aiScore,14);assert.equal(state().aiPrestige,5);assert.equal(state().aiHand,0);assert.equal(state().aiMuseum,2);
 assert.match(ids.app.innerHTML,/Exhibition 1 of 2 recorded/);assert(E.validateInventory(state()));click('undo');assert.equal(state().aiHand,1);
 console.log('Passed shared inventory form, starting registration, exact exploration, local save, migrated game scoring, exhibition receipt and undo.');
}

{
 set('enhanced','').checked=true;setup('advanced',true,true);
 const fields=(prefix,region,civ,domain,value,type='base')=>{
  set(prefix+'Type',type);set(prefix+'Region',region);set(prefix+'Civ',civ);set(prefix+'Domain',domain);set(prefix+'Value',value);
 };
 fields('inv',0,'Mayan','Culture',2);click('inventory-add');
 const id=state().inventoryDraft.aiHand[0].id;
 assert.match(ids.app.innerHTML,/data-action="inventory-edit"/);assert.match(ids.app.innerHTML,/data-action="inventory-remove"/);
 click('inventory-edit',{zone:'aiHand',id});
 assert.match(ids.app.innerHTML,/id="editValue" type="hidden" value="2"/);
 assert.match(ids.app.innerHTML,/value="Mayan" selected/);
 fields('edit',0,'Mayan','Theology',5);click('inventory-save-edit',{zone:'aiHand',id});
 assert.equal(state().inventoryDraft.aiHand[0].id,id);assert.equal(state().inventoryDraft.aiHand[0].domain,'Theology');assert.equal(state().inventoryDraft.aiHand[0].value,5);
 click('inventory-edit',{zone:'aiHand',id});click('inventory-cancel-edit');assert.equal(state().inventoryDraft.aiHand[0].value,5);
 click('inventory-remove',{zone:'aiHand',id});assert.equal(state().inventoryDraft.aiHand.length,0);
 for(const [region,civ] of [[0,'Mayan'],[1,'Roman'],[2,'Phoenician'],[3,'Japanese']]){fields('inv',region,civ,'Culture',3);click('inventory-add');}
 click('inventory-finish');state().aiScore=19;state().aiPrestige=2;
 click('panel',{panel:'inventory'});const target=state().inventory.aiHand[0].id;click('inventory-edit',{zone:'aiHand',id:target});
 assert.match(ids.app.innerHTML,/id="editZone"/);
 fields('edit',0,'Mayan','',4,'market-civ');set('editZone','aiMuseum');click('inventory-save-edit',{zone:'aiHand',id:target});
 assert.equal(state().inventory.aiMuseum[0].id,target);assert.equal(state().aiMarketExhibited,1);assert.equal(state().aiHand,3);assert.equal(state().aiScore,19);assert.equal(state().aiPrestige,2);
 assert.equal(JSON.parse(storage['museum-tabletop-v1']).state.inventory.aiMuseum[0].value,4);
 click('inventory-remove',{zone:'aiMuseum',id:target});assert.equal(state().aiMuseum,0);assert.equal(state().aiMarketExhibited,0);
 click('undo');assert.equal(state().aiMuseum,1);assert.equal(state().inventory.aiMuseum[0].id,target);assert.equal(state().aiScore,19);
 assert(E.validateInventory(state()));console.log('Passed direct card edit, prefilled fields, cancel, remove, location correction, autosave and undo.');
}

{
 set('enhanced','').checked=false;startRival('advanced',true,false);state().enhanced=true;state().aiPrestige=4;state().investmentCards=[];rig(2);rigPriority(0);
 click('next');assert.equal(state().phase,'deploy');assert.match(ids.app.innerHTML,/role="status"><strong>Deploy<\/strong>/);assert.doesNotMatch(ids.app.innerHTML,/not on deployment/);click('panel',{panel:'help'});assert.match(ids.app.innerHTML,/not on deployment/);click('close-panel');
 click('deploy',{region:1,slot:'prestige'});assert.equal(state().aiPrestige,0);assert.match(ids.app.innerHTML,/Expedition recorded/);assert.match(ids.app.innerHTML,/not on deployment/);assert.match(ids.app.innerHTML,/Rival Prestige: 4 → 0/);
 state().active='ai';state().phase='explore';state().exploreDone=false;state().exploreReceipt=null;vm.runInContext('render()',context);
 set('takeRegion',1);click('take');assert.equal(state().aiPrestige,1);assert.match(ids.app.innerHTML,/\+1 Prestige from Europe specialization/);assert.match(ids.app.innerHTML,/Rival Prestige: 0 → 1/);
 assert.equal(JSON.parse(storage['museum-tabletop-v1']).state.aiPrestige,1);click('undo');assert.equal(state().aiPrestige,0);
 state().active='you';state().phase='explore';state().exploreDone=false;vm.runInContext('render()',context);set('takeRegion',1);click('take');assert.equal(state().aiPrestige,0);assert.doesNotMatch(ids.app.innerHTML,/\+1 Prestige from Europe specialization/);
 console.log('Passed visible deployment and exploration Prestige receipts, saved reward, Undo and no reward on human turn.');
}

// Common Pool completion label follows successful purchases and not offers alone.
{
 set('enhanced','').checked=false;startRival('advanced',false,false);state().enhanced=true;
 E.beginInventory(state());E.draftCard(state(),'aiHand',{civ:'Mayan',domain:'Culture',value:2});E.finishInventory(state());
 state().phase='pool';rig(0,0);E.draw(state());state().aiPrestige=2;vm.runInContext('render()',context);
 assert.match(ids.app.innerHTML,/No purchases to make/);assert.doesNotMatch(ids.app.innerHTML,/All purchases resolved/);
 function offer(region,civ,domain,value){
  set('poolObjectType','base');set('poolObjectRegion',region);set('poolObjectCiv',civ);set('poolObjectDomain',domain);set('poolObjectValue',value);click('external-pool-plan');
 }
 offer(0,'Mayan','Culture',2);assert.match(ids.app.innerHTML,/Not relevant or affordable/);assert.match(ids.app.innerHTML,/No purchases to make/);
 offer(1,'Roman','Architecture',2);assert.match(ids.app.innerHTML,/Purchase and exhibit/);assert.match(ids.app.innerHTML,/No purchases to make/);
 click('external-pool-buy');assert.match(ids.app.innerHTML,/All purchases resolved/);assert.doesNotMatch(ids.app.innerHTML,/No purchases to make/);
 click('undo');assert.match(ids.app.innerHTML,/No purchases to make/);
 const own=E.addObject(state(),'aiPool',{civ:'Roman',domain:'Culture',value:2});vm.runInContext('render()',context);
 click('own-pool-buy',{id:own.id});assert.match(ids.app.innerHTML,/All purchases resolved/);
 console.log('Passed contextual Common Pool completion label for no purchase, rejected and evaluated offers, successful purchase, own-pool exchange and undo.');
}

{
 set('enhanced','').checked=false;startRival('advanced',false,false);state().enhanced=true;state().aiPrestige=3;rig(0,0);click('next');
 assert.equal(state().phase,'experts');assert.match(ids.app.innerHTML,/data-panel="headline"/);
 for(let i=0;i<3;i++){set('expertCat'+i,i===0?'Roman':'None');set('expertCost'+i,i===0?4:'');}
 click('expert-plan');assert.match(ids.app.innerHTML,/Do not recruit/);
 click('panel',{panel:'headline'});assert.match(ids.app.innerHTML,/A School at the Museum/);set('currentHead','expert-discount');click('headline-apply');
 assert.equal(state().headline,'expert-discount');assert.match(ids.app.innerHTML,/Printed cost 4 → 3 after Headline/);
 assert.equal(state().expertOffers[0].cost,4);
 for(let i=0;i<3;i++){set('expertCat'+i,i===0?'Roman':'None');set('expertCost'+i,i===0?4:'');}
 click('expert-buy');assert.equal(state().aiPrestige,0);assert.equal(state().aiExperts.at(-1).cost,3);assert.match(ids.app.innerHTML,/Printed cost 4 → 3 after Headline/);
 assert.equal(JSON.parse(storage['museum-tabletop-v1']).state.headline,'expert-discount');click('undo');assert.equal(state().aiPrestige,3);
 click('panel',{panel:'headline'});set('currentHead','expert-surcharge');click('headline-apply');assert.equal(state().headline,'expert-surcharge');assert.match(ids.app.innerHTML,/Do not recruit/);assert.doesNotMatch(ids.app.innerHTML,/Printed cost 4 → 5 after Headline/);click('panel',{panel:'help'});assert.match(ids.app.innerHTML,/Printed cost 4 → 5 after Headline/);click('close-panel');
 click('panel',{panel:'headline'});set('currentHead','none');click('headline-apply');assert.equal(state().headline,'none');assert.doesNotMatch(ids.app.innerHTML,/Printed cost 4 → 5 after Headline/);
 console.log('Passed Headline panel, immediate reevaluation from printed cost, discounted recruitment receipt, persistence, undo and replacement.');
}

// Registered-inventory Black Market requires evaluation before recording a purchase.
{
 set('enhanced','').checked=false;startRival('advanced',true,true);state().enhanced=true;state().aiPrestige=6;state().arch[1].ai.mid='prestige';
 E.beginInventory(state());E.finishInventory(state());rig(0,0);rigPriority(4);click('next');assert.equal(state().phase,'market');
 function candidate(category='dom:Warfare',value=5,position=0){set('marketVal',value);set('marketPosition',position);set('marketCategory',category);}
 candidate();assert.throws(()=>click('buy-market'),/Evaluate the changed market object first/);
 click('market-plan');assert.match(ids.app.innerHTML,/role="status"><strong>Skip<\/strong><\/div>/);assert.doesNotMatch(ids.app.innerHTML,/Preserve the expedition strategy|Strategic score/);assert.equal(state().aiPrestige,6);assert.equal(state().aiMuseum,0);assert.equal(state().marketBought,false);
 E.addObject(state(),'aiMuseum',{civ:'Japanese',domain:'Warfare',value:2});E.addObject(state(),'aiMuseum',{civ:'Greek',domain:'Warfare',value:2});
 candidate();click('market-plan');assert.match(ids.app.innerHTML,/role="status"><strong>Purchase<\/strong><p><strong>Payment:<\/strong> 5 Prestige/);assert.doesNotMatch(ids.app.innerHTML,/Strategic score|collection VP|expedition risk/);
 assert.equal(state().aiPrestige,6);candidate('dom:Warfare',4);assert.throws(()=>click('buy-market'),/Evaluate the changed market object first/);candidate();
 click('buy-market');assert.equal(state().phase,'deploy');assert.equal(state().aiPrestige,1);assert.equal(state().aiScore,5);assert.equal(state().aiMuseum,3);assert.equal(state().aiMarketExhibited,1);assert.match(ids.app.innerHTML,/Black Market purchase recorded/);assert.doesNotMatch(ids.app.innerHTML,/Prestige \(masterpiece\)/);
 assert.equal(JSON.parse(storage['museum-tabletop-v1']).state.marketReceipt.collectionVP,5);
 click('undo');assert.equal(state().phase,'market');assert.equal(state().aiPrestige,6);assert.equal(state().aiMuseum,2);assert.match(ids.app.innerHTML,/role="status"><strong>Purchase<\/strong>/);
 const mixed=vm.runInContext("marketPaymentText({cards:[{id:1,civ:'Mayan',domain:'Culture',value:3}],prestige:2})",context);assert.equal(mixed,'Mayan · Culture · 3 + 2 Prestige');assert.equal(vm.runInContext("marketPaymentText({cards:[],prestige:0})",context),'Free');
 console.log('Passed concise market decision, exact payment, stale offer rejection, confirmation, saved receipt and undo.');
}

// The new reference narrows the domain dropdown without re-entering old saves.
{
 const form=vm.runInContext("cardForm('example',{card:{civ:'Mayan',region:0,domain:'Architecture',value:2}})",context);
 const select=form.match(/<select id="exampleDomain"[^>]*>(.*?)<\/select>/)[1];
 assert.match(select,/Architecture/);assert.match(select,/Agriculture/);assert.match(select,/Theology/);
 assert.doesNotMatch(select,/Culture|Warfare|Navigation/);
 const legacy=vm.runInContext("cardForm('example',{card:{civ:'Mayan',region:0,domain:'Culture',value:2}})",context);
 assert.match(legacy,/value="Culture" selected/);
 const market=vm.runInContext("cardForm('example',{market:true,card:{market:true,civ:null,domain:'Culture',value:2}})",context);
 assert.match(market,/value="Warfare"/);assert.match(market,/value="Culture" selected/);
 console.log('Passed corrected civilization-domain options, legacy edit compatibility and all Black Market domain options.');
}

// Expedition decisions must show an unambiguous action, not an unaffordable target.
{
 set('enhanced','').checked=false;startRival('advanced',true,false);const g=state();g.enhanced=true;g.aiPrestige=5;
 E.beginInventory(g);E.finishInventory(g);g.arch[1].ai.mid='prestige';g.arch[2].ai.entry=true;g.aiScore=36;g.youScore=36;
 rig(2,1);rigPriority(0);click('next');
 assert.equal(state().phase,'deploy');const waitHtml=ids.app.innerHTML;
 assert.match(waitHtml,/id="deploymentDecision" class="callout warn" role="status"><strong>Do not deploy<\/strong>/);
 assert.doesNotMatch(waitHtml,/Recommended placement|Saving for this placement|total cost|spendable incl|data-action="deploy"/);
 click('panel',{panel:'help'});assert.match(ids.app.innerHTML,/Saving for: Europe/);click('close-panel');
 state().aiPrestige=6;vm.runInContext('render()',context);
 const goHtml=ids.app.innerHTML;assert.match(goHtml,/id="deploymentDecision" class="callout" role="status"><strong>Deploy<\/strong><p>Europe · Final \+3 Prestige<\/p><p><strong>Payment:<\/strong> 6 Prestige/);
 assert.doesNotMatch(goHtml,/Recommended placement|total cost|spendable incl|Skip planned investment/);
 click('deploy',{region:1,slot:'cash'});assert.equal(state().aiPrestige,3);assert.match(ids.app.innerHTML,/Expedition recorded/);
 click('undo');assert.equal(state().phase,'deploy');assert.equal(state().aiPrestige,6);assert.match(ids.app.innerHTML,/Payment:<\/strong> 6 Prestige/);
 console.log('Passed concise deploy/wait decision, hidden strategy details, exact payment, confirmation and undo.');
}

// All collection Experts are selectable, including off-priority Theology.
{
 set('enhanced','').checked=false;startRival('advanced',false,false);
 const g=state();g.enhanced=true;g.aiPrestige=4;
 E.beginInventory(g);E.finishInventory(g);
 for(const civ of ['Mayan','Celtic'])E.addObject(g,'aiMuseum',{civ,domain:'Theology',value:2});
 E.addObject(g,'aiPool',{civ:'Japanese',domain:'Theology',value:2});
 rig(0,0);rigPriority(2);click('next');assert.equal(state().phase,'experts');
 const select=ids.app.innerHTML.match(/<select id="expertCat0"[^>]*>(.*?)<\/select>/)[1];
 for(const category of [...E.rivals.map(r=>r.name),...E.domains])assert(select.includes('value="'+category+'"'),category);
 for(let i=0;i<3;i++){set('expertCat'+i,i===0?'Theology':'None');set('expertCost'+i,i===0?4:'');}
 click('expert-plan');assert.match(ids.app.innerHTML,/Recruit Expert 1: Theology/);
 assert.match(ids.app.innerHTML,/Payment:<\/strong> 4 Prestige/);
 click('expert-buy');assert.equal(state().aiPrestige,0);assert.equal(E.collectionSize(state(),'Theology'),3);
 assert.equal(E.collectionEstimate(state()).total,5);assert.equal(state().aiPool,1);
 assert.equal(JSON.parse(storage['museum-tabletop-v1']).state.aiExperts.at(-1).category,'Theology');
 click('undo');assert.equal(state().aiPrestige,4);assert.equal(E.collectionSize(state(),'Theology'),2);
 console.log('Passed all collection Expert options, concise off-priority recruitment, payment, saved collection scoring and undo.');
}
