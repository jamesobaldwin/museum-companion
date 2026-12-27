'use strict';
const E=window.Engine, app=document.getElementById('app'), KEY='museum-tabletop-v1';
const $=id=>document.getElementById(id), esc=v=>String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const civs=E.rivals.map(r=>r.name);
let s=null, undo=[], screen='game', modal=null, phaseDraft=null, message='', setup={mode:'advanced',difficulty:'standard',arch:false,market:false,enhanced:false,rival:'random',home:0};
try {let data=JSON.parse(localStorage.getItem(KEY)||'null');if(data&&valid(data.state)){s=data.state;undo=Array.isArray(data.undo)?data.undo.slice(-20):[]}}catch(e){}
function valid(x){return x&&x.schema===1&&x.rival>=0&&x.rival<12&&Array.isArray(x.deck)&&Array.isArray(x.arch)&&x.arch.length===4&&x.included&&E.validateDeck(x)&&E.validatePriorityDeck(x)&&E.validateInventory(x)&&['normal','advanced'].includes(x.mode)}
function save(){try{localStorage.setItem(KEY,JSON.stringify({state:s,undo}));$('saveStatus').textContent=s?'Progress saved on this browser.':''}catch(e){$('saveStatus').textContent='Browser storage unavailable. Export a backup before leaving.'}}
function clone(x){return JSON.parse(JSON.stringify(x))}
function change(fn,log){if(!s)return;const previous=clone(s);try{fn();if(!E.validateDeck(s)||!E.validatePriorityDeck(s)||!E.validateInventory(s))throw Error('Deck or inventory is inconsistent.');undo.push(previous);undo=undo.slice(-20);if(log)s.logs.unshift('R'+s.round+' · '+log);s.logs=s.logs.slice(0,80);message='';save();render()}catch(e){s=previous;message=e.message;render()}}
function bump(key,n){change(()=>{s[key]=Math.max(0,(s[key]||0)+Number(n))},key+' '+(Number(n)>0?'+':'')+n)}
const opt=(a,v)=>a.map((x,i)=>{let [val,label]=Array.isArray(x)?x:[x,x];return '<option value="'+esc(val)+'" '+(String(val)===String(v)?'selected':'')+'>'+esc(label)+'</option>'}).join('');
const regionOpts=v=>opt(E.regions.map((r,i)=>[i,r]),v);
const btn=(label,action,extra='',cls='')=>'<button class="'+cls+'" data-action="'+action+'" '+extra+'>'+esc(label)+'</button>';
const select=(id,options,label)=>'<div class="field"><label for="'+id+'">'+label+'</label><select id="'+id+'">'+options+'</select></div>';
const number=(id,n,label,min=0,max=999)=>'<div class="field"><label for="'+id+'">'+label+'</label><input id="'+id+'" type="number" inputmode="numeric" min="'+min+'" max="'+max+'" step="1" value="'+esc(n)+'"></div>';
function int(id,min=0,max=999){const el=$(id),v=Number(el?.value);if(!el||el.value===''||!Number.isInteger(v)||v<min||v>max)throw Error('Enter a whole number between '+min+' and '+max+'.');return v}
const primary=(label,action,extra='')=>btn(label,action,extra,'primary');
const explain=(t,warn=false)=>'<div class="callout '+(warn?'warn':'')+'">'+t+'</div>';
function setupView(){
 return '<section class="setup"><div class="hero"><div class="eyebrow">Physical game · Digital assistant</div><h1>Start a solo session</h1><p class="lead">Manage the rival’s action deck, reference priorities, track progress and follow the turn sequence while playing on your physical table.</p></div><div class="card"><h2>Game settings</h2><div class="fields">'+select('mode',opt([['normal','Normal · no Common Pool'],['advanced','Advanced · Common Pool + discards']],setup.mode),'Solo rules')+select('difficulty',opt([['standard','Complete deck · 17 instructions'],['easy','Gentler · omit the 4'],['hard','Tougher · omit all 2s']],setup.difficulty),'Action deck')+select('rival',opt([['random','Random rival'],...E.rivals.map((r,i)=>[i,r.name])],setup.rival),'Rival focus')+'</div><div class="sectionline"></div><h2>Expansion variants</h2><p class="small">Experimental automa adaptations. Leave all variants off to use the official solo procedures.</p><label class="check"><input id="arch" type="checkbox" '+(setup.arch?'checked':'')+'>The Archaeologists</label><label class="check"><input id="market" type="checkbox" '+(setup.market?'checked':'')+'>The Black Market</label><label class="check"><input id="enhanced" type="checkbox" '+(setup.enhanced?'checked':'')+'>Strategic rival (experimental: smarter expeditions, Experts, extra market exhibitions)</label><div id="homefield" '+(!setup.arch?'hidden':'')+'>'+select('home',regionOpts(setup.home),'Your free starting expedition')+'</div>'+explain('You go first. Prepare the physical table for two players; give each curator four starting objects. The rival receives no Favour card.')+primary('Begin session','start')+(s?'<p class="small tight">Starting a new session replaces the current save.</p>'+btn('Return to existing session','resume'):'')+'<details><summary>Restore a saved session</summary><p class="small">Import a backup previously exported from this app.</p><input type="file" accept="application/json,.json" id="restore"></details></div></section>';
}
function rulesView(){return '<div class="hero"><div class="eyebrow">Reference</div><h1>Rules &amp; sources</h1><p class="lead">Official solo procedures are kept separate from experimental expansion behaviour.</p></div><div class="layout"><div class="stack"><section class="card"><h2>Official solo</h2><ul><li>Use a two-player setup. Give each player four objects; the human begins.</li><li>The rival acquires one object on both turns whenever possible. Apply his selected priorities, then highest value; consider useful collection fit when tied.</li><li>Whenever a non-active curator takes an object during exploration, the active curator gains one Prestige.</li><li>The rival has no hand limit or Favour cards. Regular exhibitions are free; score their values and grant a Prestige token for each regular value-5 masterpiece. Black Market objects do not earn masterpiece Prestige.</li><li>Normal: no Common Pool for the rival and no Prestige purchases. Advanced: after free exhibits, consider useful purchases/exchanges from either Common Pool. Use cards before Prestige where possible; pay another player’s Prestige fee as applicable. Then resolve marked discard.</li><li>Public Opinion blocks its slot until the following end-of-turn reset. The rival does not suffer its scoring penalty.</li></ul><p class="small">Written rules take precedence over tutorial demonstration order. The supplied 2020 file uses X for a single discard. A deck recycle when exhausted is an app convention; the app shows it explicitly.</p></section><section class="card"><h2>Experimental rules</h2><h3>Strategic rival (optional)</h3><p>With registered inventory, compare all affordable legal placements using missing civilization/domain pairs, collection scoring, network VP, income, remaining turns and markers. Open useful continents early and complete profitable networks; save when a valuable final placement is nearly affordable. Count-only sessions retain the previous home-first planner. After Exploration, draw one Action card and one spending-priority card from an independent shuffled 24-card deck (four of each of six permutations). Resolve enabled purchases in the drawn order. Earlier purchases have first use of available funds; once the expedition step has passed, reserve up to the next deployment cost in combined spendable object value and Prestige (Prestige only in count-only sessions). Choose low-opportunity-cost payment objects and Prestige, protecting the specific planned regular exhibitions when inventory is registered (otherwise retaining two objects). At most one Expert and one extra market exhibit per own turn. With a registered inventory, evaluate a market object before purchase; the strategic score balances collection growth, Prestige, exact payment objects, reputation and projected expeditions. A market-first draw does not compel a marginal purchase. Expansion economic Experts apply their benefits automatically. Regional Experts require positive projected VP minus printed cost and must preserve the expedition plan. The forecast assumes two Prestige and four score progress per future own turn, up to four turns, with no future unknown payment cards. Only actual entry, specialization and final deployment spaces count for Expert VP, not the separate control-bonus marker. These are balance-test rules, not official.</p><h3>Original expansion variant</h3><h3>Archaeologists</h3><p>Both sides use access restrictions and borrowing fees. The rival starts in the continent associated with his civilization objective. Once on his own turn, he may make a paid deployment. This helper uses Prestige only for his deployment, including in Normal mode, and skips Favour specialization because he cannot use Favours. Priority: affordable completion bonuses, home access and Prestige specialization, then uncovered continents. Track the physical board and correct any event effects manually.</p><h3>Black Market</h3><p>One paid Object purchase maximum on the rival’s turn, consuming one regular exhibition allowance. He buys objects matching his fixed civilization or domain objectives, or completing/extending a scoring collection of at least three matching objects. He uses Prestige only, avoids Favour purchases and does not draw market bonus cards at ten-point thresholds. Archaeological deployment occurs first. Select any market object before the Action card is revealed at the Exhibition step; the purchase is canceled without payment if the card allows zero exhibitions. Apply the physical market discounts and refill after purchases and both players’ turns. Endgame reputation penalty is separate from Public Opinion.</p><p class="small">These are proposed, untested house rules, not publisher-approved expansion solo rules.</p></section></div><section class="card"><h2>Source checks</h2><ul><li><a href="https://boardgamegeek.com/filepage/198613" target="_blank" rel="noopener">Publisher’s print-and-play file</a> — supplied April 2020 copy; 12 rival profiles and 17 action records checked.</li><li><a href="https://boardgamegeek.com/filepage/198614" target="_blank" rel="noopener">Solo rules</a> and <a href="https://tesera.ru/images/items/1525945/MUSEUM_KS-Exclusives-Rules_EN.pdf" target="_blank" rel="noopener">Kickstarter booklet</a>.</li><li><a href="https://tesera.ru/images/items/1525943/MUSEUM_CoreGame-Rules_EN_LowDef.pdf" target="_blank" rel="noopener">Core rules</a>.</li><li>Supplied French Archaeologists rulebook, board photograph, corrected civilization/domain reference and collection VP table.</li><li><a href="https://tesera.ru/images/items/1526101/MUSEUM_BlackMarket-Rules_EN.pdf" target="_blank" rel="noopener">Black Market rulebook</a>, supplied board photo, and <a href="https://www.rulespal.com/museum/faq/black-market-row-five-or-six" target="_blank" rel="noopener">six-space correction</a>.</li><li><a href="https://www.youtube.com/watch?v=TkCA9b1JSLI" target="_blank" rel="noopener">Official tutorial</a> (supplied transcript).</li></ul><p class="small">This app is an original session manager, not a digital edition of the game. No source artwork or card images are distributed.</p>'+primary('Return','resume')+'</section></div>';
}
function phases(){
 if(s.active==='you')return ['explore','player','reset'];
 const awaiting=s.enhanced&&s.phase==='explore'&&s.priorityCurrent==null;
 return ['explore',...(awaiting?['priorities-draw']:E.investmentOrder(s)),'exhibit',...(s.mode==='advanced'?['pool','discard']:[]),'reset'];
}
const phaseNames={explore:'Exploration',player:'Your actions','priorities-draw':'Draw & purchases',deploy:'Expedition',experts:'Experts',market:'Market',exhibit:'Exhibit',pool:'Common Pools',discard:'Discard',reset:'Reset'};
const spendingLabel=p=>({deploy:'Expedition',experts:'Experts',market:'Black Market'}[p]);
function prioritySummary(){
 if(!s.enhanced||s.active!=='ai')return '';
 if(s.priorityCurrent!=null)return '<p class="small"><strong>Spending priorities:</strong> '+E.investmentOrder(s).map((p,i)=>(i+1)+'. '+spendingLabel(p)).join(' → ')+'</p>';
 return s.priorityLegacy?'<p class="small">Finishing this turn in the previous fixed order. Priority draws begin next rival turn.</p>':'';
}
function revealAction(){
 if(s.current!==null)return E.actions[s.current];
 const recycled=!s.deck.length,c=E.draw(s);
 if(recycled)s.logs.unshift('R'+s.round+' · Recycled action deck');
 s.logs.unshift('R'+s.round+' · Action: '+c.exhibit+' exhibitions, '+(s.mode==='advanced'?c.discard:0)+' discard');
 return c;
}
function beginStrategicTurn(){
 revealAction();
 E.initPriorityDeck(s);
 const recycled=!s.priorityDeck.length;
 E.drawPriority(s);
 if(recycled)s.logs.unshift('R'+s.round+' · Recycled spending-priority deck');
 s.logs.unshift('R'+s.round+' · Spending priority: '+E.investmentOrder(s).map(spendingLabel).join(' → '));
 enterPhase(phases()[1]);
}
function recordMarket(m,c){
 if(!s.enhanced&&c.exhibit<=s.exhibited){
  s.marketReceipt={...m,purchased:false};s.logs.unshift('R'+s.round+' · Market selection canceled: no exhibition slots');return;
 }
 if(s.enhanced)E.applyInvestment(s,m.payment);else s.aiPrestige-=m.cost;
 s.aiScore+=m.value;
 const expertPrestige=E.marketExpertReward(s);s.aiPrestige+=expertPrestige;
 if(s.inventory)E.addObject(s,'aiMuseum',{civ:m.civ,domain:m.domain,value:m.value,market:true});else{s.aiMarketExhibited++;E.countChange(s,'aiMuseum',1);}s.marketBought=true;if(!s.enhanced)s.exhibited++;
 s.marketReceipt={...m,purchased:true,expertPrestige};
 s.logs.unshift('R'+s.round+' · Purchased market object for '+m.cost+' total cost');
}
// In original solo/legacy turns, reveal the action only at Exhibition.
function enterPhase(phase,marketChoice=null){
 s.phase=phase;
 if(phase!=='exhibit')return;
 const c=revealAction();
 if(marketChoice)recordMarket(marketChoice,c);
}
function nextPhase(){
 if(s.active==='ai'&&s.enhanced&&s.phase==='explore'&&s.priorityCurrent==null){
  if(!s.exploreDone)throw Error('Resolve exploration first.');
  change(()=>beginStrategicTurn(),'Finished Exploration · drew both decks');return;
 }
 let p=phases(),i=p.indexOf(s.phase);
 if(i===p.length-1){finishTurn();return;}
 if(s.enhanced&&s.phase==='deploy'&&E.proposeDeploy(s))throw Error('Record the planned deployment before continuing.');
 if(s.enhanced&&s.inventory&&s.phase==='market'&&s.marketOffer&&!s.marketClosed&&!s.marketBought&&E.marketEvaluation(s,s.marketOffer).buy)throw Error('Record the recommended market purchase or evaluate another object before continuing.');
 if(s.enhanced&&s.phase==='experts'&&(!(s.expertOffers||[]).length||!expertOffersCurrent()||E.expertPlan(s,s.expertOffers)))throw Error('Evaluate the available Experts and recruit the recommended one before continuing.');
 if(s.phase==='exhibit'&&(s.current===null||(s.exhibited<E.actions[s.current].exhibit&&s.aiHand>0)))throw Error('Resolve the exhibitions before continuing.');
 change(()=>enterPhase(p[i+1]),'Finished '+phaseNames[p[i]]);
}
function finishTurn(){change(()=>{
 if(s.active==='ai'){E.discardCurrent(s);E.discardPriority(s);s.priorityLegacy=false;}
 if(s.finalRound===null&&(s.youScore>=50||s.aiScore>=50))s.finalRound=s.active==='you'?'ai':'you';
 else if(s.finalRound===s.active){s.finished=true;return}
 if(s.active==='you')s.active='ai';else{s.active='you';s.round++}
 s.phase='explore';s.exploreDone=false;s.exploreReceipt=null;s.playerTook=false;s.youTaken=false;s.youBorrowed=false;s.lastYouPoolReceipt=null;s.youPoolPurchases=0;s.exhibited=0;s.lastExhibitReceipt=null;s.lastPoolReceipt=null;s.poolPurchaseCount=0;s.marketReceipt=null;s.marketOffer=null;s.marketBought=false;s.deployDone=false;s.investmentCards=[];s.expertOffers=[];s.expertReceipt=null;s.deployReceipt=null;s.poolOffer=null;
 },'Reset complete')}
