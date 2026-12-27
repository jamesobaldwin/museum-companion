const E=require('../docs/engine.js');const assert=require('node:assert/strict');
assert.equal(E.rivals.length,12);assert.equal(E.actions.length,17);
assert.deepEqual([0,1,2,3,4].map(v=>E.actions.filter(c=>c.exhibit===v).length),[3,4,6,3,1]);
assert.deepEqual([0,1,2,3,4].map(v=>E.actions.filter(c=>c.exhibit===v&&c.discard).length),[1,1,5,1,0]);
for(const mode of ['normal','advanced'])for(const arch of [false,true])for(const market of [false,true]){
const s=E.newGame({mode,arch,market,rival:0,difficulty:'standard',home:2});assert(E.validateDeck(s));let drawn=new Set();
for(let i=0;i<17;i++){let a=E.draw(s);assert(!drawn.has(a.id));drawn.add(a.id);assert(E.validateDeck(s));E.discardCurrent(s);assert(E.validateDeck(s))}
assert.equal(s.deck.length,0);E.draw(s);assert.equal(s.deck.length,16);assert(E.validateDeck(s));E.discardCurrent(s);assert(E.validateDeck(s));
}
let s=E.newGame({mode:'advanced',arch:true,market:true,rival:0,difficulty:'standard',home:2});assert.equal(E.access(s,0).legal,false);assert(E.access(s,1).legal);assert(!E.access(s,2).legal);s.aiPrestige=12;assert.equal(E.access(s,2).cost,1);
let r=E.rankCandidates(s,[{civ:'Roman',domain:'Culture',region:1,value:2},{civ:'Greek',domain:'Architecture',region:1,value:5},{civ:'Egyptian',domain:'Warfare',region:2,value:5}]);assert.equal(r[0].civ,'Roman');
E.placeAgent(s,1,'prestige');assert.equal(s.aiPrestige,8);assert(!E.legalDeploy(s,1,'access'));s.deployDone=false;E.placeAgent(s,1,'vp');assert.equal(s.aiPrestige,2);assert.equal(E.archBonus(s,'ai'),19);
E.placeAgent(s,1,'entry','you');assert(!E.legalDeploy(s,1,'prestige','you'));E.placeAgent(s,1,'access','you');E.placeAgent(s,1,'cash','you');assert.equal(E.archBonus(s,'you'),7);assert.equal(E.tokensUsed(s,'ai'),4);
assert.deepEqual([0,1,2,3,4,5].map(i=>E.marketCost(5,i)),[5,5,4,4,3,3]);assert.equal(E.marketPenalty(1,1,[5]),0);assert.equal(E.marketPenalty(1,2,[5]),8);
assert.equal(E.makeDeck('easy').length,16);assert.equal(E.makeDeck('hard').length,11);
console.log('Passed: 12 profiles, exact 17-action distribution, all 8 configurations, 17 draws + recycle, access, rival priority, occupied spaces, network scoring, market cost and penalties.');

// An off-priority Market object must complete or extend a scoring collection.
const phoenician=E.rivals.find(r=>r.name==='Phoenician');
assert.equal(E.marketEligibility(phoenician,'Mayan','None',0),null);
assert.equal(E.marketEligibility(phoenician,'Mayan','None',1),null);
assert.equal(E.marketEligibility(phoenician,'Mayan','None',2),'collection');
assert.equal(E.marketEligibility(phoenician,'Mayan','None',3),'collection');
assert.equal(E.marketEligibility(phoenician,'Phoenician','None',0),'priority');
assert.equal(E.marketEligibility(phoenician,'None','Theology',0),'priority');
assert.equal(E.marketEligibility(phoenician,'None','Warfare',2),'collection');
assert.equal(E.marketEligibility(phoenician,'None','None',2),null);
assert.equal(E.marketEligibility(phoenician,'Mayan','Theology',2),null);
console.log('Passed Black Market collection eligibility checks.');

// Common Pool payments: access fee AND price shortfall transfer to the owner.
const trade=E.newGame({mode:'advanced',arch:false,market:false,rival:4,difficulty:'standard'});
trade.active='ai';trade.phase='pool';trade.aiPrestige=2;trade.aiHand=3;
const receipt=E.buyFromPool(trade,'you',5,2,4);
assert.deepEqual(receipt,{number:1,from:'you',value:5,cards:2,covered:4,fee:1,extra:1,cost:2});
assert.equal(trade.youPrestige,2);assert.equal(trade.aiPrestige,1);assert.equal(trade.aiScore,5);assert.equal(trade.aiHand,1);
assert.throws(()=>E.buyFromPool(trade,'you',2,0,0),/Not enough Prestige/);
assert.equal(trade.lastPoolReceipt.number,1);
trade.aiPool=1;const own=E.buyFromPool(trade,'ai',2,1,2);assert.equal(own.number,2);assert.equal(trade.youPrestige,2);assert.equal(trade.aiPrestige,1);assert.equal(trade.aiScore,7);
delete trade.poolPurchaseCount;trade.logs=['R1 · Common Pool purchase value 5','R1 · Common Pool purchase value 2'];trade.aiPrestige=4;
assert.equal(E.buyFromPool(trade,'you',3,0,0).number,3);assert.equal(trade.youPrestige,6);assert.equal(trade.aiPrestige,0);
console.log('Passed Common Pool payment, Prestige transfer, Masterpiece and old-save accounting.');

