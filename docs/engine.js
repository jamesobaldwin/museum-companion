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
 const state={schema:1,mode:options.mode,difficulty:options.difficulty,enhanced:!!options.enhanced,regionPicks:[0,0,0,0],investmentCards:[],aiExperts:[],archEnabled:!!options.arch,marketEnabled:!!options.market,rival,included,deck:shuffle(included,random),discard:[],current:null,round:1,active:'you',phase:'explore',aiScore:0,youScore:0,aiPrestige:0,youPrestige:0,aiHand:4,aiPool:0,aiMuseum:0,exhibited:0,lastExhibitReceipt:null,lastPoolReceipt:null,poolPurchaseCount:0,marketReceipt:null,marketOffer:null,marketBought:false,deployDone:false,arch,headline:'none',marketClosed:false,marketModifier:0,history:[],logs:[],aiMarketExhibited:0,aiMarketDiscarded:[],aiMarketFavours:0,finished:false,finalRound:null};
 initPriorityDeck(state,random);return state;
}
// Physical-card ledger. The printed title is unnecessary: equivalent attributes
// are interchangeable but each physical object has its own stable session ID.
const zones=['aiHand','aiMuseum','aiPool'];
const civilizations=regions.map((_,i)=>rivals.filter(r=>r.region===i).map(r=>r.name));
// Corrected from the user's physical civilization/domain reference. The mapping
// is potential supply, not a count of remaining physical cards.
const civilizationDomains=Object.freeze({
 Incan:['Architecture','Culture','Warfare'],Mayan:['Architecture','Agriculture','Theology'],Polynesian:['Navigation','Agriculture','Theology'],
 Greek:['Navigation','Architecture','Culture'],Roman:['Architecture','Culture','Warfare'],Celtic:['Agriculture','Theology','Warfare'],
 Phoenician:['Navigation','Agriculture','Theology'],Egyptian:['Navigation','Architecture','Culture'],Mesopotamian:['Culture','Theology','Warfare'],
 Chinese:['Navigation','Architecture','Culture'],Indian:['Navigation','Agriculture','Warfare'],Japanese:['Agriculture','Theology','Warfare']
});
const civTable=[0,0,0,1,3,5,9,13,17,22,28,35,43,52,62,73,85],domTable=[0,0,0,5,7,11,17,25];
const tracked=s=>!!s.inventory;
const zoneAllowed=(s,z)=>zones.includes(z)&&(z!=='aiPool'||s.mode==='advanced');
function normaliseCard(c){
 const civ=c.civ&&c.civ!=='None'?(c.civ==='Inca'?'Incan':c.civ):null,domain=c.domain&&c.domain!=='None'?c.domain:null,value=Number(c.value),market=!!c.market;
 const region=civ?rivals.find(r=>r.name===civ)?.region:null;
 if(!Number.isInteger(value)||value<1||value>5||civ&&region===undefined||domain&&!domains.includes(domain)||(!market&&(!civ||!domain))||(market&&!!civ===!!domain))throw Error('Choose the printed civilization, domain and value (Black Market objects have only one category).');
 if(civ&&c.region!=null&&c.region!==''&&Number(c.region)!==region)throw Error('Civilization does not belong to this continent.');
 return {civ,domain,value,region,market};
}
function emptyInventory(){return {aiHand:[],aiMuseum:[],aiPool:[],nextId:1};}
function validateInventory(s){
 const inv=s.inventory,d=s.inventoryDraft;
 if(d){
  if(inv||!zones.every(z=>Array.isArray(d[z])))return false;
  if(d.starting&&(d.aiHand.length>4||d.aiMuseum.length||d.aiPool.length||d.aiHand.some(c=>c.market)||new Set(d.aiHand.map(c=>c.region)).size!==d.aiHand.length))return false;
  if(!validateInventory({...s,inventoryDraft:null,inventory:d,...Object.fromEntries(zones.map(z=>[z,d[z].length]))}))return false;
 }
 if(!inv)return true;
 try{
  const all=zones.flatMap(z=>{if(!Array.isArray(inv[z])||s[z]!==inv[z].length||(!zoneAllowed(s,z)&&inv[z].length))throw Error();return inv[z];});
  return Number.isInteger(inv.nextId)&&inv.nextId>0&&new Set(all.map(c=>c.id)).size===all.length&&all.every(c=>Number.isInteger(c.id)&&c.id>0&&c.id<inv.nextId&&JSON.stringify(normaliseCard(c))===JSON.stringify({civ:c.civ,domain:c.domain,value:c.value,region:c.region,market:c.market}));
 }catch{return false;}
}
function syncInventory(s){
 for(const z of zones)s[z]=s.inventory[z].length;
 s.aiMarketExhibited=s.inventory.aiMuseum.filter(c=>c.market).length;
 s.aiMarketDiscarded=s.inventory.aiPool.filter(c=>c.market).map(c=>c.value);
}
function addToInventory(inv,z,card){
 const c={...normaliseCard(card),id:inv.nextId++};inv[z].push(c);return c;
}
function beginInventory(s,starting=false){
 if(s.inventory)return;
 if(!s.inventoryDraft)s.inventoryDraft={...emptyInventory(),starting:!!starting};
}
function draftCard(s,z,card){
 const d=s.inventoryDraft;if(!d||!zoneAllowed(s,z))throw Error('Start inventory registration first.');
 const c=normaliseCard(card);
 if(c.market&&!s.marketEnabled)throw Error('Black Market is not enabled.');
 if(d.starting&&(z!=='aiHand'||c.market||d.aiHand.some(x=>x.region===c.region)))throw Error('Register one starting object from each continent.');
 return addToInventory(d,z,c);
}
function finishInventory(s){
 const d=s.inventoryDraft;if(!d)throw Error('No inventory registration in progress.');
 if(d.starting&&(d.aiHand.length!==4||d.aiMuseum.length||d.aiPool.length))throw Error('Register all four starting objects.');
 s.inventory={aiHand:d.aiHand,aiMuseum:d.aiMuseum,aiPool:d.aiPool,nextId:d.nextId};delete s.inventoryDraft;
 s.investmentCards=[];syncInventory(s);
}
function discardDraftCard(s,z,id){
 const d=s.inventoryDraft;if(!d||!zoneAllowed(s,z))throw Error('No inventory registration.');
 const i=d[z].findIndex(c=>c.id===id);if(i<0)throw Error('Card not found.');d[z].splice(i,1);
}
// Correct registration metadata without treating it as a gameplay action.
function editInventoryCard(s,from,to,id,input){
 const inv=s.inventory||s.inventoryDraft;
 if(!inv||!zoneAllowed(s,from)||!zoneAllowed(s,to))throw Error('Choose a valid inventory location.');
 const i=inv[from].findIndex(c=>c.id===id);if(i<0)throw Error('Card not found.');
 const card=normaliseCard(input);
 if(card.market&&!s.marketEnabled)throw Error('Black Market is not enabled.');
 if(inv.starting&&(to!=='aiHand'||card.market||inv.aiHand.some(c=>c.id!==id&&c.region===card.region)))throw Error('Register one starting object from each continent.');
 const updated={...card,id};
 if(from===to)inv[from][i]=updated;else{inv[from].splice(i,1);inv[to].push(updated);}
 if(s.inventory)syncInventory(s);
 return updated;
}
function removeInventoryCard(s,z,id){
 return s.inventory?transferObject(s,z,'external',id):discardDraftCard(s,z,id);
}
function addObject(s,z,card){
 if(!tracked(s)||!zoneAllowed(s,z))throw Error('Choose a valid inventory location.');
 const c=normaliseCard(card);if(c.market&&!s.marketEnabled)throw Error('Black Market is not enabled.');
 const result=addToInventory(s.inventory,z,c);syncInventory(s);return result;
}
function transferObject(s,from,to,id){
 if(!tracked(s)||!zoneAllowed(s,from)||to!=='external'&&!zoneAllowed(s,to)||from===to)throw Error('Choose a valid card movement.');
 const a=s.inventory[from],i=a.findIndex(c=>c.id===id);if(i<0)throw Error('Card no longer in '+from+'.');
 const [c]=a.splice(i,1);if(to!=='external')s.inventory[to].push(c);syncInventory(s);return c;
}
// Regular value-5 objects bear the Masterpiece icon; Black Market objects do not.
const isMasterpiece=c=>!!c&&c.value===5&&!c.market;
const cardLabel=c=>[c.civ,c.domain,c.market?'Black Market':null,c.value].filter(x=>x!=null).join(' · ');
function collectionSize(s,category,museum=s.inventory?.aiMuseum||[],includeExperts=true){
 const base=rivals.some(r=>r.name===category)?museum.filter(c=>c.civ===category).length:new Set(museum.filter(c=>c.domain===category).map(c=>c.civ||'market:'+c.id)).size;
 return base+(includeExperts?(s.aiExperts||[]).filter(x=>x.category===category).length:0);
}
function improves(s,c,category,museum){
 if(c.civ===category)return true;
 return c.domain===category&&(!c.civ||!museum.some(x=>x.domain===category&&x.civ===c.civ));
}
function usefulCollection(s,c,museum=s.inventory?.aiMuseum||[]){
 return [c.civ,c.domain].filter(Boolean).some(k=>improves(s,c,k,museum)&&collectionSize(s,k,museum)>=2);
}
function objectRank(s,c,museum=s.inventory?.aiMuseum||[]){
 const r=rivals[s.rival];
 if(c.civ===r.name)return 0;
 if(improves(s,c,r.d1,museum))return 1;
 if(improves(s,c,r.d2,museum))return 2;
 if(usefulCollection(s,c,museum))return 3;
 return c.region===r.region?4:5;
}
function collectionPoints(category,count){
 const table=domains.includes(category)?domTable:civTable;
 return table[Math.max(0,Math.min(count,table.length-1))];
}
function rivalBonusFor(s,category){
 const r=rivals[s.rival];return [10,8,5][[r.name,r.d1,r.d2].indexOf(category)]||0;
}
function collectionGain(s,category,count){
 return collectionPoints(category,count+1)-collectionPoints(category,count)+(count===2?rivalBonusFor(s,category):0);
}
function marginalCollection(s,c,museum=s.inventory?.aiMuseum||[]){
 return [c.civ,c.domain].filter(Boolean).reduce((n,k)=>n+(improves(s,c,k,museum)?collectionGain(s,k,collectionSize(s,k,museum)):0),0);
}
// Discounted potential before a collection scores; no value assigned to a
// repeated civilization/domain pair unless the civilization itself matters.
function collectionPotential(s,k,count){
 if(count>=2)return collectionGain(s,k,count);
 const bonus=rivalBonusFor(s,k);
 return (collectionPoints(k,3)+bonus)*(count===1?0.32:0.16);
}
function objectFit(s,c,museum=s.inventory?.aiMuseum||[]){
 if(!s.enhanced)return [c.civ,c.domain].filter(Boolean).reduce((n,k)=>n+(improves(s,c,k,museum)?Math.min(7,collectionSize(s,k,museum))+1:0),0);
 return [c.civ,c.domain].filter(Boolean).reduce((n,k)=>n+(improves(s,c,k,museum)?collectionPotential(s,k,collectionSize(s,k,museum)):0),0);
}
function exhibitWorth(s,c,museum){
 return c.value+Number(isMasterpiece(c))+marginalCollection(s,c,museum);
}
function sortForExhibit(s,cards,museum=s.inventory?.aiMuseum||[]){
 return cards.slice().sort((a,b)=>objectRank(s,a,museum)-objectRank(s,b,museum)||(s.enhanced&&tracked(s)?exhibitWorth(s,b,museum)-exhibitWorth(s,a,museum):0)||b.value-a.value||objectFit(s,b,museum)-objectFit(s,a,museum)||(a.id||0)-(b.id||0));
}
function exhibitPlan(s,n=s.current==null?Math.min(2,s.aiHand):Math.max(0,actions[s.current].exhibit-s.exhibited)){
 if(!tracked(s))return [];
 const hand=s.inventory.aiHand.slice(),museum=s.inventory.aiMuseum.slice(),chosen=[];
 for(let i=0;i<n&&hand.length;i++){const c=sortForExhibit(s,hand,museum)[0];chosen.push(c);museum.push(c);hand.splice(hand.findIndex(x=>x.id===c.id),1);}
 return chosen;
}
function recordTrackedExhibit(s,id){
 if(s.active!=='ai'||s.phase!=='exhibit'||s.current==null)throw Error('No regular exhibition available.');
 const planned=exhibitPlan(s)[0];if(!planned||planned.id!==id)throw Error('Exhibit the recommended object.');
 const c=transferObject(s,'aiHand','aiMuseum',id);s.aiScore+=c.value;if(isMasterpiece(c))s.aiPrestige++;s.exhibited++;
 return c;
}
function discardOrder(s,cards=s.inventory?.aiHand||[]){
 const r=rivals[s.rival],museum=s.inventory?.aiMuseum||[];
 const regional=c=>c.region===null?4:r.discard.indexOf(c.region);
 return cards.slice().sort((a,b)=>objectRank(s,b,museum)-objectRank(s,a,museum)||(s.enhanced&&tracked(s)?objectFit(s,a,museum)-objectFit(s,b,museum):0)||regional(a)-regional(b)||a.value-b.value||objectFit(s,a,museum)-objectFit(s,b,museum)||a.id-b.id);
}
function spendableCards(s){if(!tracked(s))return [];const locked=new Set(exhibitPlan(s).map(c=>c.id));return discardOrder(s,s.inventory.aiHand.filter(c=>!locked.has(c.id)));}
function spendableTotal(s){return s.aiPrestige+spendableCards(s).reduce((n,c)=>n+c.value,0);}
function reservedDeployment(s){
 const t=archTarget(s);if(!s.enhanced||!t||futureRivalTurns(s)<=0||(s.priorityCurrent!=null&&investmentAhead(s,'deploy')))return 0;
 return tracked(s)?Math.min(t.cost,spendableTotal(s)):0;
}
function purchasePlan(s,cost){
 return tracked(s)&&s.enhanced?investmentOptions(s,cost,0,{reserveTotal:reservedDeployment(s)}).sort((a,b)=>paymentOpportunityTotal(s,a)-paymentOpportunityTotal(s,b)||a.prestige-b.prestige||a.overpay-b.overpay)[0]||null:tracked(s)?investmentPlan(s,cost,0,{reserveTotal:reservedDeployment(s)}):investmentPlan(s,cost,investmentReserve(s));
}
function relevantObject(s,c){return objectRank(s,c)<=2||usefulCollection(s,c);}
function poolObjectPlan(s,c,from){
 if(!tracked(s)||s.mode!=='advanced'||!relevantObject(s,c))return null;
 const fee=from==='you'?1:0;if(s.aiPrestige<fee)return null;
 const opts={cashLimit:from==='ai'?0:s.aiPrestige-fee,ignoreExhibit:true};
 const payment=s.enhanced?investmentOptions(s,c.value,0,opts).sort((a,b)=>paymentOpportunityTotal(s,a)-paymentOpportunityTotal(s,b)||a.prestige-b.prestige||a.overpay-b.overpay)[0]:investmentPlan(s,c.value,0,opts);
 if(!payment)return null;
 const gain=marginalCollection(s,c),potential=futureRivalTurns(s)>0?Math.max(0,objectFit(s,c,s.inventory.aiMuseum)-gain):0;
 const benefit=c.value+Number(isMasterpiece(c))+gain+potential-fee-paymentOpportunityTotal(s,payment);
 return s.enhanced&&benefit<0?null:{card:c,from,fee,payment,benefit};
}
function ownPoolPlan(s){
 if(!tracked(s))return null;
 const plans=sortForExhibit(s,s.inventory.aiPool).map(c=>poolObjectPlan(s,c,'ai')).filter(Boolean);
 return s.enhanced?plans.sort((a,b)=>objectRank(s,a.card)-objectRank(s,b.card)||b.benefit-a.benefit)[0]||null:plans[0]||null;
}
function trackedPoolPurchase(s,from,input){
 if(!tracked(s)||s.active!=='ai'||s.phase!=='pool'||s.mode!=='advanced')throw Error('No Common Pool transaction available.');
 const card=from==='ai'?s.inventory.aiPool.find(c=>c.id===input):normaliseCard(input);
 if(!card||card.market&&!s.marketEnabled||!['ai','you'].includes(from))throw Error('Choose a valid object.');
 const choice=poolObjectPlan(s,card,from);if(!choice)throw Error('Object does not improve a useful collection or is not affordable.');
 // Pay with specific objects, transferring them to the correct owner.
 for(const c of choice.payment.cards)transferObject(s,'aiHand',from==='ai'?'aiPool':'external',c.id);
 const cost=choice.fee+choice.payment.prestige;s.aiPrestige-=cost;if(from==='you')s.youPrestige+=cost;
 if(from==='ai')transferObject(s,'aiPool','aiMuseum',card.id);else addObject(s,'aiMuseum',card);
 s.aiScore+=card.value;if(isMasterpiece(card))s.aiPrestige++;
 const number=(s.poolPurchaseCount||0)+1,covered=choice.payment.cards.reduce((n,c)=>n+c.value,0);
 s.poolPurchaseCount=number;return s.lastPoolReceipt={number,from,value:card.value,card,cards:choice.payment.cards.length,paidCards:choice.payment.cards,covered,fee:choice.fee,extra:choice.payment.prestige,cost};
}
function playerTrackedPurchase(s,ids,payments){
 if(!tracked(s)||s.active!=='you'||s.phase!=='player'||s.mode!=='advanced')throw Error('No Common Pool purchase available.');
 if(!ids.length||new Set(ids).size!==ids.length)throw Error('Choose the purchased objects.');
 const objects=ids.map(id=>s.inventory.aiPool.find(c=>c.id===id));if(objects.some(c=>!c))throw Error('One purchased object is no longer in the rival pool.');
 const incoming=payments.map(normaliseCard);if(incoming.some(c=>c.market&&!s.marketEnabled))throw Error('Black Market is not enabled.');
 const value=objects.reduce((n,c)=>n+c.value,0),covered=incoming.reduce((n,c)=>n+c.value,0),fee=objects.length,extra=Math.max(0,value-covered),cost=fee+extra,masterpieces=objects.filter(isMasterpiece).length;
 if(s.youPrestige<cost)throw Error('Not enough Prestige for the fee and purchase.');
 for(const c of objects)transferObject(s,'aiPool','external',c.id);
 for(const c of incoming)addObject(s,'aiPool',c);
 s.youPrestige-=cost;s.aiPrestige+=cost;s.youScore+=value;s.youPrestige+=masterpieces;
 const number=(s.youPoolPurchases||0)+1;s.youPoolPurchases=number;
 return s.lastYouPoolReceipt={value,objects:objects.map(c=>c.value),objectDetails:objects,masterpieces,payments:incoming.map(c=>c.value),paymentDetails:incoming,covered,fee,extra,cost,number};
}
function collectionEstimate(s){
 if(!tracked(s))return null;
 const rows=[...rivals.map(r=>r.name),...domains].map(k=>{const count=collectionSize(s,k);return {category:k,count,points:collectionPoints(k,count)};});
 const r=rivals[s.rival],bonuses=[r.name,r.d1,r.d2].map((k,i)=>({category:k,points:[10,8,5][i],qualifies:collectionSize(s,k)>=3}));
 return {rows,total:rows.reduce((n,x)=>n+x.points,0),bonuses};
}