function showCount(n){return Number.isInteger(n)?n:'—'}
function metric(label,n){return '<span class="metric"><b>'+showCount(n)+'</b><span>'+label+'</span></span>'}
function panelButton(id,title,summary){return '<button class="panel-tile" data-action="panel" data-panel="'+id+'"><span class="tile-title">'+title+' <span aria-hidden="true">↗</span></span><span class="tile-summary">'+summary+'</span></button>'}
const zoneNames={aiHand:'Hand',aiMuseum:'Museum',aiPool:'Common Pool',external:'Outside rival inventory'};
const inventoryZones=()=>['aiHand','aiMuseum',...(s.mode==='advanced'?['aiPool']:[])];
let inventoryZone='aiHand',inventoryEdit=null,tradeDraft={ids:[],payments:[]};
const placeholder=(label,items)=>[['',label],...items];
// Restrict new regular entries to the three printed domains for this civilization.
 // Preserve an existing legacy entry for correction rather than invalidating a save.
function cardDomains(civ,domainOnly,existing=''){
 const allowed=domainOnly?E.domains:E.civilizationDomains[civ]||[];
 return [...allowed,...(existing&&!allowed.includes(existing)?[existing]:[])];
}
function cardForm(prefix,{region='',market=false,card=null}={}){
 const type=card?.market?(card.civ?'market-civ':'market-domain'):'base',domainOnly=type==='market-domain',civOnly=type==='market-civ';
 if(card)region=card.region??'';
 const field=(suffix,items,value,label,disabled=false)=>'<div class="field"><label for="'+prefix+suffix+'">'+label+'</label><select id="'+prefix+suffix+'" '+(disabled?'disabled':'')+'>'+opt(items,value)+'</select></div>';
 return '<div class="fields card-entry">'+(market?field('Type',[['base','Regular Object'],['market-civ','Black Market · civilization'],['market-domain','Black Market · domain']],type,'Object type'):'<input type="hidden" id="'+prefix+'Type" value="base">')+
 field('Region',placeholder('Choose continent',E.regions.map((r,i)=>[i,r])),region,'Continent',domainOnly)+
 field('Civ',placeholder('Choose civilization',region===''?[]:E.civilizations[Number(region)]),card?.civ||'','Civilization',domainOnly||region==='')+
 field('Domain',placeholder('Choose domain',cardDomains(card?.civ,domainOnly,card?.domain)),card?.domain||'','Domain',civOnly||!domainOnly&&!card?.civ)+'</div><label>Printed value</label><input id="'+prefix+'Value" type="hidden" value="'+esc(card?.value??'')+'"><div class="value-buttons">'+[1,2,3,4,5].map(v=>btn(v,'card-value','data-prefix="'+prefix+'" data-value="'+v+'" aria-pressed="'+(card?.value===v)+'"',card?.value===v?'primary':'')).join('')+'</div>';
}
function setCardValue(prefix,value){
 const el=$(prefix+'Value');if(!el)return;el.value=value;
 for(const b of document.querySelectorAll('[data-action="card-value"][data-prefix="'+prefix+'"]')){
  const selected=String(b.dataset.value)===String(value);b.setAttribute('aria-pressed',String(selected));b.classList.toggle('primary',selected);
 }
}
function updateCardCascade(prefix,changed,values=null){
 const type=$(prefix+'Type'),region=$(prefix+'Region'),civ=$(prefix+'Civ'),domain=$(prefix+'Domain');if(!type||!region||!civ||!domain)return;
 if(values)type.value=values[prefix+'Type']||'base';
 const t=type.value,domainOnly=t==='market-domain',civOnly=t==='market-civ';
 if(values)region.value=values[prefix+'Region']??'';
 region.disabled=domainOnly;if(domainOnly)region.value='';
 if(changed==='Type'&&!values){region.value='';}
 const civValue=values?values[prefix+'Civ']||'':changed==='Civ'?civ.value:changed==='Domain'?civ.value:'';
 civ.innerHTML=opt(placeholder('Choose civilization',region.value===''?[]:E.civilizations[Number(region.value)]||[]),civValue);
 civ.value=civValue;civ.disabled=domainOnly||region.value==='';if(civ.disabled)civ.value='';
 domain.disabled=civOnly||!domainOnly&&!civ.value;
 const domainValue=values?values[prefix+'Domain']||'':changed==='Domain'?domain.value:'';
 domain.innerHTML=opt(placeholder('Choose domain',cardDomains(civ.value,domainOnly,domainValue)),domainValue);
 domain.value=domain.disabled?'':domainValue;
 if(values)setCardValue(prefix,values[prefix+'Value']||'');else if(changed!=='Domain')setCardValue(prefix,'');
}
function readCard(prefix){
 const t=$(prefix+'Type')?.value||'base',region=$(prefix+'Region')?.value,civ=$(prefix+'Civ')?.value,domain=$(prefix+'Domain')?.value,value=$(prefix+'Value')?.value;
 if(t!=='market-domain'&&(region==null||region===''))throw Error('Choose a continent.');
 return E.normaliseCard({region:t==='market-domain'?null:region,civ:t==='market-domain'?null:civ,domain:t==='market-civ'?null:domain,value,market:t!=='base'});
}
function objectText(c){return esc(E.cardLabel(c));}
function inventorySummary(){
 if(!s.inventory)return 'Register current cards';
 return s.aiHand+' hand · '+s.inventory.aiHand.reduce((n,c)=>n+c.value,0)+' value · '+s.aiMuseum+' museum';
}
function inventoryPanel(){
 const inv=s.inventory,draft=s.inventoryDraft,starting=draft?.starting;
 if(!inv&&!draft)return '<p>Register Alphonse’s current physical hand, museum and Common Pool once. Existing VP and Prestige are preserved.</p>'+primary('Register current inventory','inventory-start');
 const data=inv||draft,zs=inventoryZones(),zone=starting?'aiHand':zs.includes(inventoryZone)?inventoryZone:'aiHand',nextRegion=starting?E.regions.findIndex((_,i)=>!draft.aiHand.some(c=>c.region===i)):-1;
 const counts=zs.map(z=>zoneNames[z]+': '+data[z].length+(!inv&&!starting&&Number.isInteger(s[z])?' / '+s[z]:'')).join(' · ');
 const handValue=data.aiHand.reduce((n,c)=>n+c.value,0);
 let out='<p class="small">'+counts+' · Hand value '+handValue+'</p>';
 if(starting)out+='<p>Register one starting object from each continent. '+draft.aiHand.length+' of 4 entered.</p>';
 if(!inventoryEdit&&(!starting||nextRegion>=0)){
  out+='<h3>'+(starting?'Next starting object':inv?'Add an object':'Register an object')+'</h3>'+
    (!starting?select('inventoryZone',opt(zs.map(z=>[z,zoneNames[z]]),zone),'Location'):'')+
    cardForm('inv',{region:starting?nextRegion:'',market:!!s.marketEnabled&&!starting})+primary('Add object','inventory-add');
 }
 if(!inv)out+=primary(starting?'Finish starting hand':'Finish registration','inventory-finish',inventoryEdit||starting&&draft.aiHand.length!==4?'disabled':'')+(!starting?btn('Cancel registration','inventory-cancel'):'')+'<p class="small">Registration does not change VP or Prestige.</p>';
 for(const z of zs){
  out+='<details '+(z==='aiHand'||z===inventoryZone||z===inventoryEdit?.zone?'open':'')+'><summary>'+zoneNames[z]+' · '+data[z].length+'</summary><span class="small">'+data[z].reduce((n,c)=>n+c.value,0)+' printed value</span>'+
    (data[z].length?data[z].map(c=>{
      const attrs='data-zone="'+z+'" data-id="'+c.id+'"';
      if(inventoryEdit?.zone===z&&inventoryEdit?.id===c.id)return '<div class="card-entry-editor" id="inventoryEditor"><strong>Edit '+objectText(c)+'</strong>'+
        (!starting?select('editZone',opt(zs.map(x=>[x,zoneNames[x]]),z),'Location'):'')+
        cardForm('edit',{market:!!s.marketEnabled&&!starting,card:c})+
        '<div class="toolbar">'+primary('Save changes','inventory-save-edit',attrs)+btn('Cancel','inventory-cancel-edit')+'</div></div>';
      return '<div class="card-entry-row"><strong>'+objectText(c)+'</strong><div class="toolbar">'+btn('Edit','inventory-edit',attrs)+btn('Remove','inventory-remove',attrs)+'</div></div>';
     }).join(''):'<p class="small">Empty</p>')+'</details>';
 }
 if(inv)out+='<p class="small">Corrections change the inventory only. Adjust VP or Prestige separately if the physical rules require it.</p>';
 return out;
}
function trackedYourPoolPanel(){
 const pool=s.inventory.aiPool,objects=tradeDraft.ids.map(id=>pool.find(c=>c.id===id)).filter(Boolean),total=objects.reduce((n,c)=>n+c.value,0),covered=tradeDraft.payments.reduce((n,c)=>n+c.value,0),cost=objects.length+Math.max(0,total-covered);
 return '<p class="small">Select objects from Alphonse’s Common Pool. Register each payment object entering his pool, or pay the remaining price with Prestige.</p>'+
  (pool.length?pool.map(c=>btn((tradeDraft.ids.includes(c.id)?'✓ ':'')+E.cardLabel(c),'trade-toggle','data-id="'+c.id+'"',tradeDraft.ids.includes(c.id)?'primary':'')).join(' '):'<p>No objects in the rival Common Pool.</p>')+
  (objects.length?'<h3>Payment</h3>'+cardForm('pay',{market:s.marketEnabled})+btn('Add payment object','trade-add')+tradeDraft.payments.map((c,i)=>'<p>'+objectText(c)+' '+btn('Remove','trade-remove','data-id="'+i+'"')+'</p>').join('')+'<p><strong>'+cost+' Prestige</strong> to Alphonse · '+total+' VP to you</p>'+primary('Record purchase','trade-buy',cost>s.youPrestige?'disabled':''):'');
}
function poolFinishLabel(){return (s.poolPurchaseCount>0||s.lastPoolReceipt)?'All purchases resolved':'No purchases to make';}
function trackedPoolPhase(){
 const own=E.ownPoolPlan(s),offer=s.poolOffer,external=offer&&E.poolObjectPlan(s,offer,'you');
 return '<h2>Common Pool</h2>'+poolConfirmation()+
 (own?'<h3>Rival Common Pool</h3><p><strong>'+objectText(own.card)+'</strong></p><p>Pay '+esc(paymentText(own.payment))+'</p>'+primary('Exchange and exhibit','own-pool-buy','data-id="'+own.card.id+'"'):'<p class="small">No affordable useful object in Alphonse’s Common Pool.</p>')+
 '<details '+(offer?'open':'')+'><summary>Offer object from your Common Pool</summary>'+cardForm('poolObject',{market:s.marketEnabled})+btn('Evaluate object','external-pool-plan')+
 (offer?'<p><strong>'+objectText(offer)+'</strong> · '+(external?'Pay '+esc(paymentText(external.payment))+' plus 1 Prestige access fee.':'Not relevant or affordable.')+'</p>'+(external?primary('Purchase and exhibit','external-pool-buy'):''):'')+'</details>'+
 primary(poolFinishLabel(),'next');
}
function trackedExhibitButton(){
 const card=E.exhibitPlan(s)[0];return card?'<p class="small">Exhibit this object</p><h3>'+objectText(card)+'</h3>'+primary('Record exhibition','tracked-exhibit','data-id="'+card.id+'"'):'';
}