// Strategic mode commits to the home network, not the cheapest legal entry.
let smart=E.newGame({mode:'advanced',arch:true,market:true,enhanced:true,rival:4,difficulty:'standard',home:3});
smart.aiPrestige=2;assert.deepEqual(E.archTarget(smart),{region:2,slot:'prestige',cost:4});assert.equal(E.proposeDeploy(smart),null);
assert.equal(E.investmentReserve(smart),2);
smart.aiHand=5;smart.investmentCards=[{region:1,value:2},{region:3,value:2}];
let planned=E.proposeDeploy(smart);assert.equal(planned.payment.prestige,0);assert.equal(planned.payment.cards.length,2);
E.placeAgent(smart,2,'prestige');assert.equal(smart.aiPrestige,2);assert.equal(smart.aiHand,3);assert.equal(smart.arch[2].ai.mid,'prestige');
smart.deployDone=false;smart.aiPrestige=5;assert.equal(E.archTarget(smart).slot,'cash');assert.equal(E.proposeDeploy(smart),null);
smart.aiPrestige=6;E.placeAgent(smart,2,'cash');assert.equal(smart.aiPrestige,3);assert.equal(E.archBonus(smart,'ai'),15);
smart.deployDone=false;assert.equal(E.archTarget(smart),null);smart.regionPicks[3]=1;assert.equal(E.archTarget(smart),null);
smart.regionPicks[3]=2;assert.deepEqual(E.archTarget(smart),{region:3,slot:'entry',cost:2});E.placeAgent(smart,3,'entry');assert.equal(E.tokensUsed(smart,'ai'),5);
smart.deployDone=false;smart.youScore=36;smart.aiPrestige=10;E.placeAgent(smart,3,'prestige');smart.deployDone=false;assert.equal(E.archTarget(smart).slot,'vp');
E.placeAgent(smart,3,'vp');assert.equal(E.archBonus(smart,'ai'),34);assert.equal(E.tokensUsed(smart,'ai'),8);smart.regionPicks[0]=5;assert.equal(E.archTarget(smart),null);
let contested=E.newGame({mode:'advanced',arch:true,enhanced:true,rival:4,difficulty:'standard',home:2});contested.arch[2].you.mid='prestige';contested.aiPrestige=10;assert.equal(E.archTarget(contested).slot,'access');contested.headline='no-deploy';assert.equal(E.proposeDeploy(contested),null);
let pay=E.newGame({mode:'advanced',enhanced:true,rival:4,difficulty:'standard'});
pay.aiHand=4;pay.aiPrestige=3;pay.investmentCards=[{region:1,value:1},{region:3,value:2},{region:0,value:5}];
assert.equal(E.investmentPlan(pay,6,3).prestige,0);assert.deepEqual(E.investmentPlan(pay,6,3).cards.map(x=>x.value),[1,5]);
pay.aiHand=2;assert.equal(E.investmentPlan(pay,4),null);assert.equal(E.investmentPlan(pay,3).cards.length,0);
pay.aiHand=4;assert.equal(E.expertPlan(pay,[{category:'Agriculture',cost:2},{category:'Phoenician',cost:4},{category:'Culture',cost:1}]).category,'Phoenician');
console.log('Passed strategic network commitment, saving, specialization, expansion demand, token limits, payment optimization and Expert ranking.');

// The new object-count ledger records both directions of Common Pool transfers.
let ledger=E.newGame({mode:'advanced',arch:true,rival:4,difficulty:'standard',home:1});
ledger.phase='player';ledger.aiPool=2;ledger.youPrestige=4;
let purchase=E.playerPoolPurchase(ledger,5,[2,1]);
assert.equal(purchase.cost,3);assert.equal(ledger.aiPool,3);assert.equal(ledger.aiPrestige,3);assert.equal(ledger.youPrestige,2);assert.equal(ledger.youScore,5);assert.equal(ledger.aiHand,4);
E.moveObjects(ledger,'external','aiHand',2);assert.equal(ledger.aiHand,6);
E.moveObjects(ledger,'aiHand','aiPool',2);assert.equal(ledger.aiPool,5);assert.equal(ledger.aiHand,4);
assert.throws(()=>E.moveObjects(ledger,'aiHand','aiPool',5),/Not enough cards/);
ledger.active='ai';ledger.phase='pool';E.buyFromPool(ledger,'ai',2,1,2);assert.equal(ledger.aiPool,5);assert.equal(ledger.aiMuseum,1);
E.buyFromPool(ledger,'you',2,1,2);assert.equal(ledger.aiPool,5);assert.equal(ledger.aiMuseum,2);
delete ledger.aiPool;delete ledger.aiMuseum;E.buyFromPool(ledger,'ai',1,1,1);assert.equal(ledger.aiPool,undefined);assert.equal(ledger.aiMuseum,undefined);
ledger.active='you';ledger.phase='explore';let prestige=ledger.aiPrestige;E.playerBorrow(ledger);assert.equal(ledger.aiPrestige,prestige+1);assert.throws(()=>E.playerBorrow(ledger),/No unrecorded/);
console.log('Passed two-way Common Pool transfers, card counts, unusual movements, borrowing and legacy unknown counts.');

let batch=E.newGame({mode:'advanced',rival:4,difficulty:'standard'});batch.phase='player';batch.aiPool=3;batch.youPrestige=5;
let batchReceipt=E.playerPoolPurchase(batch,[5,2],[5]);assert.equal(batchReceipt.fee,2);assert.equal(batchReceipt.cost,4);assert.equal(batch.aiPool,2);assert.equal(batch.youScore,7);assert.equal(batch.youPrestige,2);assert.equal(batch.aiPrestige,4);
console.log('Passed bundled human Common Pool payment and per-object fees.');