// Older sessions did not track pool/museum counts. Never fabricate totals.
function countChange(s,key,n){
 if(!Number.isInteger(s[key]))return;
 if(s[key]+n<0)throw Error('Not enough objects in '+({aiHand:'the reserve',aiPool:'the Common Pool',aiMuseum:'the museum'}[key]||key)+'. Correct the tracker if the physical count differs.');
 s[key]+=n;
}
function moveObjects(s,from,to,n){
 if(tracked(s))throw Error('Select the specific inventory objects instead.');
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
 if(tracked(s))throw Error('Select the specific inventory objects instead.');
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
// A single physical Headline is active; preserve older saves' field values
// until the user records the current card. Unsupported effects stay on the table.
const headlines=[
 {id:'none',label:'None / other (resolve manually)',short:'None / manual'},
 {id:'expert-discount',label:'A School at the Museum · Experts cost −1',short:'Experts −1'},
 {id:'expert-surcharge',label:'Mysterious Death · Experts cost +1',short:'Experts +1'},
 {id:'no-deploy',label:'Archaeologists · No deployments',short:'No deployments',module:'archEnabled'},
 {id:'extra-cost',label:'Archaeologists · Deployment costs +1',short:'Deployment +1',module:'archEnabled'},
 {id:'rebate',label:'Archaeologists · Gain 1 Prestige on deployment',short:'Deployment rebate',module:'archEnabled'},
 {id:'market-closed',label:'Black Market · Purchases prohibited',short:'Market closed',module:'marketEnabled'},
 {id:'market-discount',label:'Black Market · Additional price −1',short:'Market −1',module:'marketEnabled'}
];
function headlineChoices(s){return headlines.filter(h=>!h.module||s[h.module]);}
function currentHeadline(s){
 const effects=new Set();
 if(s.headline&&s.headline!=='none'&&headlineChoices(s).some(h=>h.id===s.headline))effects.add(s.headline);
 if(s.marketEnabled&&s.marketClosed)effects.add('market-closed');
 if(s.marketEnabled&&s.marketModifier===-1)effects.add('market-discount');
 return effects.size>1?'multiple':effects.values().next().value||'none';
}
function setHeadline(s,id){
 if(!headlineChoices(s).some(h=>h.id===id))throw Error('Select the current Headline.');
 s.headline=id;s.marketClosed=id==='market-closed';s.marketModifier=id==='market-discount'?-1:0;
}
function expertCostModifier(s){return s.headline==='expert-discount'?-1:s.headline==='expert-surcharge'?1:0;}
function expertRecruitCost(s,printed){return Math.max(0,printed+expertCostModifier(s));}
function deployPrice(s,slot){return Math.max(0,(slot==='entry'?2:['favour','prestige','access'].includes(slot)?4:6)+(s.headline==='extra-cost'?1:0)-Number(hasExpert(s,'arch-discount')))}
// Experimental strategic plan: do not choose a cheap entry just because it is affordable.
function legacyArchTarget(s){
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
// Strategic expedition choices use the same scoring tables as final scoring.
// Consider registered hand as future supply, but never count it as scored VP.
function regionOpportunities(s){
 const r=rivals[s.rival],museum=s.inventory?.aiMuseum||[],held=[...museum,...(s.inventory?.aiHand||[])];
 return civilizations.map((civs,i)=>{
  let score=0;
  for(const [domain,weight] of [[r.d1,1.65],[r.d2,1]]){
   const count=collectionSize(s,domain,held);
   if(count>=domTable.length-1)continue;
   const missing=civs.filter(c=>civilizationDomains[c].includes(domain)&&!held.some(x=>x.civ===c&&x.domain===domain)).length;
   score+=missing*weight*(1+0.35*collectionPotential(s,domain,count));
  }
  // Also recognize substantial non-priority collections already underway.
  for(const domain of domains.filter(d=>d!==r.d1&&d!==r.d2)){
   const count=collectionSize(s,domain,held);
   if(count<2||count>=domTable.length-1)continue;
   const missing=civs.filter(c=>civilizationDomains[c].includes(domain)&&!held.some(x=>x.civ===c&&x.domain===domain)).length;
   score+=0.16*missing*collectionGain(s,domain,count);
  }
  for(const civ of civs.filter(c=>c!==r.name)){
   const count=collectionSize(s,civ,held);if(count>=2)score+=0.2*collectionGain(s,civ,count);
  }
  if(i===r.region)score+=3+0.4*collectionPotential(s,r.name,collectionSize(s,r.name,held));
  return score;
 });
}
// Payment objects are not free: a duplicate priority-domain card has no
// domain gain, but a duplicate of the rival's civilization can still score.
function paymentOpportunity(s,c,planned=exhibitPlan(s)){
 const museum=s.inventory?.aiMuseum||[],projected=[...museum,...planned.filter(x=>x.id!==c.id)];
 const relevant=objectRank(s,c,projected)<=2||usefulCollection(s,c,projected);
 return c.value*(relevant?1:0.5)+(relevant?0.65*objectFit(s,c,projected)+Number(isMasterpiece(c)):0);
}
function paymentOpportunityTotal(s,p){
 return p.prestige+(s.enhanced&&Number.isFinite(p.loss)?p.loss:p.cards.reduce((n,c)=>n+paymentOpportunity(s,c),0));
}
function strategicDeployments(s){
 if(!s.archEnabled||!tracked(s))return [];
 const headline=s.headline==='no-deploy'?'none':s.headline,live={...s,headline},h=futureRivalTurns(s),used=tokensUsed(s,'ai'),remaining=10-used;
 const demand=regionOpportunities(s),opened=s.arch.filter(a=>a.ai.entry).length,total=spendableTotal(s),r=rivals[s.rival];
 const time=h/4,options=[],paymentCache=new Map();
 for(let region=0;region<regions.length;region++){
  const a=s.arch[region].ai,b=s.arch[region].you,control=b.final?7:15;
  const regionalExpert=expansionExperts.find(e=>e.kind==='regional'&&e.region===region);
  for(const slot of ['entry','prestige','access','vp','cash']){
   if(!legalDeploy(live,region,slot))continue;
   const cost=deployPrice(live,slot),rewards=deploymentRewards(live,region,slot);
   if(!paymentCache.has(cost))paymentCache.set(cost,investmentOptions(live,cost).sort((x,y)=>paymentOpportunityTotal(s,x)-paymentOpportunityTotal(s,y)||x.prestige-y.prestige||x.overpay-y.overpay||x.loss-y.loss||x.cards.length-y.cards.length)[0]||null);
   const payment=paymentCache.get(cost);
   const expertVP=regionalExpert&&hasExpert(s,regionalExpert.id)?2:0;
   let benefit=expertVP+rewards.headlinePrestige+rewards.expertPrestige;
   if(slot==='entry'){
    // Access unlocks new missing pairs. Diminishing returns prevent indiscriminate
    // expansion; an opponent's entry is useful but costs Prestige each time.
    const coverage=opened<=1?1:opened===2?0.66:0.42;
    benefit+=time*(2.3+1.20*demand[region])*coverage*(b.entry?0.88:1);
    if(remaining<=2&&s.arch.some(x=>x.ai.mid&&!x.ai.final))benefit-=4;
   }else if(slot==='prestige'||slot==='access'){
    // This tier unlocks control. Credit only a discounted fraction of possible
    // final VP, with time, marker and resource constraints.
    const canFinish=remaining>=3&&h>0;
    const funding=Math.min(1,(Math.max(0,total-cost)+2*h)/Math.max(1,deployPrice(live,'vp')));
    benefit+=(canFinish?0.36*(control+4)*Math.min(1,h/2)*funding:0);
    const share=demand[region]/Math.max(1,demand.reduce((n,v,j)=>n+(s.arch[j].ai.entry?v:0),0));
    benefit+=slot==='prestige'?h*Math.max(0.25,share)*1.25:time*(1+0.12*demand[region]);
    if(region===r.region&&h>0)benefit+=1;
   }else{
    benefit+=rewards.controlVP+rewards.finalVP+rewards.cashPrestige;
    // Cash is worth more before the end if it can finance another investment.
    if(slot==='cash'&&h>=2&&remaining>2)benefit+=2;
   }
   const expense=payment?paymentOpportunityTotal(s,payment):cost;
   const score=benefit-expense;
   if(score>0)options.push({region,slot,cost,payment,score,benefit});
  }
 }
 return options.sort((a,b)=>b.score-a.score||b.benefit-a.benefit||a.cost-b.cost||a.region-b.region);
}
function chooseStrategicDeployment(s){
 const plans=strategicDeployments(s),best=plans[0],affordable=plans.find(p=>p.payment);
 if(!best)return null;
 // Save for a high-return final placement when only a small shortfall remains
 // and the rival already has broad access. Otherwise use an affordable move.
 const broad=s.arch.filter(a=>a.ai.entry).length>=2;
 if(!best.payment&&broad&&['vp','cash'].includes(best.slot)&&futureRivalTurns(s)>0&&best.cost-spendableTotal(s)<=2&&(!affordable||best.score-affordable.score>=4))return best;
 return affordable||best;
}
function archTarget(s){
 if(!s.enhanced||!tracked(s))return legacyArchTarget(s);
 const best=chooseStrategicDeployment(s);
 return best?{region:best.region,slot:best.slot,cost:best.cost}:null;
}
// Payment candidates are user-reported unprotected physical reserve cards. Retain
// at least two objects for the forthcoming regular exhibition. Find a feasible
// subset before spending Prestige; then minimize overpayment and card count.
function investmentPlan(s,cost,reserve=0,opts={}){return investmentOptions(s,cost,reserve,opts)[0]||null;}
function investmentOptions(s,cost,reserve=0,opts={}){
 if(!Number.isInteger(cost)||cost<0)return [];
 if(tracked(s)){
  const cards=opts.ignoreExhibit?discardOrder(s):spendableCards(s),cash=Math.max(0,Math.min(s.aiPrestige-reserve,opts.cashLimit??Infinity)),total=cards.reduce((n,c)=>n+c.value,0)+s.aiPrestige;
  const dp=new Map([[0,{cards:[],loss:0}]]),museum=s.inventory.aiMuseum,planned=s.enhanced?exhibitPlan(s):[];
  for(const c of cards){
   const loss=s.enhanced?paymentOpportunity(s,c,planned):(5-objectRank(s,c,museum))*10+objectFit(s,c,museum);
   for(const [sum,chosen] of [...dp].reverse()){
    const next=sum+c.value;if(next>cost+4)continue;
    const candidate={cards:[...chosen.cards,c],loss:chosen.loss+loss},old=dp.get(next);
    if(!old||candidate.loss<old.loss||candidate.loss===old.loss&&candidate.cards.length<old.cards.length)dp.set(next,candidate);
   }
  }
  const plans=[];for(const [sum,choice] of dp){const prestige=Math.max(0,cost-sum);if(prestige<=cash&&total-sum-prestige>=(opts.reserveTotal||0))plans.push({cost,prestige,cards:choice.cards,overpay:Math.max(0,sum-cost),loss:choice.loss});}
  return plans.sort((a,b)=>a.prestige-b.prestige||a.overpay-b.overpay||a.loss-b.loss||a.cards.length-b.cards.length);
 }
 const cards=(s.investmentCards||[]).map((c,i)=>({...c,i})).sort((a,b)=>rivals[s.rival].discard.indexOf(a.region)-rivals[s.rival].discard.indexOf(b.region)||a.value-b.value||a.i-b.i);
 const max=Math.max(0,Math.min(s.aiHand-2,cards.length)),cash=Math.max(0,s.aiPrestige-reserve),dp=Array.from({length:max+1},()=>new Map());
 dp[0].set(0,[]);
 for(const c of cards){for(let n=max;n>0;n--)for(const [sum,chosen] of dp[n-1]){const total=sum+c.value;if(total<=cost+4&&!dp[n].has(total))dp[n].set(total,[...chosen,c]);}}
 const plans=[];for(const m of dp)for(const [total,chosen] of m){const prestige=Math.max(0,cost-total);if(prestige<=cash)plans.push({cost,prestige,cards:chosen,overpay:Math.max(0,total-cost)});}
 return plans.sort((a,b)=>a.prestige-b.prestige||a.overpay-b.overpay||a.cards.length-b.cards.length);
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
 if(tracked(s)){
  if(new Set(plan.cards.map(c=>c.id)).size!==plan.cards.length||plan.cards.some(c=>!s.inventory.aiHand.some(x=>x.id===c.id&&x.value===c.value)))throw Error('Payment objects changed; recalculate.');
  for(const c of plan.cards)transferObject(s,'aiHand',s.mode==='advanced'?'aiPool':'external',c.id);
  s.aiPrestige-=plan.prestige;return plan;
 }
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
function expeditionForecast(s,horizon=futureRivalTurns(s)){
 const future=horizon,sim=JSON.parse(JSON.stringify(s)),placements=[];
 if(!s.enhanced||!s.archEnabled)return {future,placements,counts:[0,0,0,0]};
 // An Expert recruited before the expedition may affect this turn's deployment.
 const today=!!(s.priorityCurrent!=null&&investmentAhead(s,'deploy')&&!s.deployDone);
 for(let turn=today?0:1;turn<=future;turn++){
  if(turn>0){
   if(turn===1&&tracked(sim)&&sim.current!=null){
    const planned=exhibitPlan(sim);
    for(const c of planned){transferObject(sim,'aiHand','aiMuseum',c.id);sim.aiScore+=c.value;sim.aiPrestige+=Number(isMasterpiece(c));}
    sim.current=null;sim.exhibited=0;
   }
   sim.headline='none';sim.aiPrestige+=2;sim.aiScore+=4;sim.youScore+=4;sim.deployDone=false;
  }
  const d=proposeDeploy(sim);
  if(!d)continue;
  placeAgent(sim,d.region,d.slot);
  placements.push({region:d.region,slot:d.slot,turn,cost:d.cost});
 }
 return {future,placements,counts:regions.map((_,i)=>placements.filter(p=>p.region===i).length)};
}
// Estimate the marginal final-scoring effect of a collection Expert. An Expert
// counts as one extra collection member, not as a printed-value exhibition.
// Common Pool objects are not scored until recovered: project at most one
// compatible, legal exchange using specific cards remaining after recruitment
// and the known regular exhibitions. Never count its payment objects twice.
function collectionExpertReturn(s,category,payment){
 const count=collectionSize(s,category),h=futureRivalTurns(s);
 const sim=JSON.parse(JSON.stringify(s)),originalPool=new Set(sim.inventory.aiPool.map(c=>c.id));
 applyInvestment(sim,payment);
 sim.aiExperts??=[];sim.aiExperts.push({category});
 const planned=exhibitPlan(sim);
 for(const c of planned){transferObject(sim,'aiHand','aiMuseum',c.id);sim.exhibited++;}
 const museum=sim.inventory.aiMuseum,hand=sim.inventory.aiHand;
 const plannedCount=collectionSize(sim,category)-1;
 const heldCount=collectionSize(sim,category,h>0?[...museum,...hand]:museum)-1;
 const immediate=collectionGain(s,category,count),plannedGain=collectionGain(s,category,plannedCount);
 let poolCount=heldCount,poolObject=null;
 if(s.mode==='advanced'&&hand.length){
  // The Expert itself can unlock relevance for an exchange. Subtract its
  // contribution when calculating the projected count without the Expert.
  for(const c of sim.inventory.aiPool){
   if(!originalPool.has(c.id)||!improves(sim,c,category,museum))continue;
   const exchange=poolObjectPlan(sim,c,'ai');if(!exchange)continue;
   const remaining=hand.filter(x=>!exchange.payment.cards.some(p=>p.id===x.id));
   const projected=collectionSize(sim,category,[...museum,c,...(h>0?remaining:[])])-1;
   if(projected>poolCount){poolCount=projected;poolObject=c;}
  }
 }
 const growth=h>0&&heldCount<2?collectionPotential(s,category,heldCount)*Math.min(1,h/2):0;
 const gross=Math.max(immediate,plannedGain,0.8*collectionGain(s,category,heldCount),growth,poolObject?0.7*collectionGain(s,category,poolCount):0);
 return {count,plannedCount,heldCount,poolCount,poolObject,immediate,gross,benefit:gross-paymentOpportunityTotal(s,payment)};
}
function expertEvaluation(s,offers){
 const goals=[rivals[s.rival].name,rivals[s.rival].d1,rivals[s.rival].d2],base=expeditionForecast(s),early=Math.max(s.aiScore,s.youScore)<35;
 return offers.map((o,i)=>{
  const cost=expertRecruitCost(s,o.cost),item={...o,printedCost:o.cost,cost,i,label:expertLabel(o.category),rank:goals.indexOf(o.category),benefit:0,payment:null,reason:''};
  const e=expansionExperts.find(x=>x.id===o.category),isCollection=domains.includes(o.category)||rivals.some(r=>r.name===o.category);
  if(!e&&!isCollection)return {...item,reason:'No supported Expert selected.'};
  if(!e&&item.rank===-1&&!tracked(s))return {...item,reason:'Register the rival inventory to evaluate off-priority Experts.'};
  if(e&&(!expertEnabled(s,e)||hasExpert(s,e.id)))return {...item,reason:'Expansion inactive or Expert already recruited.'};
  if(!e&&tracked(s)){
   // Evaluate each affordable payment alternative: spending the very object
   // that makes this collection viable can invalidate an apparent bargain.
   const priorityRank=item.rank===-1?3:item.rank;
   const plans=investmentOptions(s,cost,0,{reserveTotal:reservedDeployment(s)});
   if(!plans.length)return {...item,reason:'Cannot afford after reserving planned exhibitions and expedition funds.'};
   const estimates=plans.map(payment=>{
    const estimate=collectionExpertReturn(s,o.category,payment);
    const established=priorityRank<3||Math.max(estimate.count,estimate.plannedCount,estimate.heldCount,estimate.poolCount)>=2;
    return {payment,estimate,established,worthwhile:established&&estimate.benefit>0};
   }).sort((a,b)=>Number(b.worthwhile)-Number(a.worthwhile)||b.estimate.benefit-a.estimate.benefit||paymentOpportunityTotal(s,a.payment)-paymentOpportunityTotal(s,b.payment)||a.payment.prestige-b.payment.prestige||a.payment.overpay-b.payment.overpay);
   const {payment,estimate,established,worthwhile}=estimates[0];
   const reason=!established?'No viable collection yet.':worthwhile?'Collection scoring justifies recruitment: +'+estimate.immediate+' VP from current exhibits'+(estimate.poolObject?' and a recoverable '+cardLabel(estimate.poolObject)+' in the Common Pool.':'.'):'Estimated collection return does not justify the cost.';
   // Compare all collection Experts on estimated net value. The actual Rival
   // bonus is already included in collectionGain; priorities break equal returns.
   return {...item,...estimate,rank:0,priorityRank,payment:worthwhile?payment:null,reason};
  }
  // A new discount can lower the cash reserve for the next expedition.
  const sim=JSON.parse(JSON.stringify(s));
  if(e){sim.aiExperts??=[];sim.aiExperts.push({category:e.id,cost});}
  const payment=tracked(s)?purchasePlan(sim,cost):investmentPlan(s,cost,investmentReserve(sim));
  if(!payment)return {...item,reason:tracked(s)?'Cannot afford after reserving planned exhibitions and expedition funds.':'Cannot afford after protecting expedition funds and two objects.'};
  if(!e)return {...item,payment,reason:'Matches a Rival collection priority.'};
  applyInvestment(sim,payment);
  const forecast=expeditionForecast(sim);
  // Do not sacrifice a planned deployment in any region for a side purchase.
  const harmsPlan=tracked(s)?(base.placements.length>0&&!forecast.placements.some(p=>p.region===base.placements[0].region&&p.slot===base.placements[0].slot)):base.counts.some((n,j)=>forecast.counts[j]<n);
  if(e.kind==='regional'){
   const current=deployedCount(s,e.region),planned=forecast.counts[e.region],net=2*(current+planned)-cost;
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
 return expertEvaluation(s,offers).filter(o=>o.payment).sort((a,b)=>a.rank-b.rank||b.benefit-a.benefit||(a.priorityRank??a.rank)-(b.priorityRank??b.rank)||a.cost-b.cost||a.i-b.i)[0]||null;
}
function proposeDeploy(s){
 if(s.enhanced){if(s.deployDone||s.headline==='no-deploy')return null;if(tracked(s)){const d=chooseStrategicDeployment(s);return d?.payment?{region:d.region,slot:d.slot,cost:d.cost,payment:d.payment}:null;}const t=archTarget(s),payment=t&&investmentPlan(s,t.cost);return payment?{...t,payment}:null;}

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
// Archaeologists p. 3: middle Prestige is a recurring active-turn reward;
// final cash is immediate; control and final VP are scored only at game end.
function deploymentRewards(s,region,slot){
 const final=slot==='vp'||slot==='cash';
 return {cashPrestige:slot==='cash'?3:0,headlinePrestige:s.headline==='rebate'?1:0,
  expertPrestige:Number(hasExpert(s,'arch-prestige')),specialization:slot==='prestige'?1:0,
  finalVP:slot==='vp'?4:0,controlVP:final?(s.arch[region].you.final?7:15):0};
}
function explorationPrestigeBonus(s,region){
 return Number(s.archEnabled&&s.active==='ai'&&s.arch[region]?.ai.mid==='prestige');
}
function recordRivalAcquisition(s,region,card=null){
 if(s.phase!=='explore'||s.exploreDone)throw Error('Rival acquisition already resolved.');
 const x=access(s,region);if(!x.legal)throw Error('No legal archaeological access to that continent.');
 const bonusPrestige=explorationPrestigeBonus(s,region),before=s.aiPrestige;
 if(card)addObject(s,'aiHand',card);else s.aiHand++;
 if(s.enhanced){s.regionPicks??=[0,0,0,0];s.regionPicks[region]++;}
 s.aiPrestige-=x.cost;s.youPrestige+=x.cost;
 if(s.active==='you')s.youPrestige++;
 s.aiPrestige+=bonusPrestige;
 s.exploreDone=true;
 return s.exploreReceipt={region,bonusPrestige,borrowedFee:x.cost,prestigeBefore:before,prestigeAfter:s.aiPrestige};
}
function placeAgent(s,region,slot,who='ai'){
 if(!legalDeploy(s,region,slot,who))throw Error('That deployment is not legal.');
 let a=s.arch[region][who],b=s.arch[region][who==='ai'?'you':'ai'],receipt=null;
 if(who==='ai'){
  if(s.deployDone)throw Error('Rival deployment already resolved.');
  const cost=deployPrice(s,slot),rewards=deploymentRewards(s,region,slot),prestigeBefore=s.aiPrestige;
  let payment;
  if(s.enhanced){const t=proposeDeploy(s);if(!t||t.region!==region||t.slot!==slot)throw Error('Follow the planned affordable expedition.');payment=t.payment;applyInvestment(s,payment);}
  else {if(s.aiPrestige<cost)throw Error('Not enough Prestige.');payment={cost,cards:[],prestige:cost,overpay:0};s.aiPrestige-=cost;}
  s.deployDone=true;
  s.aiPrestige+=rewards.cashPrestige+rewards.headlinePrestige+rewards.expertPrestige;
  receipt={region,slot,cost,payment,rewards,expertPrestige:rewards.expertPrestige,prestigeBefore,prestigeAfter:s.aiPrestige};
 }
 if(slot==='entry')a.entry=true;
 else if(['favour','prestige','access'].includes(slot))a.mid=slot;
 else {a.final=slot;a.order=b.final?2:1;}
 return receipt;
}
function archBonus(s,who){return s.arch.reduce((n,x)=>n+(x[who].final?(x[who].order===1?15:7)+(x[who].final==='vp'?4:0):0),0)}
// Purchases from another curator transfer both access fee and any Prestige
// used for the price directly to that curator. Own-pool exchanges use cards.
function buyFromPool(s,from,value,cards,covered){
 if(tracked(s))throw Error('Select the specific inventory objects instead.');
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
// The market is an experimental investment, not a required purchase. Compare
// actual feasible payments against the same-horizon expedition forecast; use
// bounded opportunity estimates rather than treating hand cards as free VP.
function marketEvaluation(s,offer){
 if(!tracked(s)||!s.enhanced||!s.marketEnabled||s.active!=='ai'||s.phase!=='market'||s.marketBought||s.marketClosed)return {buy:false,reason:'No Black Market purchase available.'};
 const {civ,domain,value,position}=offer;
 if(!Number.isInteger(position)||position<0||position>5||(civ==='None')===(domain==='None'))throw Error('Choose a market space and exactly one printed category.');
 const card=normaliseCard({civ,domain,value,market:true}),category=card.civ||card.domain,r=rivals[s.rival],members=collectionSize(s,category);
 const relevance=marketEligibility(r,civ,domain,members),cost=rivalMarketCost(s,value,position);
 const result={value,position,civ,domain,members,cost,category,buy:false,reason:relevance};
 if(!relevance)return {...result,explanation:'Not a priority or a useful existing collection (at least two members).'};
 const plans=investmentOptions(s,cost,0,{reserveTotal:reservedDeployment(s)});
 if(!plans.length)return {...result,explanation:'Not affordable after protecting planned regular exhibitions and any reserved expedition funds.'};
 const baseEstimate=collectionEstimate(s),bonusValue=e=>e.bonuses.reduce((n,b)=>n+(b.qualifies?b.points:0),0),penaltyBefore=marketPenalty(s.aiMarketFavours,s.aiMarketExhibited,s.aiMarketDiscarded);
 const forecast=expeditionForecast(s),horizon=forecast.future,first=forecast.placements[0],
  tier=k=>['vp','cash'].includes(k)?'final':k==='entry'?'entry':'mid',
  projectedNetwork=f=>f.placements.filter(p=>tier(p.slot)==='final').reduce((n,p)=>n+((s.arch[p.region].you.final?7:15)+(p.slot==='vp'?4:0))/(1+p.turn),0);
 const priorityRank=[r.name,r.d1,r.d2].indexOf(category),growth=members<2&&horizon>0&&priorityRank>=0?[2,1.5,1][priorityRank]:0;
 const cashGain=marketExpertReward(s),threshold=1+Math.max(0,investmentOrder(s).indexOf('market'));
 const scored=plans.map(payment=>{
  const sim=JSON.parse(JSON.stringify(s));applyInvestment(sim,payment);addObject(sim,'aiMuseum',card);sim.aiScore+=value;sim.aiPrestige+=cashGain;
  const afterEstimate=collectionEstimate(sim),collectionVP=afterEstimate.total-baseEstimate.total,priorityVP=bonusValue(afterEstimate)-bonusValue(baseEstimate),
   penaltyDelta=marketPenalty(sim.aiMarketFavours,sim.aiMarketExhibited,sim.aiMarketDiscarded)-penaltyBefore;
  const cardCost=payment.loss;
  const after=expeditionForecast(sim,horizon),same=first&&after.placements.find(p=>p.region===first.region&&tier(p.slot)===tier(first.slot));
  const delay=first?(same?Math.max(0,same.turn-first.turn):null):0,
   lostNetworkVP=Math.max(0,projectedNetwork(forecast)-projectedNetwork(after)),
   deploymentRisk=Math.max(first&&!same?3:delay>0?2:0,Math.ceil(lostNetworkVP/2));
  const net=value+cashGain+collectionVP+priorityVP-payment.prestige-penaltyDelta;
  const score=net-cardCost+growth-deploymentRisk;
  return {payment,collectionVP,priorityVP,penaltyDelta,cashGain,cardCost,net,growth,score,threshold,delay,first,lostNetworkVP,deploymentRisk,afterPlacement:same||null};
 });
 const best=scored.sort((a,b)=>b.score-a.score||a.deploymentRisk-b.deploymentRisk||a.payment.prestige-b.payment.prestige||a.payment.overpay-b.payment.overpay||a.payment.loss-b.payment.loss||a.payment.cards.length-b.payment.cards.length)[0];
 const buy=best.score>=threshold;
 return {...result,...best,buy,explanation:buy?'Estimated return justifies the purchase.':best.deploymentRisk?'Preserve the expedition strategy; the market benefit does not justify the delay or lost network potential.':'Estimated return is too small for this purchase priority.'};
}
function validateDeck(s){let ids=[...s.deck,...s.discard,...(s.current===null?[]:[s.current])];return ids.length===s.included.length&&new Set(ids).size===ids.length&&s.included.every(x=>ids.includes(x))}
const engine={regions,domains,civilizations,civilizationDomains,collectionPoints,collectionGain,marginalCollection,regionOpportunities,strategicDeployments,tracked,normaliseCard,validateInventory,beginInventory,draftCard,finishInventory,discardDraftCard,editInventoryCard,removeInventoryCard,addObject,transferObject,cardLabel,isMasterpiece,collectionSize,objectRank,exhibitPlan,recordTrackedExhibit,discardOrder,spendableCards,spendableTotal,reservedDeployment,purchasePlan,poolObjectPlan,ownPoolPlan,trackedPoolPurchase,playerTrackedPurchase,collectionEstimate,rivals,actions,shuffle,makeDeck,newGame,draw,discardCurrent,priorityOrders,priorityCards,initPriorityDeck,validatePriorityDeck,drawPriority,discardPriority,investmentOrder,investmentAhead,access,priority,rankCandidates,tokensUsed,legalDeploy,headlineChoices,currentHeadline,setHeadline,expertCostModifier,expertRecruitCost,deployPrice,archTarget,investmentPlan,investmentReserve,applyInvestment,expansionExperts,expertEnabled,expertLabel,hasExpert,expertBonus,deployedCount,expeditionForecast,futureRivalTurns,expertEvaluation,expertPlan,proposeDeploy,placeAgent,deploymentRewards,explorationPrestigeBonus,recordRivalAcquisition,archBonus,buyFromPool,marketEligibility,marketCost,rivalMarketCost,marketExpertReward,marketPenalty,marketEvaluation,validateDeck,countChange,moveObjects,playerPoolPurchase,playerBorrow};
if(typeof module!=='undefined')module.exports=engine;else root.Engine=engine;
})(typeof globalThis!=='undefined'?globalThis:this);