function trackers(){return '<div class="trackers"><button class="tracker your-tracker" data-action="panel" data-panel="you"><span class="tile-title">You <span aria-hidden="true">↗</span></span><span class="metrics">'+metric('VP',s.youScore)+metric('Prestige',s.youPrestige)+'</span></button><button class="tracker rival-tracker" data-action="panel" data-panel="rival"><span class="tile-title">Rival · '+esc(E.rivals[s.rival].name)+' <span aria-hidden="true">↗</span></span><span class="metrics">'+metric('VP',s.aiScore)+metric('Prestige',s.aiPrestige)+metric('Hand',s.aiHand)+(s.mode==='advanced'?metric('Pool',s.aiPool):'')+metric('Museum',s.aiMuseum)+'</span></button></div>'}
function yourTracker(){return '<div class="fields">'+number('adjY',s.youScore,'Your VP')+number('adjYP',s.youPrestige,'Your Prestige')+'</div>'+primary('Save your totals','adjust-you')+(s.mode==='advanced'&&s.active==='you'&&s.phase==='player'?'<div class="sectionline"></div>'+btn('Buy from rival Common Pool','panel','data-panel="your-pool"'):'')+'<p class="small">Your other physical actions remain your responsibility. Recorded transactions update these totals automatically.</p>'}
function rivalTracker(){if(s.inventory)return '<div class="fields">'+number('adjAI',s.aiScore,'Rival VP')+number('adjAP',s.aiPrestige,'Rival Prestige')+'</div>'+primary('Save rival totals','adjust-rival')+'<p>'+inventorySummary()+'</p>'+btn('Rival inventory','panel','data-panel="inventory"')+btn('Rival gains 1 Prestige','rival-prestige');return '<div class="fields">'+number('adjAI',s.aiScore,'Rival VP')+number('adjAP',s.aiPrestige,'Rival Prestige')+number('adjAH',s.aiHand,'Rival hand')+(s.mode==='advanced'?number('adjPool',s.aiPool??'','Common Pool'):'')+number('adjMuseum',s.aiMuseum??'','Exhibited objects')+'</div>'+primary('Save rival totals','adjust-rival')+(!Number.isInteger(s.aiMuseum)||s.mode==='advanced'&&!Number.isInteger(s.aiPool)?'<p class="small">Older saves did not count museum or pool cards. Enter the physical counts once, or leave unknown.</p>':'')+'<div class="sectionline"></div><div class="toolbar">'+btn('Record card movement','panel','data-panel="movement"')+btn('Rival gains 1 Prestige','rival-prestige')+'</div><p class="small">Use card movement for special effects beyond the normal turn. Corrections are logged and undoable.</p>'}
function paymentValues(id){const v=$(id).value.trim(),a=v?v.split(/[ ,;]+/).map(Number):[];if(a.some(x=>!Number.isInteger(x)||x<1||x>5))throw Error('Enter payment card values 1–5 separated by commas or spaces.');return a;}
function cardPaymentField(id,label,initial=''){
 return '<div class="field full"><label for="'+id+'">'+label+'</label><input id="'+id+'" placeholder="e.g. 1, 2" autocomplete="off" value="'+esc(initial)+'">'+
 '<div class="payment-keys" aria-label="Add a payment card">'+[1,2,3,4,5].map(v=>btn('+'+v,'payment-key','data-field="'+id+'" data-value="'+v+'" aria-label="Add value '+v+' payment card"')).join('')+btn('Remove last','payment-pop','data-field="'+id+'"')+'</div></div>';
}
function yourPoolPanel(){if(s.inventory)return trackedYourPoolPanel();return '<p class="small">Exhibit directly from the rival’s Common Pool. Tap values of purchased objects and payment cards; the app calculates the price shortfall and 1 Prestige per purchased object.</p><div class="fields">'+cardPaymentField('yourPoolVal','Purchased object value(s)')+cardPaymentField('yourPoolPayment','Your payment card values')+'</div><p class="small" id="yourPoolPreview"></p>'+primary('Record purchase','your-pool-buy')+'<p class="small">Payment cards enter the rival’s Common Pool. Update the physical museum and transfer the calculated Prestige before continuing.</p>'}
function movementPanel(){if(s.inventory)return inventoryPanel();const zones=[['external','Outside the rival’s cards'],['aiHand','Rival hand'],...(s.mode==='advanced'?[['aiPool','Rival Common Pool']]:[]),['aiMuseum','Rival museum']];return '<p class="small">Record an unusual card transfer caused by a Favour, Headline, or other effect. This changes card counts only; record any VP or Prestige effects separately.</p><div class="fields">'+select('moveFrom',opt(zones,'external'),'From')+select('moveTo',opt(zones,'aiHand'),'To')+number('moveCount',1,'Number of cards',1,99)+'</div>'+primary('Record movement','move-objects')}

function rivalView(){const r=E.rivals[s.rival];return '<section class="card"><div class="eyebrow">Rival focus</div><h2>'+r.name+'</h2><p class="small">Evaluate objects in the following order; use value and collection fit to break ties.</p><ol class="list">'+[r.name+' civilization',r.d1,r.d2,E.regions[r.region],'Highest useful value'].map((v,i)=>'<li><span class="rank">'+(i+1)+'</span><span style="flex:1">'+v+'</span></li>').join('')+'</ol><div class="sectionline"></div><h3>Bonus checklist</h3><p class="small">At final scoring, check the qualifying three-object collections on the physical table.</p><ul class="list"><li>'+r.name+' civilization <b>10 VP</b></li><li>'+r.d1+' <b>8 VP</b></li><li>'+r.d2+' <b>5 VP</b></li></ul>'+(s.enhanced?'<h3>Recruited Experts</h3><p class="small">'+((s.aiExperts||[]).length?(s.aiExperts||[]).map(x=>esc(E.expertLabel(x.category))).join(' · '):'None yet')+'. Regional Expert VP is automatic; include other collection effects in physical scoring.</p>':'')+(s.mode==='advanced'?'<details><summary>Discard &amp; payment preference</summary><p>'+r.discard.map(i=>E.regions[i]).join(' · ')+'</p><p class="small">Protect useful objects; among equivalent candidates use lower value first.</p></details>':'')+'</section>'}
function acquisitionBenefits(){
 const r=s.exploreReceipt;if(!r)return '';
 const changes=[];
 if(r.bonusPrestige)changes.push('+1 Prestige from '+E.regions[r.region]+' specialization');
 if(r.borrowedFee)changes.push('−'+r.borrowedFee+' Prestige to borrow access');
 return changes.length?explain('<strong>'+esc(changes.join(' · '))+'</strong><p>Rival Prestige: '+r.prestigeBefore+' → '+r.prestigeAfter+'</p>'):'';
}
function exploration(){const r=E.rivals[s.rival],done=s.exploreDone,borrow=s.archEnabled&&s.arch.some(a=>a.ai.entry&&!a.you.entry);return '<h2>Exploration</h2><p class="small">'+(s.active==='you'?'Take your object first, then resolve the rival.':'Resolve the rival, then your optional acquisition.')+'</p>'+(s.active==='you'&&borrow?'<div class="toolbar">'+btn(s.youBorrowed?'Borrowed access recorded':'You borrow rival access · 1 Prestige','player-borrows',s.youBorrowed?'disabled':'')+'</div>':'')+(done?'<p class="pill ok">✓ Rival acquisition resolved</p>'+acquisitionBenefits():(s.inventory?cardForm('take'):(s.archEnabled?'<div class="fields">'+select('takeRegion',regionOpts(r.region),'Rival’s chosen continent')+'</div>':''))+'<div class="toolbar">'+primary('Rival takes object','take')+btn('No legal object','skip-take')+'</div>')+(s.active==='ai'?'<div class="toolbar response">'+btn(s.playerTook?'✓ Your acquisition recorded':'You take object · +1 rival Prestige','player-takes',s.playerTook||!done?'disabled':'')+(borrow?btn('You borrow access · +2 rival Prestige','player-borrows',s.playerTook||!done?'disabled':''):'')+'</div>':'')+'<div class="turn-bottom">'+primary(s.enhanced&&s.active==='ai'?'Draw Action & spending priorities':'Continue','next',!done?'disabled':'')+'</div>'}