// Expansion Experts: simulate purchases before committing to future deployments.
function regionalGame(score=10,prestige=6){
 const g=E.newGame({mode:'advanced',enhanced:true,arch:true,market:true,rival:0,home:2,difficulty:'standard'});
 g.aiScore=score;g.aiPrestige=prestige;g.aiHand=4;g.investmentCards=[{region:0,value:4}];g.arch[1].ai.mid='prestige';g.active='ai';g.phase='experts';
 return g;
}
const ida=[{category:'arch-europe',cost:4}];
let exp=regionalGame();const unchanged=JSON.stringify(exp);
let candidate=E.expertPlan(exp,ida);
assert.equal(candidate.current,2);assert.equal(candidate.planned,1);assert.equal(candidate.net,2);
assert.equal(JSON.stringify(exp),unchanged,'Forecast must not mutate current state');
exp=regionalGame(46);assert.equal(E.expertPlan(exp,ida),null,'Two deployments at endgame are a wash');
exp.arch[1].ai.final='vp';exp.arch[1].ai.order=1;
assert.equal(E.expertPlan(exp,ida).net,2,'Three deployed archaeologists already profitable');
exp=regionalGame(42,2);
assert.equal(E.expeditionForecast(exp).counts[1],1);
assert.equal(E.expertPlan(exp,ida),null,'Spending the payment card would sacrifice a planned deployment');
assert.match(E.expertEvaluation(exp,ida)[0].reason,/compromise/);
exp=regionalGame();exp.arch[0].ai={entry:true,mid:'prestige',final:'cash',order:1};exp.arch[2].ai={entry:true,mid:'prestige',final:null,order:0};exp.arch[3].ai.entry=true;
assert.equal(E.tokensUsed(exp,'ai'),9);assert.equal(E.expertPlan(exp,ida),null,'Cannot project a two-marker final placement');
exp=regionalGame();exp.archEnabled=false;assert.equal(E.expertPlan(exp,ida),null);
exp=regionalGame();exp.finalRound='ai';assert.equal(E.expertPlan(exp,ida),null);
exp=regionalGame();exp.aiExperts=[{category:'arch-europe',cost:4}];assert.equal(E.expertPlan(exp,ida),null,'Unique Expert already recruited');
assert.equal(E.expertBonus(exp),4);
exp.arch[1].ai.final='cash';exp.arch[1].ai.order=1;
assert.equal(E.expertBonus(exp),6,'Control bonus marker is not a deployment space');
assert.equal(E.archBonus(exp,'ai'),15);
exp=regionalGame();exp.aiExperts=[{category:'arch-discount'},{category:'arch-prestige'}];exp.aiPrestige=8;exp.investmentCards=[];
assert.equal(E.deployPrice(exp,'cash'),5);
exp.headline='extra-cost';assert.equal(E.deployPrice(exp,'cash'),6);
exp.headline='rebate';assert.equal(E.proposeDeploy(exp).cost,5);E.placeAgent(exp,1,'cash');
assert.equal(exp.aiPrestige,8-5+3+1+1,'Final cash, Headline rebate and Expert reward stack once per deployment');
exp.aiExperts.push({category:'market-discount'},{category:'market-prestige'});
assert.equal(E.rivalMarketCost(exp,5,4),2);assert.equal(E.rivalMarketCost(exp,1,4),0);assert.equal(E.marketExpertReward(exp),1);
exp.enhanced=false;assert.equal(E.rivalMarketCost(exp,5,4),3);assert.equal(E.marketExpertReward(exp),0);assert.equal(E.deployPrice(exp,'cash'),6);
exp=regionalGame();exp.archEnabled=false;exp.marketEnabled=true;exp.aiPrestige=5;
assert.equal(E.expertPlan(exp,[{category:'Roman',cost:2},{category:'market-discount',cost:2}]).category,'market-discount');
exp.marketEnabled=false;assert.equal(E.expertPlan(exp,[{category:'market-discount',cost:2}]),null);
console.log('Passed expansion Expert profitability, forecast affordability, marker constraints, final round, duplicate recruitment, automatic scoring and economic effects.');

// Independent 24-card spending deck: four distinct cards per permutation.
const orderGame=E.newGame({mode:'advanced',enhanced:true,arch:true,market:true,rival:0,difficulty:'standard'});
assert.equal(orderGame.priorityDeck.length,24);assert(E.validatePriorityDeck(orderGame));
assert.equal(new Set(E.priorityOrders.map(o=>o.join(','))).size,6);
let priorityCounts=Array(6).fill(0),seenPriorities=new Set();
for(let i=0;i<24;i++){
 const pc=E.drawPriority(orderGame);assert(!seenPriorities.has(pc.id));seenPriorities.add(pc.id);priorityCounts[Math.floor(pc.id/4)]++;
 assert.deepEqual(E.investmentOrder(orderGame),pc.order);assert(E.validatePriorityDeck(orderGame));E.discardPriority(orderGame);
}
assert.deepEqual(priorityCounts,[4,4,4,4,4,4]);assert.equal(orderGame.priorityDeck.length,0);assert.equal(orderGame.priorityDiscard.length,24);
E.drawPriority(orderGame);assert.equal(orderGame.priorityDeck.length,23);assert.equal(orderGame.priorityDiscard.length,0);assert(E.validatePriorityDeck(orderGame));
assert.equal(orderGame.deck.length,17);assert.equal(orderGame.current,null,'Priority recycle must not affect Action deck');
orderGame.marketEnabled=false;assert(!E.investmentOrder(orderGame).includes('market'));orderGame.archEnabled=false;assert.deepEqual(E.investmentOrder(orderGame),['experts']);
const invalid=JSON.parse(JSON.stringify(orderGame));invalid.priorityDeck[0]=invalid.priorityDeck[1];assert(!E.validatePriorityDeck(invalid));
const unenhanced=E.newGame({mode:'normal',rival:0,difficulty:'standard'});assert.equal(unenhanced.priorityDeck,undefined);assert(E.validatePriorityDeck(unenhanced));
assert.throws(()=>E.drawPriority(unenhanced),/Strategic rival/);
// Priority position affects available budget; a regional Expert can count a legal
// deployment later this turn even when the final turn has no future forecast.
const budget=regionalGame(46,6);E.initPriorityDeck(budget);budget.finalRound='ai';budget.aiExperts=[];
const id=budget.priorityDeck.find(x=>Math.floor(x/4)===2);budget.priorityDeck=budget.priorityDeck.filter(x=>x!==id);budget.priorityCurrent=id;budget.phase='experts';
assert.equal(E.investmentReserve(budget),0);
const currentPlan=E.expertPlan(budget,ida);assert.equal(currentPlan.planned,1);assert.equal(currentPlan.net,2);
budget.phase='market';budget.finalRound=null;budget.youScore=10;budget.aiScore=10;assert.equal(E.investmentReserve(budget),6,'Reserve next expedition cost after deployment step');
console.log('Passed 24 independent priorities, all permutations, exhaustion and recycle, inactive categories, and current-turn Expert forecast.');

