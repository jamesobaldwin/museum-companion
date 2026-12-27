/* Pure helpers for an original physical-table session assistant. No game artwork. */
(function(root){
'use strict';
const regions=['America / Pacific','Europe','Africa / Middle East','Asia'];
const R=regions;
const domains=['Architecture','Culture','Agriculture','Warfare','Navigation','Theology'];
const rivals=[
 ['Roman','Architecture','Warfare',1,[2,0,3,1]],
 ['Celtic','Agriculture','Theology',1,[3,0,2,1]],
 ['Greek','Navigation','Culture',1,[0,3,2,1]],
 ['Mesopotamian','Warfare','Culture',2,[0,1,3,2]],
 ['Phoenician','Theology','Agriculture',2,[1,3,0,2]],
 ['Egyptian','Navigation','Architecture',2,[1,0,3,2]],
 ['Japanese','Warfare','Theology',3,[2,1,0,3]],
 ['Indian','Agriculture','Navigation',3,[1,0,2,3]],
 ['Chinese','Culture','Warfare',3,[0,2,1,3]],
 ['Polynesian','Theology','Navigation',0,[1,3,2,0]],
 ['Mayan','Architecture','Agriculture',0,[3,2,1,0]],
 ['Incan','Culture','Warfare',0,[3,2,1,0]]
].map(([name,d1,d2,region,discard])=>({name,d1,d2,region,discard}));
const actions=[[0,1],[0,0],[0,0],[1,1],[1,0],[1,0],[1,0],[2,1],[2,1],[2,1],[2,1],[2,1],[2,0],[3,1],[3,0],[3,0],[4,0]].map(([exhibit,discard],id)=>({id,exhibit,discard}));
function shuffle(arr,random=Math.random){const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a}
// The optional spending deck is independent of the official action deck.
const priorityOrders=[
 ['deploy','experts','market'],['deploy','market','experts'],
 ['experts','deploy','market'],['experts','market','deploy'],
 ['market','deploy','experts'],['market','experts','deploy']
];
const priorityCards=Array.from({length:24},(_,id)=>({id,order:priorityOrders[Math.floor(id/4)]}));
function initPriorityDeck(s,random=Math.random){
 if(!s.enhanced||Array.isArray(s.priorityDeck))return;
 s.priorityDeck=shuffle(priorityCards.map(c=>c.id),random);s.priorityDiscard=[];s.priorityCurrent=null;
}
function validatePriorityDeck(s){
 // Backward compatibility for sessions and undo snapshots predating this deck.
 if(s.priorityDeck===undefined&&s.priorityDiscard===undefined&&s.priorityCurrent===undefined)return true;
 if(!Array.isArray(s.priorityDeck)||!Array.isArray(s.priorityDiscard))return false;
 const ids=[...s.priorityDeck,...s.priorityDiscard,...(s.priorityCurrent===null?[]:[s.priorityCurrent])];
 return ids.length===24&&new Set(ids).size===24&&ids.every(x=>Number.isInteger(x)&&x>=0&&x<24);
}
function drawPriority(s,random=Math.random){
 if(!s.enhanced)throw Error('Priority draws require Strategic rival.');
 initPriorityDeck(s,random);
 if(s.priorityCurrent!==null)throw Error('Current spending priority has not been resolved.');
 if(!s.priorityDeck.length){s.priorityDeck=shuffle(s.priorityDiscard,random);s.priorityDiscard=[];}
 if(!s.priorityDeck.length)throw Error('No spending priorities available.');
 s.priorityCurrent=s.priorityDeck.pop();return priorityCards[s.priorityCurrent];
}
function discardPriority(s){
 if(s.priorityCurrent!=null){s.priorityDiscard.push(s.priorityCurrent);s.priorityCurrent=null;}
}
function investmentOrder(s){
 const order=priorityCards[s.priorityCurrent]?.order||priorityOrders[0];
 return order.filter(p=>p==='deploy'?s.archEnabled:p==='experts'?s.enhanced:s.marketEnabled);
}
function investmentAhead(s,phase){
 if(s.active!=='ai')return false;
 const order=investmentOrder(s),i=order.indexOf(s.phase);
 return i>=0&&order.indexOf(phase)>i;
}
function makeDeck(difficulty){return actions.filter(c=>difficulty==='easy'?c.exhibit!==4:difficulty==='hard'?c.exhibit!==2:true).map(c=>c.id)}
function newGame(options,random=Math.random){
 const rival=options.rival==='random'?Math.floor(random()*rivals.length):Number(options.rival);
 const included=makeDeck(options.difficulty);
 const arch=regions.map(()=>({ai:{entry:false,mid:null,final:null,order:0},you:{entry:false,mid:null,final:null,order:0}}));
 if(options.arch){arch[rivals[rival].region].ai.entry=true;arch[Number(options.home)||0].you.entry=true;}
 const state={schema:1,mode:options.mode,difficulty:options.difficulty,enhanced:!!options.enhanced,regionPicks:[0,0,0,0],investmentCards:[],aiExperts:[],archEnabled:!!options.arch,marketEnabled:!!options.market,rival,included,deck:shuffle(included,random),discard:[],current:null,round:1,active:'you',phase:'explore',aiScore:0,youScore:0,aiPrestige:0,youPrestige:0,aiHand:4,aiPool:0,aiMuseum:0,exhibited:0,lastExhibitReceipt:null,lastPoolReceipt:null,poolPurchaseCount:0,marketReceipt:null,marketBought:false,deployDone:false,arch,headline:'none',marketClosed:false,marketModifier:0,history:[],logs:[],aiMarketExhibited:0,aiMarketDiscarded:[],aiMarketFavours:0,finished:false,finalRound:null};
 initPriorityDeck(state,random);return state;
}
// Older sessions did not track pool/museum counts. Never fabricate totals.
function countChange(s,key,n){
 if(!Number.isInteger(s[key]))return;
 if(s[key]+n<0)throw Error('Not enough objects in '+({aiHand:'the reserve',aiPool:'the Common Pool',aiMuseum:'the museum'}[key]||key)+'. Correct the tracker if the physical count differs.');
 s[key]+=n;
}
function moveObjects(s,from,to,n){
 const zones=['external','aiHand','aiPool','aiMuseum'];
 if(!zones.includes(from)||!zones.includes(to)||from===to||!Number.isInteger(n)||n<1)throw Error('Choose different card locations and a positive quantity.');
 if(s.mode==='normal'&&(from==='aiPool'||to==='aiPool'))throw Error('The rival has no Common Pool in Normal mode.');
 if(from!=='external'&&Number.isInteger(s[from])&&s[from]<n)throw Error('Not enough cards in the source location.');
 if(from!=='external')countChange(s,from,-n);
 if(to!=='external')countChange(s,to,n);
 // The exact payment-card identity is unknown after a manual reserve change.
 if(from==='aiHand'||to==='aiHand')s.investmentCards=[];
}
function playerPoolPurchase(s,objects,payments){
 if(s.mode!=='advanced'||s.active!=='you'||s.phase!=='player')throw Error('Purchase from the rival Common Pool during your actions in Advanced mode.');
 const values=Array.isArray(objects)?objects:[objects],valid=v=>Number.isInteger(v)&&v>=1&&v<=5;
 if(!values.length||!values.every(valid)||!Array.isArray(payments)||!payments.every(valid))throw Error('Check the purchased and payment card values.');
 if(Number.isInteger(s.aiPool)&&s.aiPool<values.length)throw Error('Not enough objects in the rival Common Pool. Correct its count if needed.');
 const value=values.reduce((n,v)=>n+v,0),masterpieces=values.filter(v=>v===5).length,covered=payments.reduce((n,v)=>n+v,0),extra=Math.max(0,value-covered),fee=values.length,cost=fee+extra;
 if(s.youPrestige<cost)throw Error('Not enough Prestige for the access fees and purchase payment. Update your Prestige tracker if needed.');
 countChange(s,'aiPool',payments.length-values.length);s.youPrestige-=cost;s.aiPrestige+=cost;s.youScore+=value;s.youPrestige+=masterpieces;
 const receipt={value,objects:values.slice(),masterpieces,payments:payments.slice(),covered,fee,extra,cost,number:(s.youPoolPurchases||0)+1};
 s.youPoolPurchases=receipt.number;s.lastYouPoolReceipt=receipt;return receipt;
}
function playerBorrow(s){
 if(!s.archEnabled||s.phase!=='explore'||s.youPrestige<1||s.youBorrowed||s.playerTook||!s.arch.some(a=>a.ai.entry&&!a.you.entry))throw Error('No unrecorded borrowed-access acquisition is available.');
 if(s.active==='ai'&&!s.exploreDone)throw Error('Resolve the rival acquisition first.');
 s.youPrestige--;s.aiPrestige++;s.youBorrowed=true;
 if(s.active==='ai'){s.aiPrestige++;s.playerTook=true; }
}
function draw(s,random=Math.random){
 if(s.current!==null)throw Error('Current instruction has not been resolved.');
 if(!s.deck.length){s.deck=shuffle(s.discard,random);s.discard=[];}
 if(!s.deck.length)throw Error('No instructions available.');
 s.current=s.deck.pop();return actions[s.current]
}
function discardCurrent(s){if(s.current!==null){s.discard.push(s.current);s.current=null}}
function access(s,region){if(!s.archEnabled)return {legal:true,cost:0};let a=s.arch[region];if(a.ai.entry)return {legal:true,cost:0};if(a.you.entry&&s.aiPrestige>0)return {legal:true,cost:1};return {legal:false,cost:0}}
function priority(r,c){return c.civ===r.name||(r.name==='Incan'&&c.civ==='Inca')?0:c.domain===r.d1?1:c.domain===r.d2?2:Number(c.region)===r.region?3:4}
function rankCandidates(s,candidates,phase='exploration'){
 return candidates.map((c,i)=>({...c,i,access:phase==='exploration'?access(s,Number(c.region)):{legal:true,cost:0},rank:priority(rivals[s.rival],c)})).filter(c=>c.access.legal&&!c.blocked).sort((a,b)=>a.rank-b.rank||Number(b.value)-Number(a.value)||Number(b.support||0)-Number(a.support||0)||a.access.cost-b.access.cost||a.i-b.i);
}
function tokensUsed(s,who){return s.arch.reduce((n,x)=>n+Number(x[who].entry)+Number(!!x[who].mid)+Number(!!x[who].final)+Number(!!x[who].final),0)}
function legalDeploy(s,region,slot,who='ai'){
 if(!s.archEnabled)return false;
 const a=s.arch[region][who],b=s.arch[region][who==='ai'?'you':'ai'];
 if(who==='ai'&&s.headline==='no-deploy')return false;
 if(slot==='entry')return !a.entry&&tokensUsed(s,who)<10;
 if(['favour','prestige','access'].includes(slot))return a.entry&&!a.mid&&b.mid!==slot&&tokensUsed(s,who)<10;
 if(['vp','cash'].includes(slot))return a.entry&&a.mid&&!a.final&&b.final!==slot&&tokensUsed(s,who)<=8;
 return false
}
// Expansion Expert identities are factual references; prices are supplied from the physical display.
const expansionExperts=[
 {id:'arch-america',name:'Johnny Turp',kind:'regional',region:0},
 {id:'arch-europe',name:'Ida Imeskäya',kind:'regional',region:1},
 {id:'arch-africa',name:'Léopold M’Boke',kind:'regional',region:2},
 {id:'arch-asia',name:'Yo Ah Lee',kind:'regional',region:3},
 {id:'arch-discount',name:'Juliana Corbula',kind:'arch-discount'},
 {id:'arch-prestige',name:'Nathaniel Ikons',kind:'arch-prestige'},
 {id:'market-discount',name:'Katrina Rakovic',kind:'market-discount'},
 {id:'market-prestige',name:'Gareth Mc Dubs',kind:'market-prestige'}
];
function expertEnabled(s,e){return s.enhanced&&(e.kind.startsWith('market')?s.marketEnabled:s.archEnabled)}
function hasExpert(s,id){const e=expansionExperts.find(x=>x.id===id);return !!e&&expertEnabled(s,e)&&(s.aiExperts||[]).some(x=>x.category===id)}
function expertLabel(category){return expansionExperts.find(e=>e.id===category)?.name||category}
function deployedCount(s,region){const a=s.arch[region].ai;return Number(a.entry)+Number(!!a.mid)+Number(!!a.final)}
function expertBonus(s){return expansionExperts.reduce((n,e)=>n+(e.kind==='regional'&&hasExpert(s,e.id)?2*deployedCount(s,e.region):0),0)}
function deployPrice(s,slot){return Math.max(0,(slot==='entry'?2:['favour','prestige','access'].includes(slot)?4:6)+(s.headline==='extra-cost'?1:0)-Number(hasExpert(s,'arch-discount')))}
// Experimental strategic plan: do not choose a cheap entry just because it is affordable.
function archTarget(s){
 if(!s.archEnabled)return null;
 const home=rivals[s.rival].region,used=tokensUsed(s,'ai');
 const live={...s,headline:'none'};
 function target(i){
  const a=s.arch[i].ai,need=a.final?0:a.mid?2:a.entry?3:4;
  if(!need||used+need>10)return null;
  const order=!a.entry?['entry']:!a.mid?['prestige','access']:Math.max(s.youScore,s.aiScore)>=35?['vp','cash']:['cash','vp'];
  const slot=order.find(k=>legalDeploy(live,i,k));return slot?{region:i,slot,cost:deployPrice(s,slot)}:null;
 }
 const main=target(home);if(main)return main;
 const picks=s.regionPicks||[0,0,0,0];
 // Only commit elsewhere after actual demand, or finish an already-open network.
 const others=regions.map((_,i)=>i).filter(i=>i!==home&&(picks[i]>=2||s.arch[i].ai.entry))
  .sort((a,b)=>Number(!!s.arch[b].ai.mid)-Number(!!s.arch[a].ai.mid)||Number(s.arch[b].ai.entry)-Number(s.arch[a].ai.entry)||picks[b]-picks[a]||a-b);
 for(const i of others){const t=target(i);if(t)return t;}
 return null;
}
// Payment candidates are user-reported unprotected physical reserve cards. Retain
// at least two objects for the forthcoming regular exhibition. Find a feasible
// subset before spending Prestige; then minimize overpayment and card count.
function investmentPlan(s,cost,reserve=0){
 if(!Number.isInteger(cost)||cost<0)return null;
 const cards=(s.investmentCards||[]).map((c,i)=>({...c,i})).sort((a,b)=>rivals[s.rival].discard.indexOf(a.region)-rivals[s.rival].discard.indexOf(b.region)||a.value-b.value||a.i-b.i);
 const max=Math.max(0,Math.min(s.aiHand-2,cards.length)),cash=Math.max(0,s.aiPrestige-reserve),dp=Array.from({length:max+1},()=>new Map());
 dp[0].set(0,[]);
 for(const c of cards){for(let n=max;n>0;n--)for(const [sum,chosen] of dp[n-1]){const total=sum+c.value;if(total<=cost+4&&!dp[n].has(total))dp[n].set(total,[...chosen,c]);}}
 const plans=[];for(const m of dp)for(const [total,chosen] of m){const prestige=Math.max(0,cost-total);if(prestige<=cash)plans.push({cost,prestige,cards:chosen,overpay:Math.max(0,total-cost)});}
 return plans.sort((a,b)=>a.prestige-b.prestige||a.overpay-b.overpay||a.cards.length-b.cards.length)[0]||null;
}
function investmentReserve(s){
 const t=archTarget(s);
 // A higher-ranked purchase gets first use of available resources. Once the
 // expedition step is resolved, remaining Prestige is reserved for its next goal.
 if(s.priorityCurrent!=null&&investmentAhead(s,'deploy'))return 0;
 // Do not promise the same payment cards to two investments.
 return s.enhanced&&t&&futureRivalTurns(s)>0?Math.min(s.aiPrestige,t.cost):0;
}
function applyInvestment(s,plan){
 if(!plan||plan.prestige>s.aiPrestige||plan.cards.length>s.aiHand)throw Error('Investment is not affordable.');
 const remaining=(s.investmentCards||[]).slice();
 for(const c of plan.cards){if(!remaining[c.i]||remaining[c.i].region!==c.region||remaining[c.i].value!==c.value)throw Error('Payment cards changed; recalculate.');}
 for(const i of plan.cards.map(c=>c.i).sort((a,b)=>b-a))remaining.splice(i,1);
 s.investmentCards=remaining;s.aiPrestige-=plan.prestige;s.aiHand-=plan.cards.length;if(s.mode==='advanced')countChange(s,'aiPool',plan.cards.length);
 return plan;
}
// Conservative playtest forecast, not an official rule: at most four future own
// turns, reserving four VP of score progress and assuming two Prestige per turn.
// Use only known expendable cards; apply real legality, marker use, payments and bonuses.
function futureRivalTurns(s){
 if(s.finalRound||s.finished)return 0;
 return Math.max(0,Math.min(4,Math.ceil((50-Math.max(s.aiScore,s.youScore))/4)-1));
}
function expeditionForecast(s){
 const future=futureRivalTurns(s),sim=JSON.parse(JSON.stringify(s)),placements=[];
 if(!s.enhanced||!s.archEnabled)return {future,placements,counts:[0,0,0,0]};
 // An Expert recruited before the expedition may affect this turn's deployment.
 const today=!!(s.priorityCurrent!=null&&investmentAhead(s,'deploy')&&!s.deployDone);
 for(let turn=today?0:1;turn<=future;turn++){
  if(turn>0){sim.headline='none';sim.aiPrestige+=2;sim.aiScore+=4;sim.youScore+=4;sim.deployDone=false;}
  const d=proposeDeploy(sim);
  if(!d)continue;
  placeAgent(sim,d.region,d.slot);
  placements.push({region:d.region,slot:d.slot,turn,cost:d.cost});
 }
 return {future,placements,counts:regions.map((_,i)=>placements.filter(p=>p.region===i).length)};
}
function expertEvaluation(s,offers){
 const goals=[rivals[s.rival].name,rivals[s.rival].d1,rivals[s.rival].d2],base=expeditionForecast(s),early=Math.max(s.aiScore,s.youScore)<35;
 return offers.map((o,i)=>{
  const item={...o,i,label:expertLabel(o.category),rank:goals.indexOf(o.category),benefit:0,payment:null,reason:''};
  const e=expansionExperts.find(x=>x.id===o.category);
  if(!e&&item.rank===-1)return {...item,reason:'Not a priority Expert.'};
  if(e&&(!expertEnabled(s,e)||hasExpert(s,e.id)))return {...item,reason:'Expansion inactive or Expert already recruited.'};
  // A new discount can lower the cash reserve for the next expedition.
  const sim=JSON.parse(JSON.stringify(s));
  if(e){sim.aiExperts??=[];sim.aiExperts.push({category:e.id,cost:o.cost});}
  const payment=investmentPlan(s,o.cost,investmentReserve(sim));
  if(!payment)return {...item,reason:'Cannot afford after protecting expedition funds and two objects.'};
  if(!e)return {...item,payment,reason:'Matches a Rival collection priority.'};
  applyInvestment(sim,payment);
  const forecast=expeditionForecast(sim);
  // Do not sacrifice a planned deployment in any region for a side purchase.
  const harmsPlan=base.counts.some((n,j)=>forecast.counts[j]<n);
  if(e.kind==='regional'){
   const current=deployedCount(s,e.region),planned=forecast.counts[e.region],net=2*(current+planned)-o.cost;
   const reason=current+' deployed + '+planned+' projected in '+regions[e.region]+' = '+(2*(current+planned))+' VP; net '+(net>0?'+':'')+net+'.';
   return {...item,current,planned,net,benefit:net,rank:early?3:-2,payment:net>0&&!harmsPlan?payment:null,reason:reason+(harmsPlan?' Purchase would compromise the expedition plan.':net<=0?' Not worth recruiting.':'')};
  }
  if(e.kind.startsWith('arch')){
   const n=forecast.placements.length;
   return {...item,rank:early?-2:3,benefit:n,payment:n>0&&!harmsPlan?payment:null,reason:n+' projected paid deployment'+(n===1?'':'s')+'; '+(n?'economy benefit.':'no remaining deployment forecast.')+(harmsPlan?' Purchase would compromise the expedition plan.':'')};
  }
  const opportunities=forecast.future+Number(!s.marketClosed&&!s.marketBought&&(s.priorityCurrent==null||investmentAhead(s,'market')));
  return {...item,rank:early?-2:3,benefit:opportunities,payment:opportunities>0&&!harmsPlan?payment:null,reason:opportunities+' remaining possible market purchase'+(opportunities===1?'':'s')+'.'+(harmsPlan?' Purchase would compromise the expedition plan.':'')};
 });
}
function expertPlan(s,offers){
 return expertEvaluation(s,offers).filter(o=>o.payment).sort((a,b)=>a.rank-b.rank||b.benefit-a.benefit||a.cost-b.cost||a.i-b.i)[0]||null;
}
function proposeDeploy(s){
 if(s.enhanced){if(s.deployDone||s.headline==='no-deploy')return null;const t=archTarget(s),payment=t&&investmentPlan(s,t.cost);return payment?{...t,payment}:null;}

 if(!s.archEnabled||s.deployDone||s.headline==='no-deploy')return null;
 const home=rivals[s.rival].region;const order=[home,...regions.map((_,i)=>i).filter(i=>i!==home)];
 const potential=[];
 for(const i of order){let a=s.arch[i].ai,b=s.arch[i].you;
  for(const slot of ['entry','prestige','access','vp','cash']){
   if(!legalDeploy(s,i,slot)||deployPrice(s,slot)>s.aiPrestige)continue;
   const rank=slot==='entry'?(i===home?100:(!b.entry?83:65)):slot==='prestige'?(i===home?90:58):slot==='access'?(i===home?62:38):slot==='vp'?(b.final?78:95):slot==='cash'?(b.final?76:92):0;
   potential.push({region:i,slot,cost:deployPrice(s,slot),rank});
  }
 }
 return potential.sort((a,b)=>b.rank-a.rank||order.indexOf(a.region)-order.indexOf(b.region))[0]||null
}
function placeAgent(s,region,slot,who='ai'){
 if(!legalDeploy(s,region,slot,who))throw Error('That deployment is not legal.');
 let a=s.arch[region][who],b=s.arch[region][who==='ai'?'you':'ai'];
 if(who==='ai'){
  const cost=deployPrice(s,slot);
  if(s.enhanced){const t=proposeDeploy(s);if(!t||t.region!==region||t.slot!==slot)throw Error('Follow the planned affordable expedition.');applyInvestment(s,t.payment);}
  else {if(s.aiPrestige<cost)throw Error('Not enough Prestige.');s.aiPrestige-=cost;}
  s.deployDone=true;
 }
 if(slot==='entry')a.entry=true;
 else if(['favour','prestige','access'].includes(slot))a.mid=slot;
 else {a.final=slot;a.order=b.final?2:1;if(who==='ai'&&slot==='cash')s.aiPrestige+=3;}
 if(who==='ai'&&s.headline==='rebate')s.aiPrestige++;
 if(who==='ai'&&hasExpert(s,'arch-prestige'))s.aiPrestige++;
}
function archBonus(s,who){return s.arch.reduce((n,x)=>n+(x[who].final?(x[who].order===1?15:7)+(x[who].final==='vp'?4:0):0),0)}
// Purchases from another curator transfer both access fee and any Prestige
// used for the price directly to that curator. Own-pool exchanges use cards.
function buyFromPool(s,from,value,cards,covered){
 if(s.active!=='ai'||s.mode!=='advanced'||s.phase!=='pool')throw Error('No Common Pool transaction available.');
 if(!['you','ai'].includes(from))throw Error('Choose a Common Pool.');
 if(!Number.isInteger(value)||value<1||value>5||!Number.isInteger(cards)||cards<0||!Number.isInteger(covered)||covered<0||cards>s.aiHand||(!cards&&covered)||cards&&(covered<cards||covered>cards*5))throw Error('Check the number and value of payment cards.');
 if(from==='ai'&&Number.isInteger(s.aiPool)&&s.aiPool<1)throw Error('The rival Common Pool is empty.');
 if(from==='ai'&&covered<value)throw Error('Own pool exchange must cover value with reserve objects.');
 const fee=from==='you'?1:0,extra=Math.max(0,value-covered),cost=fee+extra;
 if(s.aiPrestige<cost)throw Error('Not enough Prestige for this transaction.');
 const number=(s.poolPurchaseCount??(s.logs||[]).filter(x=>x.startsWith('R'+s.round+' · Common Pool purchase value ')).length)+1;
 s.aiHand-=cards;s.aiPrestige-=cost;if(from==='you')s.youPrestige+=cost;else countChange(s,'aiPool',cards-1);countChange(s,'aiMuseum',1);
 s.aiScore+=value;if(value===5)s.aiPrestige++;
 s.poolPurchaseCount=number;s.lastPoolReceipt={number,from,value,cards,covered,fee,extra,cost};
 return s.lastPoolReceipt;
}
// House rule: a relevant market object either pursues a fixed Rival focus or
// completes/extends a scoring collection using two or more exhibited members.
function marketEligibility(r,civ,domain,members){
 if((civ==='None')===(domain==='None'))return null;
 if(civ===r.name||[r.d1,r.d2].includes(domain))return 'priority';
 return Number.isInteger(members)&&members>=2?'collection':null;
}
function marketCost(value,position,modifier=0){return Math.max(0,Number(value)-Math.floor(Number(position)/2)+Number(modifier))}
function rivalMarketCost(s,value,position){return marketCost(value,position,s.marketModifier-Number(hasExpert(s,'market-discount')))}
function marketExpertReward(s){return Number(hasExpert(s,'market-prestige'))}
function marketPenalty(favours,exhibited,discarded){return favours+exhibited+discarded.length<4?0:favours+exhibited+discarded.reduce((a,b)=>a+Number(b),0)}
function validateDeck(s){let ids=[...s.deck,...s.discard,...(s.current===null?[]:[s.current])];return ids.length===s.included.length&&new Set(ids).size===ids.length&&s.included.every(x=>ids.includes(x))}
const engine={regions,domains,rivals,actions,shuffle,makeDeck,newGame,draw,discardCurrent,priorityOrders,priorityCards,initPriorityDeck,validatePriorityDeck,drawPriority,discardPriority,investmentOrder,investmentAhead,access,priority,rankCandidates,tokensUsed,legalDeploy,deployPrice,archTarget,investmentPlan,investmentReserve,applyInvestment,expansionExperts,expertEnabled,expertLabel,hasExpert,expertBonus,deployedCount,expeditionForecast,futureRivalTurns,expertEvaluation,expertPlan,proposeDeploy,placeAgent,archBonus,buyFromPool,marketEligibility,marketCost,rivalMarketCost,marketExpertReward,marketPenalty,validateDeck,countChange,moveObjects,playerPoolPurchase,playerBorrow};
if(typeof module!=='undefined')module.exports=engine;else root.Engine=engine;
})(typeof globalThis!=='undefined'?globalThis:this);