function playerPhase(){const r=s.lastYouPoolReceipt;return '<h2>Your actions</h2><p class="small">Play on the table. Record interactions affecting Alphonse; update your own VP and Prestige as needed.</p>'+(r?'<div class="callout exhibit-receipt" role="status"><strong>✓ Your Common Pool purchase '+r.number+' recorded</strong><p>+'+r.value+' VP'+(r.masterpieces?' · +'+r.masterpieces+' Prestige (masterpiece)':'')+' · '+r.cost+' Prestige to rival · '+r.payments.length+' payment card(s) to rival Common Pool</p></div>':'')+'<div class="toolbar">'+(s.mode==='advanced'?btn('Buy from rival Common Pool','panel','data-panel="your-pool"'):'')+(s.archEnabled?btn('Record your archaeologist','panel','data-panel="expedition"'):'')+btn('Other rival card effect','panel','data-panel="movement"')+'</div><div class="turn-bottom">'+primary('Finish your actions','next')+'</div>'}

function actionSummary(){if(s.current===null)return '';const c=E.actions[s.current];return '<div class="action-inline"><strong>Action card</strong><span><b>'+c.exhibit+'</b> exhibit</span><span><b>'+(s.mode==='advanced'?c.discard:0)+'</b> discard</span></div>'}

function paymentText(p){return p?((p.cards.length?p.cards.map(c=>c.id!=null?E.cardLabel(c):E.regions[c.region]+' value '+c.value).join('; ')+' + ':'')+p.prestige+' Prestige'+(p.overpay?' (overpay '+p.overpay+')':'')):'Not affordable';}
function paymentHelp(){if(s.inventory)return '<p class="small">Hand '+s.aiHand+' · '+s.inventory.aiHand.reduce((n,c)=>n+c.value,0)+' total value · '+E.exhibitPlan(s).length+' reserved for exhibitions · '+E.spendableTotal(s)+' spendable incl. Prestige.</p>'+btn('View inventory','panel','data-panel="inventory"');const cards=s.investmentCards||[];return s.enhanced?'<div class="toolbar payment-shortcut">'+btn('Payment cards · '+cards.length+' ('+cards.reduce((n,c)=>n+c.value,0)+' value)','panel','data-panel="payment"')+'</div>':'';}
function paymentPanel(){if(s.inventory)return inventoryPanel();return '<p class="small">Enter expendable reserve values by continent. Protect priority civilization objects, distinct-civilization priority domains, and objects completing or extending collections. The planner keeps at least two cards for exhibitions.</p><div class="fields">'+E.regions.map((r,i)=>'<div class="field"><label for="inv'+i+'">'+r+'</label><input id="inv'+i+'" placeholder="e.g. 1, 2" value="'+(s.investmentCards||[]).filter(c=>c.region===i).map(c=>c.value).join(', ')+'"></div>').join('')+'</div>'+primary('Save payment cards','investment-save')+'<p class="small">Spent cards go to the rival Common Pool in Advanced or out of play in Normal.</p>';}