{
// The inventory is the single source of truth for all tracked card movements.
const trackedGame=E.newGame({mode:'advanced',enhanced:true,arch:true,market:true,rival:0,difficulty:'standard'});
const obj=(civ,domain,value)=>({civ,domain,value});
E.beginInventory(trackedGame,true);
E.draftCard(trackedGame,'aiHand',obj('Mayan','Theology',2));
assert.throws(()=>E.draftCard(trackedGame,'aiHand',obj('Mayan','Theology',1)),/each continent/);
for(const civ of ['Roman','Phoenician','Japanese'])E.draftCard(trackedGame,'aiHand',obj(civ,'Culture',3));
E.finishInventory(trackedGame);assert(E.validateInventory(trackedGame));assert.equal(trackedGame.aiHand,4);assert.equal(trackedGame.aiScore,0);
const imported=regionalGame(12,1);E.beginInventory(imported);
for(const c of [obj('Roman','Culture',4),obj('Roman','Architecture',4),obj('Mayan','Theology',5),obj('Japanese','Warfare',2),obj('Phoenician','Warfare',2),obj('Greek','Culture',1)])E.draftCard(imported,'aiHand',c);
E.finishInventory(imported);assert.equal(imported.aiScore,12);assert.equal(imported.aiPrestige,1);
const two=imported.deck.find(id=>E.actions[id].exhibit===2);imported.deck=imported.deck.filter(id=>id!==two);imported.current=two;
assert.equal(E.spendableTotal(imported),11);assert.equal(E.reservedDeployment(imported),6);
const reserved=E.exhibitPlan(imported).map(c=>c.id);
const purchase=E.purchasePlan(imported,4);assert(purchase);assert(purchase.cards.every(c=>!reserved.includes(c.id)));assert(E.expertPlan(imported,[{category:'Roman',cost:4}]));
E.applyInvestment(imported,purchase);assert(E.validateInventory(imported));assert.deepEqual(E.exhibitPlan(imported).map(c=>c.id),reserved);assert(E.investmentPlan(imported,6));assert.equal(imported.aiPool,purchase.cards.length);
imported.phase='exhibit';const beforeVP=imported.aiScore;const first=E.recordTrackedExhibit(imported,reserved[0]);assert.equal(imported.aiScore,beforeVP+first.value);assert(E.validateInventory(imported));
const cp=E.newGame({mode:'advanced',enhanced:true,market:true,rival:0,difficulty:'standard'});E.beginInventory(cp);
E.draftCard(cp,'aiHand',obj('Mayan','Theology',2));E.draftCard(cp,'aiMuseum',obj('Roman','Architecture',3));
E.draftCard(cp,'aiMuseum',obj('Greek','Architecture',3));E.draftCard(cp,'aiPool',obj('Roman','Culture',3));E.finishInventory(cp);
assert.equal(E.collectionSize(cp,'Architecture'),2);assert.equal(E.collectionSize(cp,'Architecture',[...cp.inventory.aiMuseum,{...obj('Greek','Architecture',3),id:99}]),2);
cp.active='ai';cp.phase='pool';cp.aiPrestige=2;const receipt=E.trackedPoolPurchase(cp,'you',obj('Roman','Architecture',2));assert.equal(receipt.paidCards.length,1);assert.equal(cp.aiPrestige,1);assert.equal(cp.youPrestige,1);assert.equal(cp.aiScore,2);assert.equal(cp.aiHand,0);assert(E.validateInventory(cp));
cp.active='you';cp.phase='player';cp.youPrestige=3;const poolId=cp.inventory.aiPool[0].id;E.playerTrackedPurchase(cp,[poolId],[obj('Mayan','Culture',2)]);assert.equal(cp.aiPool,1);assert.equal(cp.inventory.aiPool[0].civ,'Mayan');assert.equal(cp.youScore,3);assert.equal(cp.aiPrestige,3);assert(E.validateInventory(cp));assert.equal(E.collectionSize(cp,'Roman'),2);
E.addObject(cp,'aiMuseum',{civ:'Roman',domain:null,value:4,market:true});assert.equal(cp.aiMarketExhibited,1);assert.equal(E.collectionEstimate(cp).bonuses[0].qualifies,true);assert(E.validateInventory(cp));
console.log('Passed starting hand, migration, actual 18-value-plus-1 budget, protected exhibits, exact payments, both Common Pool directions, collection counting and Black Market identity.');
}

// Editing an already-entered card preserves its stable ID and does not score it again.
{
 const g=E.newGame({mode:'advanced',enhanced:true,market:true,rival:0,difficulty:'standard'});
 E.beginInventory(g,true);
 const a=E.draftCard(g,'aiHand',{civ:'Mayan',domain:'Culture',value:2});
 const b=E.draftCard(g,'aiHand',{civ:'Roman',domain:'Warfare',value:3});
 assert.throws(()=>E.editInventoryCard(g,'aiHand','aiHand',a.id,{civ:'Greek',domain:'Culture',value:2}),/each continent/);
 assert.equal(g.inventoryDraft.aiHand[0].civ,'Mayan');
 E.editInventoryCard(g,'aiHand','aiHand',a.id,{civ:'Mayan',domain:'Theology',value:5});
 assert.equal(g.inventoryDraft.aiHand[0].id,a.id);assert.equal(g.inventoryDraft.aiHand[0].value,5);
 E.removeInventoryCard(g,'aiHand',b.id);assert.equal(g.inventoryDraft.aiHand.length,1);assert(E.validateInventory(g));
 for(const civ of ['Roman','Phoenician','Japanese'])E.draftCard(g,'aiHand',{civ,domain:'Culture',value:3});
 E.finishInventory(g);g.aiScore=12;g.aiPrestige=3;
 E.editInventoryCard(g,'aiHand','aiMuseum',a.id,{civ:'Roman',domain:null,market:true,value:4});
 assert.equal(g.inventory.aiMuseum[0].id,a.id);assert.equal(g.aiHand,3);assert.equal(g.aiMuseum,1);assert.equal(g.aiMarketExhibited,1);assert.equal(g.aiScore,12);assert.equal(g.aiPrestige,3);assert(E.validateInventory(g));
 E.removeInventoryCard(g,'aiMuseum',a.id);assert.equal(g.aiMuseum,0);assert.equal(g.aiMarketExhibited,0);assert.equal(g.aiScore,12);assert.equal(g.aiPrestige,3);assert(E.validateInventory(g));
 console.log('Passed inventory corrections in draft and active play, stable ID, location, market ledger and unaffected scores.');
}

// Archaeologists: the middle Prestige specialization is not an immediate rebate.
{
 const g=E.newGame({mode:'advanced',enhanced:true,arch:true,rival:0,difficulty:'standard'});
 E.beginInventory(g);for(const [civ,domain,value] of [['Roman','Architecture',5],['Roman','Warfare',3],['Mayan','Culture',4],['Japanese','Theology',1]])E.draftCard(g,'aiHand',{civ,domain,value});
 E.finishInventory(g);g.active='ai';g.phase='deploy';g.aiPrestige=0;
 const receipt=E.placeAgent(g,1,'prestige');assert.equal(receipt.rewards.specialization,1);assert.equal(receipt.rewards.cashPrestige,0);assert.equal(g.aiPrestige,0);assert.equal(receipt.payment.prestige,0);assert.equal(g.aiPool,1);assert.equal(g.aiScore,0);
 assert.throws(()=>E.placeAgent(g,1,'cash'),/already resolved/);
 g.phase='explore';g.exploreDone=false;
 const obj={civ:'Roman',domain:'Culture',value:2};
 assert.equal(E.recordRivalAcquisition(g,1,obj).bonusPrestige,1);assert.equal(g.aiPrestige,1);
 assert.throws(()=>E.recordRivalAcquisition(g,1,obj),/already resolved/);
 g.active='you';g.exploreDone=false;assert.equal(E.recordRivalAcquisition(g,1,obj).bonusPrestige,0);assert.equal(g.aiPrestige,1);assert.equal(g.youPrestige,1);
 g.active='ai';g.exploreDone=false;g.arch[0].ai.entry=true;assert.equal(E.recordRivalAcquisition(g,0,{civ:'Mayan',domain:'Culture',value:2}).bonusPrestige,0);assert.equal(g.aiPrestige,1);
 assert(E.validateInventory(g));
 // Final cash, headline and economic Expert apply after payment, once.
 g.phase='deploy';g.deployDone=false;g.aiPrestige=8;g.headline='rebate';g.aiExperts=[{category:'arch-discount'},{category:'arch-prestige'}];
 const final=E.placeAgent(g,1,'cash');assert.equal(final.cost,5);assert.equal(final.rewards.cashPrestige,3);assert.equal(final.rewards.headlinePrestige,1);assert.equal(final.rewards.expertPrestige,1);assert.equal(final.rewards.controlVP,15);
 assert.equal(g.aiPrestige,8-final.payment.prestige+5);assert.equal(final.prestigeAfter,g.aiPrestige);assert.equal(g.aiScore,0);assert.equal(E.archBonus(g,'ai'),15);
 // Final +4 and second-finisher +7 are deferred, not in-game VP.
 const second=E.newGame({mode:'advanced',arch:true,rival:0,difficulty:'standard'});
 second.aiPrestige=6;second.arch[1].ai.mid='prestige';second.arch[1].you.entry=true;second.arch[1].you.mid='access';second.arch[1].you.final='cash';
 const vp=E.placeAgent(second,1,'vp');assert.equal(vp.rewards.controlVP,7);assert.equal(vp.rewards.finalVP,4);assert.equal(E.archBonus(second,'ai'),11);assert.equal(second.aiScore,0);assert.equal(second.aiPrestige,0);
 console.log('Passed recurring own-turn Prestige only, no duplicate acquisition, card-funded deployment, stacked immediate bonuses and deferred final scoring.');
}

// Headline changes use the printed Expert cost once, including profitability checks.
{
 const g=E.newGame({mode:'advanced',enhanced:true,arch:false,market:true,rival:0,difficulty:'standard'});
 g.aiPrestige=3;g.active='ai';g.phase='experts';
 const offers=[{category:'Roman',cost:4}];
 assert.equal(E.expertPlan(g,offers),null);
 E.setHeadline(g,'expert-discount');
 const choice=E.expertPlan(g,offers);assert.equal(choice.printedCost,4);assert.equal(choice.cost,3);assert.equal(choice.payment.prestige,3);assert.equal(offers[0].cost,4);
 assert.equal(E.expertRecruitCost(g,0),0);
 E.applyInvestment(g,choice.payment);assert.equal(g.aiPrestige,0);
 E.setHeadline(g,'expert-surcharge');assert.equal(E.expertRecruitCost(g,4),5);assert.equal(E.expertPlan(g,offers),null);
 E.setHeadline(g,'market-discount');assert.equal(g.marketModifier,-1);assert.equal(E.expertRecruitCost(g,4),4);
 E.setHeadline(g,'market-closed');assert(g.marketClosed);assert.equal(g.marketModifier,0);
 E.setHeadline(g,'none');assert(!g.marketClosed);assert.equal(g.marketModifier,0);
 g.marketModifier=-1;assert.equal(E.currentHeadline(g),'market-discount');E.setHeadline(g,'expert-discount');assert.equal(g.marketModifier,0);
 assert.throws(()=>E.setHeadline(g,'no-deploy'),/Select the current Headline/);
 const regional=regionalGame(46,4);regional.finalRound='ai';
 assert.equal(E.expertPlan(regional,[{category:'arch-europe',cost:4}]),null);
 E.setHeadline(regional,'expert-discount');const ida=E.expertPlan(regional,[{category:'arch-europe',cost:4}]);assert.equal(ida.net,1);assert.equal(ida.cost,3);
 E.setHeadline(regional,'rebate');assert.equal(E.expertCostModifier(regional),0);assert.equal(regional.headline,'rebate');
 console.log('Passed Headline affordability, actual payment, surcharge, replacement, legacy effect migration and regional Expert profitability.');
}