function reservationText(){const t=E.archTarget(s),n=s.inventory?E.reservedDeployment(s):E.investmentReserve(s);return n&&t?'<p class="small">Holding '+n+' '+(s.inventory?'total spending value':'Prestige')+' toward '+E.regions[t.region]+' · '+slotLabel(t.slot)+'.</p>':'';}
function deploymentBenefitText(r,slot){
 const items=[];
 if(slot==='prestige')items.push('+1 Prestige each time the rival acquires from this continent on its own turn (not on deployment)');
 if(slot==='access')items.push('May explore this continent even when closed');
 if(slot==='favour')items.push('Favour specialization; the rival does not use Favour cards');
 if(r.cashPrestige)items.push('+3 Prestige immediately (final space)');
 if(r.headlinePrestige)items.push('+1 Prestige immediately (Headline)');
 if(r.expertPrestige)items.push('+1 Prestige immediately (Nathaniel Ikons)');
 if(r.finalVP)items.push('+4 VP at final scoring');
 if(r.controlVP)items.push('+'+r.controlVP+' VP at final scoring (continent '+(r.controlVP===15?'control':'participation')+')');
 return items.length?items.join(' · '):'';
}
function deploymentConfirmation(){
 const d=s.deployReceipt;if(!d)return '';
 const effects=d.rewards?deploymentBenefitText(d.rewards,d.slot):(d.expertPrestige?'+1 Prestige from Nathaniel Ikons.':'');
 return explain('<strong>✓ Expedition recorded</strong><p>'+E.regions[d.region]+' · '+slotLabel(d.slot)+' · '+esc(paymentText(d.payment))+' paid.</p>'+(effects?'<p>'+esc(effects)+'</p>':'')+(d.prestigeBefore!=null?'<p>Rival Prestige: '+d.prestigeBefore+' → '+d.prestigeAfter+'</p>':''));
}
function investmentReceipts(){
 if(s.phase==='exhibit'&&s.lastExhibitReceipt)return '';
 const order=E.investmentOrder(s),i=order.indexOf(s.phase);
 const receipt=order.slice(0,i<0?order.length:i).reverse().find(p=>p==='deploy'?s.deployReceipt:p==='experts'?s.expertReceipt:s.marketReceipt);
 if(receipt==='market')return s.phase==='exhibit'?'':marketConfirmation();
 if(receipt==='deploy')return deploymentConfirmation();
 if(receipt==='experts')return explain('<strong>✓ Expert recruited</strong><p>'+esc(E.expertLabel(s.expertReceipt.category))+' · '+esc(paymentText(s.expertReceipt.payment))+' paid. '+esc(expertPriceText(s.expertReceipt.printedCost==null?{printedCost:s.expertReceipt.cost,cost:s.expertReceipt.cost}:s.expertReceipt))+'Place the Expert and refill the display.</p>');
 return '';
}
function deployPhase(){
 const d=E.proposeDeploy(s);
 const decision=d?'<div id="deploymentDecision" class="callout" role="status"><strong>Deploy</strong><p>'+esc(E.regions[d.region]+' · '+slotLabel(d.slot))+'</p><p><strong>Payment:</strong> '+esc(d.payment?marketPaymentText(d.payment):d.cost+' Prestige')+'</p>'+primary('Deploy and record','deploy','data-region="'+d.region+'" data-slot="'+d.slot+'"')+'</div>':'<div id="deploymentDecision" class="callout warn" role="status"><strong>Do not deploy</strong></div>'+primary('Continue','next');
 return '<h2>Expedition</h2>'+decision+(d&&!s.enhanced?btn('Skip','next'):'')+(s.enhanced&&!s.inventory?paymentHelp():'')+investmentReceipts();
}
function deploymentHelp(){
 const d=E.proposeDeploy(s),t=d||(s.enhanced&&!s.deployDone&&s.headline!=='no-deploy'?E.archTarget(s):null);
 if(s.headline==='no-deploy')return '<p>The current Headline prohibits deployments.</p>';
 if(!t)return '<p>No worthwhile deployment is available.</p>';
 return '<p><strong>'+(!d?'Saving for: ':'Placement: ')+esc(E.regions[t.region]+' · '+slotLabel(t.slot))+'</strong> · '+t.cost+' total cost</p><p>'+esc(deploymentBenefitText(E.deploymentRewards(s,t.region,t.slot),t.slot))+'</p>'+(s.inventory?paymentHelp():'');
}
function slotLabel(slot){return {entry:'Entry access',favour:'Favour bonus',prestige:'Prestige bonus (+1 on own exploration)',access:'Closed-continent access',vp:'Final +4 VP',cash:'Final +3 Prestige'}[slot]||slot}
function headlineSummary(){
 const id=E.currentHeadline(s);return E.headlineChoices(s).find(h=>h.id===id)?.short||'Select current Headline';
}
function headlinePanel(){
 const id=E.currentHeadline(s),choices=E.headlineChoices(s);
 return '<p>Record the active physical Headline. Selecting a new one replaces the previous modifier.</p>'+
 select('currentHead',opt([...(id==='multiple'?[['','Choose active Headline']]:[]),...choices.map(h=>[h.id,h.label])],id==='multiple'?'':id),'Current Headline')+
 primary('Apply Headline','headline-apply')+'<p class="small">Other Headline effects, including changes to the continent display and physical-table actions, are still handled manually. For Expert recruitment, always enter the printed value.</p>';
}
function expertPriceText(offer){
 return offer.printedCost!==offer.cost?'Printed cost '+offer.printedCost+' → '+offer.cost+' after Headline. ':'';
}
function expertPhase(){
 const r=E.rivals[s.rival],offers=s.expertOffers||[],choice=E.expertPlan(s,offers);
 const categories=[...new Set([r.name,r.d1,r.d2,...civs,...E.domains])];
 const goals=[['None','None / other Expert'],...categories,...E.expansionExperts.filter(e=>E.expertEnabled(s,e)&&!E.hasExpert(s,e.id)).map(e=>[e.id,e.name+' · '+(e.kind==='regional'?E.regions[e.region]+' VP':e.kind==='arch-discount'?'Deployment −1':e.kind==='arch-prestige'?'Deployment +1 Prestige':e.kind==='market-discount'?'Market −1':'Market +1 Prestige')])];
 const result=offers.length?(choice?'<div id="expertDecision" class="callout" role="status"><strong>Recruit Expert '+(choice.i+1)+': '+esc(choice.label)+'</strong><p><strong>Payment:</strong> '+esc(marketPaymentText(choice.payment))+'</p>'+(expertPriceText(choice)?'<p class="small">'+esc(expertPriceText(choice))+'</p>':'')+primary('Recruit and record','expert-buy')+'</div>':'<div id="expertDecision" class="callout warn" role="status"><strong>Do not recruit</strong></div>'):'';
 return '<h2>Recruit an Expert</h2>'+investmentReceipts()+(s.inventory?'':paymentHelp())+'<p class="small">Enter the visible Experts and printed costs.</p>'+(E.expertCostModifier(s)?'<p class="small">Headline: Expert cost '+(E.expertCostModifier(s)<0?'−1':'+1')+'</p>':'')+btn('Change Headline','panel','data-panel="headline"')+[0,1,2].map(i=>'<div class="fields">'+select('expertCat'+i,opt(goals,offers[i]?.category??'None'),'Expert '+(i+1))+number('expertCost'+i,offers[i]?.category!=='None'?(offers[i]?.cost??''):'','Printed cost',0,99)+'</div>').join('')+btn('Evaluate Experts','expert-plan')+result+'<div class="toolbar">'+btn('Continue','next',!offers.length||choice?'disabled':'')+'</div>';
}
function expertHelp(){
 const offers=s.expertOffers||[];
 return reservationText()+paymentHelp()+E.expertEvaluation(s,offers).filter(x=>x.category!=='None').map(x=>'<p><strong>'+esc(x.label)+'</strong> · '+esc(expertPriceText(x)+x.reason)+'</p>').join('');
}
function readExpertOffers(){return [0,1,2].map(i=>{const category=$('expertCat'+i).value;return {category,cost:category==='None'?0:int('expertCost'+i,0,99)};});}
function expertOffersCurrent(){return JSON.stringify(readExpertOffers())===JSON.stringify(s.expertOffers||[]);}
function marketCategory(){const v=$('marketCategory').value;return v.startsWith('civ:')?{civ:v.slice(4),domain:'None'}:v.startsWith('dom:')?{civ:'None',domain:v.slice(4)}:{civ:'None',domain:'None'};}
function marketOfferInput(){
 const {civ,domain}=marketCategory(),value=int('marketVal',1,5),position=int('marketPosition',0,5);
 if((civ==='None')===(domain==='None'))throw Error('Choose the printed civilization or domain.');
 return {value,position,civ,domain};
}
function marketOfferCurrent(){try{return JSON.stringify(marketOfferInput())===JSON.stringify(s.marketOffer);}catch{return false;}}
function marketPaymentText(p){
 const parts=p.cards.map(c=>c.id!=null?E.cardLabel(c):E.regions[c.region]+' value '+c.value);
 if(p.prestige)parts.push(p.prestige+' Prestige');
 return parts.join(' + ')||'Free';
}
function marketEvaluationView(e){
 if(!e)return '';
 return '<div id="marketEvaluationResult" class="callout '+(e.buy?'':'warn')+'" role="status"><strong>'+(e.buy?'Purchase':'Skip')+'</strong>'+
 (e.buy?'<p><strong>Payment:</strong> '+esc(marketPaymentText(e.payment))+'</p>'+primary('Purchase and record','buy-market','id="marketBuy"'):'')+
 '</div><p id="marketEvaluationChanged" class="small" hidden>Evaluate again.</p>';
}
function strategicMarketPhase(){
 const o=s.marketOffer,category=o?(o.civ!=='None'?'civ:'+o.civ:'dom:'+o.domain):'None',e=o?E.marketEvaluation(s,o):null;
 return '<h2>Black Market purchase</h2>'+investmentReceipts()+
 '<p class="small">Enter an object, then evaluate.</p><div class="fields">'+
 select('marketPosition',opt([0,1,2,3,4,5].map(i=>[i,'Space '+(i+1)+' · '+(i<2?'full price':'−'+Math.floor(i/2))]),o?.position??0),'Market position (new → old)')+
 number('marketVal',o?.value??3,'Object printed value',1,5)+select('marketCategory',opt([['None','Select category'],...civs.map(v=>['civ:'+v,v+' civilization']),...E.domains.map(v=>['dom:'+v,v+' domain'])],category),'Printed category')+
 '</div><p class="small" id="pricePreview"></p>'+btn('Evaluate object','market-plan')+
 marketEvaluationView(e)+'<div class="toolbar">'+btn('Skip market','next','id="marketSkip" '+(e?.buy?'disabled':''))+'</div>';
}
function marketPhase(){
 if(s.enhanced&&s.inventory&&!s.marketClosed&&!s.marketBought)return strategicMarketPhase();
 const c=s.current===null?null:E.actions[s.current],noSlots=!s.enhanced&&c&&c.exhibit<=s.exhibited;
 return '<h2>Black Market purchase</h2>'+investmentReceipts()+(s.enhanced?reservationText()+paymentHelp():'')+(s.marketClosed?'<p>Current Headline prohibits market purchases.</p>'+primary(s.enhanced&&s.priorityCurrent!=null?'Continue':'Continue to exhibitions','next'):noSlots||s.marketBought?'<p>No exhibition allowance available for a purchase.</p>'+primary(s.enhanced&&s.priorityCurrent!=null?'Continue':'Continue to exhibitions','next'):'<p class="small">'+(s.enhanced?'Extra exhibition · one eligible object maximum.':c?'One eligible object maximum.':'Select an object; the Action card confirms purchase.')+'</p><div class="fields">'+select('marketPosition',opt([0,1,2,3,4,5].map(i=>[i,'Space '+(i+1)+' · '+(i<2?'full price':'−'+Math.floor(i/2))]),0),'Market position (new → old)')+number('marketVal',3,'Object printed value',1,5)+select('marketCategory',opt([['None','Select category'],...civs.map(v=>['civ:'+v,v+' civilization']),...E.domains.map(v=>['dom:'+v,v+' domain'])],'None'),'Printed category')+(s.inventory?'':number('marketMembers',0,'Matching objects already exhibited',0,99))+'</div><p class="small" id="pricePreview">Price: 3 Prestige</p><p id="marketEligible" class="small"></p><div class="toolbar">'+primary(s.enhanced?(s.priorityCurrent!=null?'Buy object & continue':'Buy object & reveal Action card'):c?'Purchase selected object':'Select object & reveal Action card','buy-market')+btn(c?'Skip market':'Skip market & reveal Action card','next')+'</div>');
}
function marketConfirmation(){
 const m=s.marketReceipt;if(!m)return '';
 if(!m.purchased)return explain('<strong>Black Market purchase canceled</strong><p>The Action card allows no exhibitions. Leave the selected object in the market; no Prestige was spent.</p>',true);
 return '<div class="callout exhibit-receipt" role="status"><strong>✓ Black Market purchase recorded</strong><p>'+esc([m.civ,m.domain].filter(v=>v!=='None').join(' · '))+' · Space '+(m.position+1)+' · '+(s.enhanced?esc(paymentText(m.payment)):m.cost+' Prestige')+' paid · +'+m.value+' VP'+(m.expertPrestige?' · +1 Prestige (Gareth Mc Dubs)':'')+'</p><p>'+(s.enhanced?'Extra exhibition; regular allowance unchanged.':'Uses one exhibition slot.')+(m.reason==='collection'?' Completes or extends a scoring collection.':'')+'</p>'+(!s.lastExhibitReceipt?'<p>Move the selected object into Alphonse’s museum, pay the cost, then slide and replenish the market (if not already done).</p>':'')+'</div>';
}
function exhibitPhase(){
 if(s.current===null)return '<h2>Exhibitions</h2><p>Reveal the Action card to determine exhibitions and discards.</p>'+primary('Reveal Action card','draw');
 const c=E.actions[s.current],left=c.exhibit-s.exhibited,receipt=s.lastExhibitReceipt;
 const remaining=left===0?'All exhibition slots filled.':s.aiHand===0?'No objects remain in the rival’s reserve.':left+' exhibition'+(left===1?'':'s')+' remaining.';
 const confirmation=receipt?'<div class="callout exhibit-receipt" role="status"><strong>✓ Exhibition '+receipt.slot+' of '+c.exhibit+' recorded</strong><p>'+(receipt.card?objectText(receipt.card)+' · ':'')+'+'+receipt.value+' VP'+(E.isMasterpiece(receipt.card||{value:receipt.value})?' · +1 Prestige (masterpiece)':'')+'</p><p>'+remaining+'</p></div>':'';
 return '<h2>Exhibitions</h2>'+actionSummary()+investmentReceipts()+marketConfirmation()+'<div class="exhibit-progress"><strong>'+s.exhibited+' of '+c.exhibit+' exhibition slots used</strong>'+(c.exhibit>0?'<progress value="'+s.exhibited+'" max="'+c.exhibit+'" aria-label="Exhibition slots used"></progress>':'')+'</div>'+confirmation+(left>0&&s.aiHand>0?(s.inventory?trackedExhibitButton():'<p class="small">Record exhibition '+(s.exhibited+1)+' of '+c.exhibit+' · printed value</p><div class="value-buttons">'+[1,2,3,4,5].map(v=>btn(String(v),'exhibit-value','data-value="'+v+'"')).join('')+'</div>'+btn('Type value','panel','data-panel="exhibit"')):'<p class="pill ok">'+(left===0?'All exhibitions complete':remaining)+'</p>')+'<div class="sectionline"></div>'+primary('Continue','next',left>0&&s.aiHand>0?'disabled':'');
}
function recordExhibit(value=null){
 if(!s||s.phase!=='exhibit'||s.current===null||s.aiHand<=0||s.exhibited>=E.actions[s.current].exhibit)throw Error('No regular exhibition remaining.');
 const v=value===null?int('exhibitVal',1,5):value;if(!Number.isInteger(v)||v<1||v>5)throw Error('Object value must be 1–5.');
 change(()=>{s.aiScore+=v;s.aiHand--;E.countChange(s,'aiMuseum',1);s.exhibited++;modal=null;if(v===5)s.aiPrestige++;s.lastExhibitReceipt={slot:s.exhibited,value:v};},'Exhibited object worth '+v);
}
function poolConfirmation(){
 const r=s.lastPoolReceipt;if(!r)return '';
 const cardText=r.cards?r.cards+' payment card'+(r.cards===1?'':'s')+' (total value '+r.covered+') → '+(r.from==='you'?'your Common Pool':'rival Common Pool'):'No payment cards used';
 const prestigeText=r.from==='you'?r.cost+' Prestige transferred to you ('+r.fee+' access fee'+(r.extra?' + '+r.extra+' purchase payment':'')+')':'No Prestige paid (own-pool exchange)';
 return '<div class="callout exhibit-receipt" role="status"><strong>✓ Common Pool purchase '+r.number+' recorded</strong><p>'+(r.from==='you'?'From your Common Pool':'From rival Common Pool')+' · '+(r.card?objectText(r.card)+' · ':'')+'+'+r.value+' VP'+(E.isMasterpiece(r.card||{value:r.value})?' · +1 rival Prestige (masterpiece)':'')+'</p><p>'+cardText+(r.paidCards?.length?' · '+r.paidCards.map(objectText).join('; '):'')+'</p><p>'+prestigeText+'</p></div>';
}
function poolPhase(){if(s.inventory)return trackedPoolPhase();return '<h2>Common Pool</h2>'+poolConfirmation()+'<div class="fields">'+select('poolFrom',opt([['you','Your Common Pool'],['ai','Rival Common Pool']],'you'),'From')+number('poolVal',3,'Object value',1,5)+cardPaymentField('poolPayment','Rival payment card values')+'</div><p class="small" id="poolPrice"></p><div class="toolbar">'+primary('Record purchase','pool-buy')+btn(poolFinishLabel(),'next')+'</div>'}

function discardPhase(){const c=E.actions[s.current],n=Math.min(c.discard,s.aiHand);return '<h2>Discard</h2>'+actionSummary()+(n?'<p>Discard <b>'+n+'</b> expendable object.</p>'+(s.inventory?'<p><strong>'+E.discardOrder(s).slice(0,n).map(objectText).join('; ')+'</strong></p>':'')+primary('Discard '+n+' object','discard'): '<p>No discard required, or no objects remain.</p>'+primary('Continue','next'))}
function resetPhase(){return '<h2>Reset table</h2><p class="small">Remove old Public Opinion cards and refill continents. '+(s.marketEnabled?'Age and refill the market. ':'')+(s.active==='ai'?'Update Headline and Experts.':'Check your hand limit.')+'</p>'+(s.active==='ai'?'<div class="toolbar">'+btn('Record new Headline','panel','data-panel="headline"')+'</div>':'')+(s.finalRound?explain('Final turn: '+(s.finalRound==='ai'?'rival':'you'),true):'')+primary(s.finalRound===s.active?'Finish game':'Reset complete · next turn','next')}