// Market-first is first consideration, not an unconditional commitment.
{
 function marketGame(){
  const g=E.newGame({mode:'advanced',enhanced:true,arch:true,market:true,rival:0,difficulty:'standard'});
  g.active='ai';g.phase='market';g.aiPrestige=6;g.arch[1].ai.mid='prestige';E.beginInventory(g);E.finishInventory(g);
  g.priorityCurrent=g.priorityDeck.find(id=>Math.floor(id/4)===E.priorityOrders.findIndex(o=>o[0]==='market'));g.priorityDeck=g.priorityDeck.filter(id=>id!==g.priorityCurrent);
  g.current=g.deck.find(id=>E.actions[id].exhibit===0);g.deck=g.deck.filter(id=>id!==g.current);
  return g;
 }
 const offer={civ:'None',domain:'Warfare',value:5,position:0};
 let g=marketGame();const before=JSON.stringify(g),weak=E.marketEvaluation(g,offer);assert.equal(JSON.stringify(g),before);
 assert.equal(weak.buy,false);assert.equal(weak.payment.prestige,5);assert.equal(weak.first.turn,0);assert(weak.delay===null||weak.delay>0);assert(weak.deploymentRisk>0);assert.equal(weak.collectionVP,0);
 E.addObject(g,'aiMuseum',{civ:'Japanese',domain:'Warfare',value:2});E.addObject(g,'aiMuseum',{civ:'Greek',domain:'Warfare',value:2});
 const completion=E.marketEvaluation(g,offer);assert(completion.buy);assert.equal(completion.collectionVP,5);assert.equal(completion.priorityVP,5);assert(completion.deploymentRisk>0);
 g=marketGame();const a=E.addObject(g,'aiHand',{civ:'Mayan',domain:'Culture',value:3}),b=E.addObject(g,'aiHand',{civ:'Japanese',domain:'Theology',value:2});
 const efficient=E.marketEvaluation(g,offer);assert(efficient.buy);assert.equal(efficient.payment.prestige,0);assert.deepEqual(efficient.payment.cards.map(c=>c.id).sort(),[a.id,b.id]);assert.equal(efficient.cardCost,2.5);assert(efficient.deploymentRisk<weak.deploymentRisk); assert.equal(efficient.delay,0);
 E.applyInvestment(g,efficient.payment);assert.equal(g.aiPool,2);assert.equal(g.aiHand,0);assert.equal(g.aiPrestige,6);assert(E.proposeDeploy(g));assert(E.validateInventory(g));
 // Mixed payment is valid; the same object remains affordable without spending protected cards.
 g=marketGame();g.archEnabled=false;g.aiPrestige=2;const mixedCard=E.addObject(g,'aiHand',{civ:'Mayan',domain:'Culture',value:3});const mixed=E.marketEvaluation(g,offer);assert(mixed.buy);assert.equal(mixed.payment.prestige,2);assert.equal(mixed.payment.cards[0].id,mixedCard.id);
 // A purchase can still be a poor choice when it triggers the market reputation penalty.
 g=marketGame();g.archEnabled=false;g.aiPrestige=5;
 for(const civ of ['Mayan','Japanese','Greek'])E.addObject(g,'aiMuseum',{civ,market:true,value:2});
 const fourth=E.marketEvaluation(g,offer);assert.equal(fourth.penaltyDelta,4);assert.equal(fourth.buy,false);
 // Reject an unrelated object, and protect exact planned regular exhibits.
 assert.equal(E.marketEvaluation(g,{civ:'None',domain:'Culture',value:3,position:0}).buy,false);
 g=marketGame();g.aiPrestige=0;const prior=g.current;g.deck.push(prior);g.current=g.deck.find(id=>E.actions[id].exhibit===2);g.deck=g.deck.filter(id=>id!==g.current);
 E.addObject(g,'aiHand',{civ:'Roman',domain:'Architecture',value:5});E.addObject(g,'aiHand',{civ:'Roman',domain:'Warfare',value:5});
 const locked=E.marketEvaluation(g,offer);assert.equal(locked.buy,false);assert.equal(locked.payment,undefined);assert.match(locked.explanation,/Not affordable/);
 console.log('Passed strategic market evaluation: weak vs completing purchases, exact alternative payments, forecast preservation, reputation cliff, eligibility and protected exhibitions.');
}