function expeditionPosition(a){
 return (a.entry?'Entry':'No access')+(a.mid?' · '+slotLabel(a.mid):'')+(a.final?' · '+slotLabel(a.final)+' (#'+a.order+')':'');
}
function yourExpeditionMenu(a,i){
 const current=expeditionPosition(a);
 const slots=['entry','favour','prestige','access','vp','cash'].filter(slot=>E.legalDeploy(s,i,slot,'you'));
 if(!slots.length)return '<div class="small expedition-position">'+esc(current)+'</div>'+(!a.final?'<div class="small expedition-unavailable">No legal next space</div>':'');
 return '<select class="expedition-select" id="yourDeploy'+i+'" aria-label="Your '+esc(E.regions[i])+' placement"><option value="" disabled selected>'+esc(current)+'</option>'+opt(slots.map(slot=>[slot,slot==='entry'?'Entry':slotLabel(slot)]),'')+'</select>';
}
function regionView(){
 return '<section class="card"><div class="eyebrow">Experimental</div><h2>Expedition tracker</h2><p class="small expedition-summary"><b>You:</b> '+E.tokensUsed(s,'you')+'/10 markers · '+E.archBonus(s,'you')+' VP &nbsp; <b>Rival:</b> '+E.tokensUsed(s,'ai')+'/10 markers · '+E.archBonus(s,'ai')+' VP</p><p class="small">After paying on the table, choose your placement below. Adjust your own immediate Prestige rewards in your tracker; rival rewards are automatic. Middle Prestige awards +1 only when the active curator takes an object from that continent. Final +3 Prestige is immediate; network VP and +4 VP score at game end.</p>'+s.arch.map((x,i)=>'<div class="region"><h3>'+E.regions[i]+'</h3><div class="regioncols"><div><strong>Rival</strong><div class="small expedition-position">'+esc(expeditionPosition(x.ai))+'</div></div><div><strong>You</strong>'+yourExpeditionMenu(x.you,i)+'</div></div></div>').join('')+'<p class="small">Headline: '+esc(headlineSummary())+'</p>'+btn('Change Headline','panel','data-panel="headline"')+'</section>';
}
function marketView(){return '<section class="card"><div class="eyebrow">Experimental</div><h2>Market ledger</h2><p class="small">Printed market positions, from new to old: full, full, −1, −1, −2, −2. Rival exhibited: '+s.aiMarketExhibited+' · estimated reputation loss: '+E.marketPenalty(s.aiMarketFavours,s.aiMarketExhibited,s.aiMarketDiscarded)+' VP.</p><p class="small">Headline: '+esc(headlineSummary())+'</p>'+btn('Change Headline','panel','data-panel="headline"')+'<details><summary>Scoring corrections</summary>'+(s.inventory?'':number('marketExhibited',s.aiMarketExhibited,'Rival exhibited market objects'))+number('marketFavours',s.aiMarketFavours,'Rival played market Favours')+(s.inventory?'':'<label for="marketDiscarded">Rival market Objects in Common Pool (comma-separated values)</label><input id="marketDiscarded" value="'+s.aiMarketDiscarded.join(',')+'" placeholder="e.g. 3, 5">')+btn('Save market corrections','market-adjust')+'</details></section>'}
function finalView(){let r=E.rivals[s.rival],estimate=E.collectionEstimate(s);return '<div class="hero"><h1>Final scoring</h1><p class="lead">Use the physical museum layouts to verify collections, then complete the remaining scoring categories.</p></div><div class="layout"><section class="card"><h2>Rival final score</h2><p>In-game VP: <b>'+s.aiScore+'</b> · Prestige: <b>'+s.aiPrestige+'</b></p><div class="fields">'+number('collectionVP',s.finalScore?.base??estimate?.total??0,'Collection scoring (base game)')+number('otherVP',s.finalScore?.other??0,'Other eligible bonuses')+'</div><label class="check"><input class="bonus" type="checkbox" value="10" '+((s.finalScore? s.finalScore.choices?.includes(10):estimate?.bonuses.find(x=>x.points===10)?.qualifies)?'checked':'')+'>'+r.name+' qualifying civilization collection (+10)</label><label class="check"><input class="bonus" type="checkbox" value="8" '+((s.finalScore? s.finalScore.choices?.includes(8):estimate?.bonuses.find(x=>x.points===8)?.qualifies)?'checked':'')+'>'+r.d1+' qualifying domain (+8)</label><label class="check"><input class="bonus" type="checkbox" value="5" '+((s.finalScore? s.finalScore.choices?.includes(5):estimate?.bonuses.find(x=>x.points===5)?.qualifies)?'checked':'')+'>'+r.d2+' qualifying domain (+5)</label>'+(s.archEnabled?'<p>Archaeological network VP: '+E.archBonus(s,'ai')+'</p>'+(E.expertBonus(s)?'<p>Regional Expert VP: '+E.expertBonus(s)+'</p>':''):'')+(s.marketEnabled?'<p>Black Market penalty: −'+E.marketPenalty(s.aiMarketFavours,s.aiMarketExhibited,s.aiMarketDiscarded)+' VP</p>':'')+(estimate?'<p class="small">Collection estimate from recorded objects and collection Experts; confirm the physical arrangement and adjust if needed.</p>':'')+'<p class="small">No Public Opinion scoring penalty for the rival in official solo. Include physical-table bonuses not represented by this tracker. Regional Expert VP is automatic; do not add it again. Other Expert collection effects count in collection totals and qualifying bonuses.</p>'+number('yourFinal',s.finalScore?.you??s.youScore,'Your fully calculated final score')+primary('Compare scores','score-final')+'<div id="finalResult">'+(s.finalScore?explain('<strong>'+(s.finalScore.total>s.finalScore.you?'Rival wins':s.finalScore.you>s.finalScore.total?'You win':'Tie on points')+'</strong><p>Rival '+s.finalScore.total+' · You '+s.finalScore.you+' VP</p>'):'')+'</div></section><div class="stack">'+rivalView()+trackers()+'</div></div>'+btn('Undo end of game','undo')}
function activityPanel(){return '<div class="toolbar">'+btn('Export backup','export')+btn('End session and score','end')+'</div><h3>Action deck</h3><p class="small">'+s.deck.length+' draw · '+s.discard.length+' used · '+(s.current===null?'no current card':'1 current')+' · '+s.included.length+' included</p>'+(s.enhanced?'<h3>Spending-priority deck</h3><p class="small">'+(s.priorityDeck||[]).length+' draw · '+(s.priorityDiscard||[]).length+' used · '+(s.priorityCurrent==null?'no current card':'1 current')+' · 24 included</p>':'')+'<h3>Session activity</h3><div class="log">'+(s.logs.length?s.logs.slice(0,24).map(x=>'<p>'+esc(x)+'</p>').join(''):'<p>No actions recorded yet.</p>')+'</div>'}
function phaseHelp(){const help={
 explore:'Take the highest-priority accessible object; use highest useful value for ties. Ignore Public Opinion and closed slots. In Strategic rival, the two decks are drawn together after Exploration. If using an opponent’s archaeological access, pay that curator 1 Prestige. A non-active curator taking an object gives the active curator 1 Prestige.',
 player:'Resolve your physical actions as usual. Purchases from the rival Common Pool are recorded here and update both curators. Use the rival card movement popup for unusual effects and your tracker for your other VP or Prestige changes.',
 deploy:s.enhanced?(s.inventory?'The planner compares missing civilization/domain pairs, collection scoring, network VP, Prestige income, available payment and remaining markers. It chooses an affordable useful placement or saves for a valuable final tier.':'Without registered objects, the legacy planner prioritizes the home network. Register the rival inventory to enable dynamic expedition planning.'):'At most one affordable deployment on the rival’s turn, funded with Prestige.',
 experts:'At most one Expert. Expansion economic Experts take priority early, and positive-net regional Experts late. Regional evaluation uses actual deployments and simulated affordable planned placements after paying for the Expert. The forecast is a conservative house rule. With registered inventory, all civilization and domain Experts are evaluated using current and prospective collection points, distinct civilizations, known hand and affordable Common Pool objects. The highest estimated net collection benefit wins, with Rival priorities as tiebreakers. Count-only sessions retain priority-only recruitment. Refill the physical display after recruitment.',
 market:s.enhanced&&s.inventory?'Enter one visible market object and evaluate. The recommendation compares immediate value, collection and Rival bonuses, opportunity costs of payment objects, reputation and the expedition forecast. A higher spending priority lowers the threshold; confirm only an evaluated recommended purchase. Try another candidate or skip when the recommendation is to decline.':s.enhanced?'Rank eligible affordable objects by civilization goal, first domain, second domain, then other qualifying collections. Within rank choose highest printed value, lowest cost, then oldest space. A non-priority object needs at least two matching members already exhibited. Enter exactly one printed category. Refill purchased slots.':'One eligible object, using one regular exhibition slot. Enter exactly one printed category. Non-priority objects require two matching members. The Action card may cancel a selection. Refill purchased slots.',
 exhibit:'Follow the rival’s priorities and collection fit; use highest useful value when no priority match exists. Regular exhibits are free; value 5 adds one Prestige. Record each object once.',
 pool:'Buy objects that complete or extend useful collections. Choose payment cards before Prestige, following discard preferences. When buying from the human, the rival pays a 1-Prestige fee plus any price shortfall, transfers the payment cards to the human Common Pool, and exhibits immediately. The rival’s own-pool exchange requires reserve cards covering the whole value.',
 discard:'Choose the specified expendable objects, following the rival’s discard preference and protecting useful collections.',
 reset:'Discard Public Opinion cards occupying continent slots during the turn. Replenish the empty slots; when a new Public Opinion appears, place its token and leave it until the next reset. If using the Black Market, drop the oldest card and slide/refill. At the end of the rival turn, update the Headline and Experts as required. Check your hand limit.'
 };return '<p>'+help[s.phase]+'</p>'+(s.phase==='deploy'?deploymentHelp():s.phase==='experts'?expertHelp():'')+btn('Full rules & sources','open-rules')}
function modalView(){if(!modal||!s)return '';const panels={
 you:['Your tracker',yourTracker],rival:['Rival tracker',rivalTracker],focus:['Rival priorities',rivalView],headline:['Headline',headlinePanel],expedition:['Expedition tracker',regionView],market:['Market ledger',marketView],activity:['Session & deck',activityPanel],inventory:['Rival inventory',inventoryPanel],payment:['Investment payment cards',paymentPanel],movement:['Rival card movement',movementPanel],'your-pool':['Buy from rival Common Pool',yourPoolPanel],help:['Phase guidance',phaseHelp],exhibit:['Exhibit object',()=>number('exhibitVal',3,'Printed value',1,5)+primary('Record exhibition','exhibit')]
 };if(!panels[modal])return '';const [title,content]=panels[modal];return '<dialog id="activeDialog" aria-labelledby="modalTitle"><div class="dialog-head"><h2 id="modalTitle">'+title+'</h2>'+btn('Close','close-panel','','close-dialog')+'</div><div class="dialog-body">'+(message?'<p class="error">'+esc(message)+'</p>':'')+content()+'</div></dialog>'}
function gameView(){const rv=E.rivals[s.rival],p=phases(),phase=s.phase,view={explore:exploration,player:playerPhase,deploy:deployPhase,experts:expertPhase,market:marketPhase,exhibit:exhibitPhase,pool:poolPhase,discard:discardPhase,reset:resetPhase}[phase];return '<div class="dashboard"><div class="session-head"><div><strong>Round '+s.round+' · '+(s.active==='you'?'Your turn':'Rival turn')+'</strong><span class="small"> · '+(s.mode==='advanced'?'Advanced':'Normal')+(s.enhanced?' · Strategic rival':s.archEnabled||s.marketEnabled?' · Expansion variant':'')+'</span></div>'+btn('Undo','undo',undo.length?'':'disabled')+'</div><aside class="dashboard-side">'+trackers()+'<div class="panel-dock">'+(s.enhanced||s.inventory?panelButton('inventory','Rival inventory',esc(inventorySummary())):'')+panelButton('focus','Priorities',esc(rv.name+' · '+rv.d1+' · '+rv.d2))+(s.archEnabled?panelButton('expedition','Expeditions',E.tokensUsed(s,'ai')+'/10 rival markers · '+E.archBonus(s,'ai')+' VP'):'')+(s.marketEnabled?panelButton('market','Black Market',s.aiMarketExhibited+' exhibits · −'+E.marketPenalty(s.aiMarketFavours,s.aiMarketExhibited,s.aiMarketDiscarded)+' VP'):'')+panelButton('headline','Headline',esc(headlineSummary()))+panelButton('activity','Log & deck',s.deck.length+' draw · '+s.discard.length+' used')+'</div></aside><section class="card phase-panel" id="phasePanel"><div class="phase-toolbar"><div class="phasebar" aria-label="Turn sequence">'+p.map((x,i)=>'<span class="'+(x===phase?'active':i<p.indexOf(phase)?'done':'')+'">'+phaseNames[x]+'</span>').join('')+'</div>'+btn('Help','panel','data-panel="help"','help-btn')+'</div>'+(message&&!modal?'<p class="error">'+esc(message)+'</p>':'')+prioritySummary()+(s.enhanced&&s.priorityCurrent!=null&&E.investmentOrder(s).includes(phase)?actionSummary():'')+(s.inventoryDraft&&!s.inventory?'<p>Finish registering the rival inventory before continuing.</p>'+primary('Continue registration','panel','data-panel="inventory"'):view())+'</section></div>'}
function captureDraft(){const values={};for(const el of document.querySelectorAll('#phasePanel input, #phasePanel select'))if(el.id)values[el.id]=el.value;return {phase:s.phase,values};}
function restoreDraft(){if(phaseDraft?.phase!==s.phase)return;for(const [id,value] of Object.entries(phaseDraft.values)){const el=$(id);if(el)el.value=value;}for(const prefix of ['take','poolObject'])if($(prefix+'Type'))updateCardCascade(prefix,'restore',phaseDraft.values);}
function openPanel(name){inventoryEdit=null;if(name==='your-pool')tradeDraft={ids:[],payments:[]};if(!modal)phaseDraft=captureDraft();modal=name;message='';render();}
function closePanel(){inventoryEdit=null;modal=null;message='';render();phaseDraft=null;}

function render(){
 // Saves from v0.1.1 may be waiting at the removed Action draw step.
 if(s&&!s.finished&&s.active==='ai'&&s.phase==='draw')s.phase=s.archEnabled?'deploy':s.enhanced?'experts':s.marketEnabled?'market':'exhibit';
 if(s?.enhanced){
  E.initPriorityDeck(s);
  if(!s.finished&&s.active==='ai'&&s.phase!=='explore'&&s.priorityCurrent==null)s.priorityLegacy=true;
 }
 app.innerHTML=(screen==='rules'?rulesView():screen==='setup'||!s?setupView():(s.finished?finalView():gameView())+modalView());if(s&&screen==='game')restoreDraft();save();if($('marketPosition'))updatePrice();updatePoolPrice();const d=$('activeDialog');if(d&&typeof d.showModal==='function'){d.showModal();d.addEventListener('cancel',e=>{e.preventDefault();closePanel()});d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePanel();}});}}