// Value 5 is only a Masterpiece on a regular object, not a Black Market object.
{
 const bm={civ:'Roman',domain:null,value:5,market:true},regular={civ:'Roman',domain:'Architecture',value:5};
 assert.equal(E.isMasterpiece(bm),false);assert.equal(E.isMasterpiece(regular),true);
 function game(){
  const g=E.newGame({mode:'advanced',enhanced:true,market:true,rival:0,difficulty:'standard'});
  E.beginInventory(g);E.finishInventory(g);return g;
 }
 let g=game();g.active='ai';g.phase='exhibit';const action=g.deck.find(id=>E.actions[id].exhibit===2);g.deck=g.deck.filter(id=>id!==action);g.current=action;
 const bmExhibit=E.addObject(g,'aiHand',bm);E.recordTrackedExhibit(g,bmExhibit.id);assert.equal(g.aiScore,5);assert.equal(g.aiPrestige,0);
 const normalExhibit=E.addObject(g,'aiHand',regular);E.recordTrackedExhibit(g,normalExhibit.id);assert.equal(g.aiScore,10);assert.equal(g.aiPrestige,1);
 g=game();g.active='ai';g.phase='pool';g.aiPrestige=1;const expendable={civ:'Japanese',domain:'Theology',value:5};E.addObject(g,'aiHand',expendable);const pool=E.addObject(g,'aiPool',bm);
 E.trackedPoolPurchase(g,'ai',pool.id);assert.equal(g.aiScore,5);assert.equal(g.aiPrestige,1);
 E.addObject(g,'aiHand',expendable);E.trackedPoolPurchase(g,'you',bm);assert.equal(g.aiScore,10);assert.equal(g.aiPrestige,0);assert.equal(g.youPrestige,1);
 g=game();g.active='you';g.phase='player';g.youPrestige=6;const purchased=E.addObject(g,'aiPool',bm);const receipt=E.playerTrackedPurchase(g,[purchased.id],[]);
 assert.equal(receipt.masterpieces,0);assert.equal(g.youPrestige,0);assert.equal(g.youScore,5);assert.equal(g.aiPrestige,6);
 g=game();g.active='ai';g.phase='market';g.aiPrestige=6;
 const offer={civ:'Roman',domain:'None',value:5,position:0};
 assert.equal(E.marketEvaluation(g,offer).cashGain,0);
 g.aiExperts.push({category:'market-prestige'});assert.equal(E.marketEvaluation(g,offer).cashGain,1);
 console.log('Passed value-5 Black Market versus Masterpiece on exhibits, both rival Common Pools, human purchase, forecast and real market Expert bonus.');
}

// Correct physical reference and collection-scoring deltas.
{
 const expected={
  Incan:['Architecture','Culture','Warfare'],Mayan:['Architecture','Agriculture','Theology'],Polynesian:['Navigation','Agriculture','Theology'],
  Greek:['Navigation','Architecture','Culture'],Roman:['Architecture','Culture','Warfare'],Celtic:['Agriculture','Theology','Warfare'],
  Phoenician:['Navigation','Agriculture','Theology'],Egyptian:['Navigation','Architecture','Culture'],Mesopotamian:['Culture','Theology','Warfare'],
  Chinese:['Navigation','Architecture','Culture'],Indian:['Navigation','Agriculture','Warfare'],Japanese:['Agriculture','Theology','Warfare']
 };
 assert.deepEqual(E.civilizationDomains,expected);
 for(const domain of E.domains)assert.equal(Object.values(expected).filter(ds=>ds.includes(domain)).length,6);
 assert.deepEqual(Array.from({length:17},(_,n)=>E.collectionPoints('Mayan',n)),[0,0,0,1,3,5,9,13,17,22,28,35,43,52,62,73,85]);
 assert.deepEqual(Array.from({length:8},(_,n)=>E.collectionPoints('Architecture',n)),[0,0,0,5,7,11,17,25]);
 function expeditionGame(){
  const g=E.newGame({mode:'advanced',enhanced:true,arch:true,market:true,rival:10,home:1,difficulty:'standard'});
  g.active='ai';g.phase='deploy';g.round=4;g.aiPrestige=4;
  g.current=g.deck.find(id=>E.actions[id].exhibit===0);g.deck=g.deck.filter(id=>id!==g.current);
  E.beginInventory(g);
  E.draftCard(g,'aiMuseum',{civ:'Incan',domain:'Architecture',value:2});
  E.draftCard(g,'aiHand',{civ:'Incan',domain:'Architecture',value:2});
  E.draftCard(g,'aiHand',{civ:'Mesopotamian',domain:'Culture',value:4});
  E.finishInventory(g);return g;
 }
 let g=expeditionGame();const duplicate=g.inventory.aiHand[0],before=JSON.stringify(g);
 assert.equal(E.marginalCollection(g,duplicate),0);
 assert(E.objectRank(g,duplicate)>2,'A repeated non-priority civilization/domain is not the priority domain');
 const demand=E.regionOpportunities(g);assert(demand[1]>demand[3]&&demand[3]>demand[2]);
 const d=E.proposeDeploy(g);assert.equal(JSON.stringify(g),before);
 assert.deepEqual([d.region,d.slot,d.cost],[1,'entry',2]);
 assert.deepEqual(d.payment.cards.map(c=>c.id),[duplicate.id]);assert.equal(d.payment.prestige,0);
 E.placeAgent(g,d.region,d.slot);assert.equal(g.aiPrestige,4);assert.equal(g.aiPool,1);assert.equal(g.inventory.aiPool[0].id,duplicate.id);
 assert(E.validateInventory(g));assert(E.validateDeck(g));
 for(const expected of [[0,'prestige'],[0,'cash'],[3,'entry']]){
  g.deployDone=false;g.aiPrestige+=2;g.aiScore+=4;g.youScore+=4;
  const d=E.proposeDeploy(g);assert.deepEqual([d.region,d.slot],expected);E.placeAgent(g,d.region,d.slot);
 }
 assert.equal(E.archBonus(g,'ai'),15);assert.equal(E.tokensUsed(g,'ai'),6);
 // Owning Greek and Roman Architecture changes potential access (even when held).
 g=expeditionGame();for(const civ of ['Greek','Roman'])E.addObject(g,'aiHand',{civ,domain:'Architecture',value:3});
 assert(E.regionOpportunities(g)[3]>E.regionOpportunities(g)[1]);
 g.arch[0].ai={entry:true,mid:'prestige',final:'vp',order:1};assert.equal(E.proposeDeploy(g).region,3);
 // Exact VP and Rival bonus for the first valid three-civilization domain.
 g=expeditionGame();E.addObject(g,'aiMuseum',{civ:'Greek',domain:'Architecture',value:2});
 assert.equal(E.marginalCollection(g,{civ:'Roman',domain:'Architecture',value:1}),13);
 assert.equal(E.marginalCollection(g,{civ:'Greek',domain:'Architecture',value:5}),0);
 E.addObject(g,'aiMuseum',{civ:'Mayan',domain:'Architecture',value:2});E.addObject(g,'aiMuseum',{civ:'Mayan',domain:'Agriculture',value:2});
 assert.equal(E.marginalCollection(g,{civ:'Mayan',domain:'Architecture',value:2}),11,'Third own-civilization object still qualifies even if the domain is duplicated');
 assert.equal(E.collectionGain(g,'Architecture',6),8);
 // Endgame: direct VP beats access; never spend markers illegally.
 g=expeditionGame();g.finalRound='ai';g.aiPrestige=6;
 assert.equal(E.proposeDeploy(g),null);
 g.arch[0].ai.mid='prestige';assert.equal(E.proposeDeploy(g).slot,'vp');
 g.arch[1].ai={entry:true,mid:'access',final:'cash',order:1};g.arch[2].ai={entry:true,mid:'prestige',final:null,order:0};g.arch[3].ai.entry=true;
 assert.equal(E.tokensUsed(g,'ai'),9);assert.equal(E.proposeDeploy(g),null);
 g=expeditionGame();g.headline='no-deploy';assert.equal(E.proposeDeploy(g),null);
 g.headline='extra-cost';assert.equal(E.proposeDeploy(g).cost,3);
 console.log('Passed corrected domain reference, every collection score, duplicate marginal VP, dynamic Europe/America/Asia route, exact payment, held-card coverage, final-round and marker limits.');
}