function updatePrice(){
 if($('pricePreview')){const cost=E.rivalMarketCost(s,$('marketVal').value,$('marketPosition').value);$('pricePreview').textContent='Price: '+cost+(s.enhanced&&s.inventory?'':' total cost · '+(s.enhanced?'Payment: '+paymentText(E.purchasePlan(s,cost)):'Available Prestige: '+s.aiPrestige));}
 if($('marketEligible')){
  const r=E.rivals[s.rival],{civ,domain}=marketCategory(),members=s.inventory?E.collectionSize(s,civ==='None'?domain:civ):Number($('marketMembers').value);
  const reason=E.marketEligibility(r,civ,domain,members);
  $('marketEligible').textContent=reason==='priority'?'Eligible: matches a Rival objective.':reason==='collection'?'Eligible: completes or extends a scoring collection.':(civ==='None')===(domain==='None')?'Choose exactly one printed category.':'Not eligible yet: an off-priority object requires at least two qualifying matching objects in his museum.';
 }
 if(s?.phase==='market'&&s.enhanced&&s.inventory&&s.marketOffer&&$('marketEvaluationResult')){
  const current=marketOfferCurrent();$('marketEvaluationResult').hidden=!current;
  if($('marketEvaluationChanged'))$('marketEvaluationChanged').hidden=current;
  if($('marketBuy'))$('marketBuy').disabled=!current;
 }
}
function updatePoolPrice(){
 if($('poolPrice')&&$('poolPayment'))try{const cards=paymentValues('poolPayment'),covered=cards.reduce((n,v)=>n+v,0),value=Number($('poolVal').value),other=$('poolFrom').value==='you',cost=(other?1:0)+Math.max(0,value-covered);$('poolPrice').textContent=other?'Transfer '+cost+' Prestige and '+cards.length+' payment card(s) to you.':covered>=value?'Exchange '+cards.length+' reserve card(s); no Prestige.':'Own-pool exchange requires full card payment.';}catch(e){$('poolPrice').textContent=e.message;}
 if($('yourPoolPreview')&&$('yourPoolPayment'))try{const cards=paymentValues('yourPoolPayment'),objects=paymentValues('yourPoolVal'),value=objects.reduce((n,v)=>n+v,0),masterpieces=objects.filter(v=>v===5).length,cost=objects.length+Math.max(0,value-cards.reduce((n,v)=>n+v,0));$('yourPoolPreview').textContent=objects.length?'Transfer '+cost+' Prestige and '+cards.length+' payment card(s) to rival · +'+value+' VP to you'+(masterpieces?' · +'+masterpieces+' Prestige masterpiece':'')+'.':'Add at least one purchased object.';}catch(e){$('yourPoolPreview').textContent=e.message;}
}
function readSetup(){setup.mode=$('mode').value;setup.difficulty=$('difficulty').value;setup.rival=$('rival').value;setup.arch=$('arch').checked;setup.market=$('market').checked;setup.enhanced=!!$('enhanced')?.checked;setup.home=Number($('home').value)}
document.addEventListener('change',e=>{const cardField=e.target.id?.match(/^(take|inv|pay|poolObject|edit)(Type|Region|Civ|Domain)$/);if(cardField&&$(cardField[1]+'Type')){updateCardCascade(cardField[1],cardField[2]);return;}const placement=e.target.id?.match(/^yourDeploy([0-3])$/);if(placement){if(s&&modal==='expedition'&&e.target.value){const region=Number(placement[1]),slot=e.target.value;change(()=>E.placeAgent(s,region,slot,'you'),'Recorded your '+slotLabel(slot)+' in '+E.regions[region]);}return;}if(e.target.id==='arch'&&$('homefield'))$('homefield').hidden=!e.target.checked;if(e.target.id==='restore'){let file=e.target.files[0];if(!file)return;let fr=new FileReader();fr.onload=()=>{try{let data=JSON.parse(fr.result);if(!valid(data.state))throw Error('Invalid session backup.');if(s&&!confirm('Replace the existing session?'))return;s=data.state;undo=[];screen='game';render()}catch(err){alert(err.message)}};fr.readAsText(file)}if(['marketPosition','marketVal','marketCategory','marketMembers'].includes(e.target.id))updatePrice();if(['poolFrom','poolVal','poolPayment','yourPoolVal','yourPoolPayment'].includes(e.target.id))updatePoolPrice()});
document.addEventListener('input',e=>{if(['marketVal','marketMembers'].includes(e.target.id))updatePrice();if(['poolFrom','poolVal','poolPayment','yourPoolVal','yourPoolPayment'].includes(e.target.id))updatePoolPrice()});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='exhibitVal'){e.preventDefault();if(e.repeat)return;try{recordExhibit();phaseDraft=null}catch(err){alert(err.message)}}});
$('newBtn').onclick=()=>{modal=null;phaseDraft=null;screen='setup';render()};$('rulesBtn').onclick=()=>{if(screen==='setup'&&$('mode'))readSetup();modal=null;phaseDraft=null;screen='rules';render()};
document.addEventListener('click',e=>{let b=e.target.closest('button[data-action]');if(!b||b.disabled)return;const a=b.dataset.action;try{
 if(a==='panel'){openPanel(b.dataset.panel);return}
 if(a==='close-panel'){closePanel();return}
 if(a==='card-value'){setCardValue(b.dataset.prefix,b.dataset.value);return}
 if(a==='inventory-start'){inventoryZone='aiHand';change(()=>E.beginInventory(s,false),'Started inventory registration');return}
 if(a==='inventory-add'){const c=readCard('inv'),z=s.inventoryDraft?.starting?'aiHand':$('inventoryZone').value;inventoryZone=z;change(()=>s.inventory?E.addObject(s,z,c):E.draftCard(s,z,c),'Registered '+E.cardLabel(c));return}
 if(a==='inventory-edit'){const zone=b.dataset.zone,id=Number(b.dataset.id);if(!(s.inventory||s.inventoryDraft)?.[zone]?.some(c=>c.id===id))throw Error('Card not found.');inventoryEdit={zone,id};inventoryZone=zone;message='';render();$('inventoryEditor')?.scrollIntoView?.({block:'nearest'});return}
 if(a==='inventory-cancel-edit'){inventoryEdit=null;message='';render();return}
 if(a==='inventory-save-edit'){const from=b.dataset.zone,id=Number(b.dataset.id),to=s.inventoryDraft?.starting?'aiHand':$('editZone').value,card=readCard('edit');change(()=>{E.editInventoryCard(s,from,to,id,card);inventoryZone=to;inventoryEdit=null},'Corrected inventory card: '+E.cardLabel(card));return}
 if(a==='inventory-remove'||a==='inventory-remove-draft'){const z=b.dataset.zone,id=Number(b.dataset.id),card=(s.inventory||s.inventoryDraft)?.[z]?.find(c=>c.id===id);if(!card)throw Error('Card not found.');if(s.inventory&&!confirm('Remove '+E.cardLabel(card)+' from the inventory? VP and Prestige will not change.'))return;change(()=>{E.removeInventoryCard(s,z,id);inventoryZone=z;inventoryEdit=null},'Removed inventory card: '+E.cardLabel(card));return}
 if(a==='inventory-cancel'){if(confirm('Discard the unfinished inventory registration?'))change(()=>{delete s.inventoryDraft;inventoryEdit=null;modal=null},'Canceled registration');return}
 if(a==='inventory-finish'){const d=s.inventoryDraft;if(!d)throw Error('No registration in progress.');const mismatch=inventoryZones().some(z=>Number.isInteger(s[z])&&s[z]!==d[z].length);if(!d.starting&&mismatch&&!confirm('Entered counts differ from the old tracker. Use the entered physical counts without changing VP or Prestige?'))return;change(()=>{E.finishInventory(s);inventoryEdit=null;modal=null},'Completed rival inventory registration');phaseDraft=null;return}
 if(a==='inventory-move'){const id=Number(b.dataset.id),from=b.dataset.zone,to=$('moveCard'+id).value;if(to==='external'&&!confirm('Remove this card from the tracked inventory?'))return;change(()=>E.transferObject(s,from,to,id),'Corrected inventory movement');return}
 if(a==='trade-toggle'){const id=Number(b.dataset.id);if(tradeDraft.ids.includes(id))tradeDraft.ids=tradeDraft.ids.filter(x=>x!==id);else tradeDraft.ids.push(id);render();return}
 if(a==='trade-add'){tradeDraft.payments.push(readCard('pay'));render();return}
 if(a==='trade-remove'){tradeDraft.payments.splice(Number(b.dataset.id),1);render();return}
 if(a==='trade-buy'){const ids=tradeDraft.ids.slice(),payments=tradeDraft.payments.slice();change(()=>{E.playerTrackedPurchase(s,ids,payments);modal=null;tradeDraft={ids:[],payments:[]}},'You purchased from rival Common Pool');phaseDraft=null;return}
 if(a==='tracked-exhibit'){const id=Number(b.dataset.id);change(()=>{const card=E.recordTrackedExhibit(s,id);s.lastExhibitReceipt={slot:s.exhibited,value:card.value,card}},'Recorded planned exhibition');return}
 if(a==='own-pool-buy'){const id=Number(b.dataset.id);change(()=>E.trackedPoolPurchase(s,'ai',id),'Rival exchanged an object from own Common Pool');return}
 if(a==='external-pool-plan'){const c=readCard('poolObject');change(()=>s.poolOffer=c,'Evaluated your Common Pool object');return}
 if(a==='external-pool-buy'){const c=s.poolOffer;change(()=>{E.trackedPoolPurchase(s,'you',c);s.poolOffer=null},'Rival purchased from your Common Pool');return}

 if(a==='payment-key'||a==='payment-pop'){const id=b.dataset.field,vals=paymentValues(id);if(a==='payment-key')vals.push(Number(b.dataset.value));else vals.pop();$(id).value=vals.join(', ');updatePoolPrice();return}
 if(a==='open-rules'){modal=null;phaseDraft=null;screen='rules';render();return}
 if(a==='start'){readSetup();if(s&&!confirm('Replace the saved session?'))return;s=E.newGame(setup);inventoryEdit=null;undo=[];modal=null;phaseDraft=null;screen='game';if(s.enhanced){E.beginInventory(s,true);modal='inventory';inventoryZone='aiHand';}render();return}
 if(a==='resume'){modal=null;phaseDraft=null;screen='game';render();return}
 if(a==='undo'){if(undo.length){s=undo.pop();inventoryEdit=null;modal=null;phaseDraft=null;message='';render()}return}
 if(a==='next'){nextPhase();return}
 if(a==='adjust-you'){const vals=[int('adjY'),int('adjYP')];change(()=>{[s.youScore,s.youPrestige]=vals;modal=null},'Corrected your totals');phaseDraft=null;return}
 if(a==='adjust-rival'){if(s.inventory){const vp=int('adjAI'),p=int('adjAP');change(()=>{s.aiScore=vp;s.aiPrestige=p;modal=null},'Corrected rival VP and Prestige');return;}const count=id=>$(id)?.value===''||!$(id)?null:int(id);const vals=[int('adjAI'),int('adjAP'),int('adjAH'),count('adjPool'),count('adjMuseum')];change(()=>{if(s.aiHand!==vals[2])s.investmentCards=[];[s.aiScore,s.aiPrestige,s.aiHand,s.aiPool,s.aiMuseum]=vals;modal=null},'Corrected rival totals');phaseDraft=null;return}
 if(a==='rival-prestige'){change(()=>s.aiPrestige++,'Rival received 1 Prestige from effect');return}
 if(a==='move-objects'){const from=$('moveFrom').value,to=$('moveTo').value,n=int('moveCount',1,99);change(()=>{E.moveObjects(s,from,to,n);modal=null},'Rival card movement: '+n+' · '+from+' → '+to);phaseDraft=null;return}
 if(a==='your-pool-buy'){const objects=paymentValues('yourPoolVal'),payments=paymentValues('yourPoolPayment');change(()=>{E.playerPoolPurchase(s,objects,payments);modal=null},'You exhibited from rival Common Pool: '+objects.join(', '));phaseDraft=null;return}
 if(a==='player-borrows'){change(()=>E.playerBorrow(s),'You borrowed rival archaeological access');return}
 if(a==='take'){if(s.phase!=='explore'||s.exploreDone)throw Error('Rival acquisition already resolved.');const card=s.inventory?readCard('take'):null;const reg=card?card.region:s.archEnabled?Number($('takeRegion').value):E.rivals[s.rival].region;const bonus=E.explorationPrestigeBonus(s,reg);change(()=>E.recordRivalAcquisition(s,reg,card),'Rival acquired '+(card?E.cardLabel(card):'from '+E.regions[reg])+(bonus?' · +1 Prestige from archaeological specialization':''));return}
 if(a==='skip-take'){if(s.phase!=='explore'||s.exploreDone)throw Error('Rival acquisition already resolved.');change(()=>{s.exploreDone=true;s.exploreReceipt=null},'Rival acquisition skipped');return}
 if(a==='player-takes'){if(s.active!=='ai'||!s.exploreDone||s.playerTook)throw Error('Resolve the rival acquisition first.');change(()=>{s.aiPrestige++;s.playerTook=true},'You acquired an object on rival turn');return}
 if(a==='draw'){if(s.active!=='ai'||s.phase!=='exhibit'||s.current!==null)throw Error('No Action card to reveal.');change(()=>enterPhase('exhibit'),'Action card revealed');return}
 if(a==='deploy'){const r=Number(b.dataset.region),slot=b.dataset.slot;change(()=>{s.deployReceipt=E.placeAgent(s,r,slot);enterPhase(phases()[phases().indexOf('deploy')+1])},'Rival deployed '+slotLabel(slot)+' in '+E.regions[r]);return}
 if(a==='investment-save'){const cards=[];E.regions.forEach((_,region)=>{const v=$('inv'+region).value.trim();if(v)for(const part of v.split(',')){const value=Number(part.trim());if(!Number.isInteger(value)||value<1||value>5)throw Error('Enter comma-separated card values 1–5.');cards.push({region,value});}});if(cards.length>s.aiHand)throw Error('More payment cards than the rival has in reserve.');change(()=>{s.investmentCards=cards;modal=null},'Updated investment payment cards');phaseDraft=null;return;}
 if(a==='expert-plan'){let offers=readExpertOffers();change(()=>s.expertOffers=offers,'Evaluated Expert display');return;}
 if(a==='expert-buy'){if(!s.enhanced||s.phase!=='experts')throw Error('No Expert purchase available.');if(!expertOffersCurrent())throw Error('Evaluate the changed display first.');const choice=E.expertPlan(s,s.expertOffers||[]);if(!choice)throw Error('No eligible affordable Expert.');change(()=>{E.applyInvestment(s,choice.payment);s.aiExperts??=[];s.aiExperts.push({category:choice.category,cost:choice.cost,round:s.round});s.expertReceipt=choice;enterPhase(phases()[phases().indexOf('experts')+1])},'Recruited '+choice.label+' Expert');return;}
 if(a==='market-plan'){if(!s.enhanced||!s.inventory||s.phase!=='market'||s.marketClosed||s.marketBought)throw Error('No market evaluation available.');const offer=marketOfferInput();phaseDraft=null;change(()=>{s.marketOffer=offer},'Evaluated Black Market object');return}
 if(a==='buy-market'&&s.enhanced&&s.inventory){
  if(!s.marketOffer||!marketOfferCurrent())throw Error('Evaluate the changed market object first.');
  const choice=E.marketEvaluation(s,s.marketOffer);if(!choice.buy)throw Error('Alphonse does not recommend purchasing this object.');
  change(()=>{if(s.priorityCurrent!=null){recordMarket(choice,E.actions[s.current]);enterPhase(phases()[phases().indexOf('market')+1]);}else enterPhase('exhibit',choice);},'Black Market purchase recorded');return;
 }
 if(a==='buy-market'){let v=int('marketVal',1,5),p=Number($('marketPosition').value),cost=E.rivalMarketCost(s,v,p),r=E.rivals[s.rival],{civ,domain}=marketCategory(),members=s.inventory?E.collectionSize(s,civ==='None'?domain:civ):int('marketMembers',0,99),reason=E.marketEligibility(r,civ,domain,members);if(s.phase!=='market'||s.marketClosed||s.marketBought||(!s.enhanced&&s.current!==null&&s.exhibited>=E.actions[s.current].exhibit))throw Error('No purchase available.');if((civ==='None')===(domain==='None'))throw Error('Choose exactly one printed category; the other must be None.');if(!reason)throw Error('Choose an object matching a Rival goal, or enter at least 2 matching objects already exhibited to complete or extend a scoring collection.');const payment=s.enhanced?E.purchasePlan(s,cost):null;if(s.enhanced&&!payment)throw Error('Not enough expendable cards and unreserved Prestige.');if(!s.enhanced&&cost>s.aiPrestige)throw Error('Not enough Prestige.');change(()=>{
  const choice={value:v,position:p,cost,civ,domain,members,reason,payment};
  if(s.enhanced&&s.priorityCurrent!=null){
   recordMarket(choice,E.actions[s.current]);
   enterPhase(phases()[phases().indexOf('market')+1]);
  }else enterPhase('exhibit',choice);
 },'Market selection resolved');return}
 if(a==='exhibit-value'){recordExhibit(Number(b.dataset.value));phaseDraft=null;return}
 if(a==='exhibit'){recordExhibit();phaseDraft=null;return}
 if(a==='pool-buy'){let v=int('poolVal',1,5),values=paymentValues('poolPayment'),num=values.length,covered=values.reduce((n,v)=>n+v,0),from=$('poolFrom').value;change(()=>E.buyFromPool(s,from,v,num,covered),'Common Pool purchase value '+v);return}
 if(a==='discard'){let n=Math.min(E.actions[s.current].discard,s.aiHand),cards=s.inventory?E.discardOrder(s).slice(0,n):null;change(()=>{if(cards)for(const c of cards)E.transferObject(s,'aiHand','aiPool',c.id);else{s.aiHand-=n;E.countChange(s,'aiPool',n);}s.phase='reset'},'Discarded '+(cards?cards.map(E.cardLabel).join('; '):n+' reserve object'));return}
 if(a==='headline-apply'){const id=$('currentHead').value;change(()=>{E.setHeadline(s,id);modal=null},'Headline: '+(E.headlineChoices(s).find(h=>h.id===id)?.label||id));phaseDraft=null;return}
 if(a==='market-adjust'){let n=s.inventory?s.aiMarketExhibited:int('marketExhibited'),f=int('marketFavours'),d=s.inventory?s.aiMarketDiscarded.join(','):$('marketDiscarded').value.trim();let ds=d?d.split(',').map(x=>Number(x.trim())):[];if(ds.some(x=>!Number.isInteger(x)||x<1||x>5))throw Error('Market discard values must be 1–5.');change(()=>{s.aiMarketExhibited=n;s.aiMarketFavours=f;s.aiMarketDiscarded=ds},'Market ledger corrected');return}
 if(a==='export'){let blob=new Blob([JSON.stringify({state:s},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),el=document.createElement('a');el.href=url;el.download='museum-session.json';document.body.appendChild(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);return}
 if(a==='end'){if(confirm('Finish the session and proceed to scoring?'))change(()=>{s.finished=true;modal=null;phaseDraft=null},'Game ended manually');return}
 if(a==='score-final'){let base=int('collectionVP'),other=int('otherVP'),you=int('yourFinal'),bonus=[...document.querySelectorAll('.bonus:checked')].reduce((n,x)=>n+Number(x.value),0),total=s.aiScore+s.aiPrestige+base+other+bonus+(s.archEnabled?E.archBonus(s,'ai'):0)+E.expertBonus(s)-(s.marketEnabled?E.marketPenalty(s.aiMarketFavours,s.aiMarketExhibited,s.aiMarketDiscarded):0);let choices=[...document.querySelectorAll('.bonus:checked')].map(x=>Number(x.value));change(()=>{s.finalScore={base,other,you,total,choices}},'Recorded final scores');return}
 }catch(err){message=err.message;alert(message)}
});
render();
// Explicit refresh preserves the same origin and local game save. No storage clearing.
let appRegistration=null;
function updateStatus(t){const el=$('updateStatus');if(el)el.textContent=t;}
if($('updateBtn'))$('updateBtn').onclick=()=>{
 save();const url=new URL(window.location.href);url.searchParams.set('refresh',Date.now().toString());window.location.replace(url.href);
};
if('serviceWorker' in navigator){
 let hadController=!!navigator.serviceWorker.controller;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{
  if(hadController)updateStatus('Update ready. Tap Refresh app.');
  hadController=true;
 });
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
  appRegistration=reg;
  reg.update().catch(()=>{});
 }).catch(()=>{});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&appRegistration)appRegistration.update().catch(()=>{});});
}