// Collection investments must justify giving up Prestige and useful objects.
{
 const g=E.newGame({mode:'advanced',enhanced:true,rival:0,difficulty:'standard'});
 E.beginInventory(g);E.finishInventory(g);g.active='ai';g.phase='experts';g.aiPrestige=4;g.finalRound='ai';
 assert.equal(E.expertPlan(g,[{category:'Architecture',cost:4}]),null,'No chance to form a collection');
 for(const civ of ['Incan','Greek'])E.addObject(g,'aiMuseum',{civ,domain:'Architecture',value:2});
 const expert=E.expertPlan(g,[{category:'Architecture',cost:4}]);assert(expert);assert.equal(expert.benefit,9);
 g.phase='pool';g.marketEnabled=true;g.aiPrestige=1;E.addObject(g,'aiHand',{civ:'Roman',domain:'Architecture',value:5});
 assert.equal(E.poolObjectPlan(g,{civ:'Roman',market:true,value:5},'you'),null,'Do not exchange a useful masterpiece for an inferior object');
 console.log('Passed collection-investment profitability, Expert qualification and poor-value pool rejection.');
}

// Off-priority Experts can build real collections, but not through duplicates
// or imagined free Common Pool acquisitions. Evaluation never mutates play.
{
 function expertGame(){
  const g=E.newGame({mode:'advanced',enhanced:true,rival:0,difficulty:'standard'});
  g.active='ai';g.phase='experts';g.aiPrestige=4;
  g.current=g.deck.find(id=>E.actions[id].exhibit===0);g.deck=g.deck.filter(id=>id!==g.current);
  E.beginInventory(g);E.finishInventory(g);return g;
 }
 function theology(g,civ,zone='aiMuseum'){return E.addObject(g,zone,{civ,domain:'Theology',value:2});}
 let g=expertGame();theology(g,'Mayan');theology(g,'Celtic');theology(g,'Japanese','aiPool');
 const offers=[{category:'Theology',cost:4},{category:'Architecture',cost:2}];
 const before=JSON.stringify(g);let p=E.expertPlan(g,offers);
 assert.equal(JSON.stringify(g),before);assert.equal(p.category,'Theology');assert.equal(p.immediate,5);assert.equal(p.benefit,1);assert.equal(p.poolObject,null);assert.equal(p.payment.prestige,4);
 E.addObject(g,'aiHand',{civ:'Incan',domain:'Culture',value:4});E.addObject(g,'aiHand',{civ:'Chinese',domain:'Navigation',value:2});
 p=E.expertPlan(g,offers);assert.equal(p.category,'Theology');assert.equal(p.poolCount,3);assert.equal(p.poolObject.civ,'Japanese');
 // A credible third member in the pool can establish viability, but only
 // when there is an actual means to recover it after recruitment.
 g=expertGame();g.finalRound='ai';theology(g,'Mayan');theology(g,'Celtic','aiPool');
 assert.equal(E.expertPlan(g,[{category:'Theology',cost:2}]),null);
 E.addObject(g,'aiHand',{civ:'Incan',domain:'Culture',value:2});
 p=E.expertPlan(g,[{category:'Theology',cost:2}]);assert(p);assert.equal(p.poolObject.civ,'Celtic');assert.equal(p.payment.prestige,2);
 // Two objects from a single civilization count as only one domain member.
 g=expertGame();theology(g,'Mayan');theology(g,'Mayan');theology(g,'Mayan','aiPool');
 assert.equal(E.expertPlan(g,[{category:'Theology',cost:1}]),null);
 // A developed off-priority civilization deserves evaluation too.
 g=expertGame();g.finalRound='ai';
 for(let i=0;i<5;i++)E.addObject(g,'aiMuseum',{civ:'Egyptian',domain:'Culture',value:1});
 p=E.expertPlan(g,[{category:'Egyptian',cost:2}]);assert(p);assert.equal(p.immediate,4);assert.equal(p.benefit,2);
 assert.equal(E.expertPlan(g,[{category:'Egyptian',cost:4}]),null);
 E.applyInvestment(g,p.payment);g.aiExperts.push({category:p.category,cost:p.cost});
 assert.equal(E.collectionSize(g,'Egyptian'),6);assert.equal(E.collectionEstimate(g).total,9);
 console.log('Passed off-priority Expert selection, distinct-domain collection scoring, affordable pool projections, net return, exact payment and scoring.');
}
