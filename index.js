const express = require('express');
const app = express();
app.use(express.json());

const DEALS = [
  {id:'D001',co:'Meridian Tech',       i:'A.K.',st:'negotiation',amt:320000,ind:'SaaS',         days:42,reg:'West',   no:'Legal review pending'},
  {id:'D002',co:'Northgate Health',    i:'B.R.',st:'proposal',   amt:185000,ind:'Healthcare',   days:18,reg:'East',   no:'RFP submitted'},
  {id:'D003',co:'Atlas Logistics',     i:'C.M.',st:'closed-won', amt:540000,ind:'Logistics',    days:91,reg:'Central',no:'Multi-year contract signed'},
  {id:'D004',co:'Prism Financial',     i:'D.L.',st:'discovery',  amt:95000, ind:'Finance',      days:12,reg:'West',   no:'Demo complete'},
  {id:'D005',co:'Vertex Manufacturing',i:'E.T.',st:'negotiation',amt:410000,ind:'Manufacturing',days:55,reg:'East',   no:'Price pushback from procurement'},
  {id:'D006',co:'Summit Retail',       i:'F.N.',st:'proposal',   amt:128000,ind:'Retail',       days:9, reg:'Central',no:'Evaluating 2 other vendors'},
  {id:'D007',co:'Cascade Media',       i:'G.P.',st:'closed-won', amt:215000,ind:'Media',        days:77,reg:'West',   no:'Expansion from pilot'},
  {id:'D008',co:'Ironclad Legal',      i:'H.S.',st:'discovery',  amt:72000, ind:'Legal',        days:5, reg:'East',   no:'Security review sent'},
  {id:'D009',co:'Solaris Energy',      i:'J.W.',st:'proposal',   amt:290000,ind:'Energy',       days:22,reg:'West',   no:'Pilot results strong'},
  {id:'D010',co:'Beacon Education',    i:'K.A.',st:'negotiation',amt:145000,ind:'EdTech',       days:31,reg:'Central',no:'Finalising terms'},
];

function buildContext(persona) {
  const tot = DEALS.reduce((s,d) => s+d.amt, 0);
  const closed = DEALS.filter(d => d.st==='closed-won');
  const open = DEALS.filter(d => d.st!=='closed-won');
  const risk = open.filter(d => d.days>30);
  return `You are a CRM AI assistant for a B2B sales team. You have anonymised Salesforce data (PII stripped — contacts are initials only). Be concise and actionable. Format amounts as $320K not $320000. Flag risks proactively. Suggest a follow-up question when useful.

DEALS DATA: ${JSON.stringify(DEALS)}

METRICS:
- Total pipeline: $${(tot/1e6).toFixed(1)}M
- Win rate: ${Math.round(closed.length/DEALS.length*100)}%
- Avg deal size: $${Math.round(tot/DEALS.length/1000)}K
- At-risk (>30 days in current stage): ${risk.map(d=>d.co).join(', ')}

Current user persona: ${persona || 'sales-manager'}.`;
}

app.get('/api/deals', (req, res) => res.json(DEALS));

app.get('/api/metrics', (req, res) => {
  const tot = DEALS.reduce((s,d) => s+d.amt, 0);
  const closed = DEALS.filter(d => d.st==='closed-won');
  const open = DEALS.filter(d => d.st!=='closed-won');
  res.json({
    total: tot,
    win_rate: Math.round(closed.length/DEALS.length*100),
    avg: Math.round(tot/DEALS.length),
    at_risk: open.filter(d=>d.days>30).length
  });
});

app.post('/api/chat', async (req, res) => {
  const { messages, persona } = req.body;
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'ANTHROPIC_API_KEY not set in Secrets' });

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1024,
        system: buildContext(persona),
        messages
      })
    });
    const data = await r.json();
    if (data.error) throw new Error(data.error.message);
    res.json({ content: data.content[0].text });
  } catch(e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/', (req, res) => res.send(HTML));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Running on port ${PORT}`));

const HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>CRM Intelligence · Claude POC</title>
<style>
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
:root{--bg:#0f1117;--bg2:#171b24;--bg3:#1e2330;--bd:rgba(255,255,255,0.07);--bd2:rgba(255,255,255,0.13);--tx:#e8eaf0;--tx2:#8b91a8;--tx3:#50566e;--gr:#1cb87a;--gdim:rgba(28,184,122,0.12);--bl:#4a9eff;--bdim:rgba(74,158,255,0.09);--am:#f5a623;--adim:rgba(245,166,35,0.09);--re:#ff5c5c;--r:8px;--rs:5px}
body{font-family:system-ui,-apple-system,sans-serif;background:var(--bg);color:var(--tx);display:grid;grid-template-columns:240px 1fr;height:100vh;overflow:hidden}
.side{background:var(--bg2);border-right:1px solid var(--bd);display:flex;flex-direction:column;overflow:hidden}
.sh{padding:14px 16px;border-bottom:1px solid var(--bd)}
.brand{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:500}
.bdot{width:9px;height:9px;border-radius:50%;background:var(--gr)}
.bsub{font-size:10px;color:var(--tx3);margin-top:3px;padding-left:17px}
.sb{flex:1;overflow-y:auto;padding:12px 11px}
.sb::-webkit-scrollbar{width:0}
.sl{font-size:10px;font-weight:500;color:var(--tx3);text-transform:uppercase;letter-spacing:.07em;margin:0 2px 7px;display:block}
.mg{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-bottom:14px}
.mc{background:var(--bg3);border-radius:var(--rs);padding:9px 10px}
.ml{font-size:10px;color:var(--tx3);margin-bottom:2px}
.mv{font-size:17px;font-weight:500}
.md{font-size:10px;margin-top:2px}
.up{color:var(--gr)}.dn{color:var(--re)}
.di{display:flex;align-items:center;gap:7px;padding:7px 3px;border-bottom:1px solid var(--bd);border-radius:3px}
.di:last-child{border-bottom:none}
.dav{width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:500;flex-shrink:0}
.dbo{flex:1;min-width:0}
.dc{font-size:11px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ds{font-size:9px;color:var(--tx3);margin-top:1px}
.da{font-size:10px;font-weight:500;flex-shrink:0}
.bg{display:inline-block;padding:1px 5px;border-radius:3px;font-size:8px;font-weight:500}
.sn{background:var(--adim);color:var(--am)}.sp{background:var(--bdim);color:var(--bl)}.sc{background:var(--gdim);color:var(--gr)}.sd{background:rgba(150,120,255,.1);color:#a088ff}
.main{display:flex;flex-direction:column;overflow:hidden}
.tb{background:var(--bg2);border-bottom:1px solid var(--bd);padding:12px 18px;display:flex;align-items:center;justify-content:space-between;flex-shrink:0}
.tt{font-size:14px;font-weight:500}
.ts{font-size:11px;color:var(--tx3);margin-top:2px}
.tr{display:flex;align-items:center;gap:7px}
.pill{display:flex;align-items:center;gap:5px;border:1px solid var(--bd);border-radius:20px;padding:4px 10px;font-size:11px;color:var(--tx2);background:var(--bg3)}
.adot{width:6px;height:6px;border-radius:50%;background:var(--gr);animation:bl 2.5s ease-in-out infinite}
@keyframes bl{0%,100%{opacity:1}50%{opacity:.3}}
.phpill{background:rgba(245,102,0,.07);border-color:rgba(245,102,0,.2);color:#f56600}
select{background:var(--bg3);border:1px solid var(--bd);color:var(--tx2);border-radius:var(--rs);padding:4px 8px;font-size:11px;font-family:inherit;cursor:pointer}
.msgs{flex:1;overflow-y:auto;padding:18px;display:flex;flex-direction:column;gap:12px}
.msgs::-webkit-scrollbar{width:4px}
.msgs::-webkit-scrollbar-thumb{background:var(--bd2);border-radius:2px}
.wc{margin:auto;text-align:center;padding:28px}
.wi{width:44px;height:44px;background:var(--gdim);border-radius:13px;margin:0 auto 13px;display:flex;align-items:center;justify-content:center;font-size:20px}
.wh{font-size:16px;font-weight:500;margin-bottom:7px}
.wp{font-size:12px;color:var(--tx2);line-height:1.8;max-width:300px;margin:0 auto}
.mr{display:flex;gap:9px}
.mr.u{flex-direction:row-reverse}
.mav{width:24px;height:24px;border-radius:50%;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:500}
.mav.ai{background:var(--gdim);color:var(--gr)}
.mav.u{background:var(--bdim);color:var(--bl)}
.mb{max-width:80%;background:var(--bg2);border:1px solid var(--bd);border-radius:var(--r);padding:10px 13px;font-size:13px;line-height:1.7}
.mr.u .mb{background:var(--bdim);border-color:rgba(74,158,255,.18);color:#9dc4ff}
.mb strong{font-weight:500;color:var(--tx)}
.fbr{display:flex;gap:6px;margin-top:8px;padding-top:8px;border-top:1px solid var(--bd)}
.fb{background:none;border:1px solid var(--bd);border-radius:var(--rs);padding:3px 8px;font-size:11px;color:var(--tx3);cursor:pointer;font-family:inherit}
.fb:hover{border-color:var(--bd2);color:var(--tx2)}
.typ{display:flex;gap:4px;align-items:center;padding:10px 13px}
.td{width:5px;height:5px;border-radius:50%;background:var(--tx3);animation:bo 1.2s infinite}
.td:nth-child(2){animation-delay:.2s}.td:nth-child(3){animation-delay:.4s}
@keyframes bo{0%,100%{transform:translateY(0);opacity:.35}50%{transform:translateY(-5px);opacity:1}}
.sgs{padding:0 18px 10px;display:flex;gap:6px;flex-wrap:wrap;flex-shrink:0}
.sg{background:var(--bg2);border:1px solid var(--bd);border-radius:20px;padding:5px 12px;font-size:12px;color:var(--tx2);cursor:pointer;font-family:inherit;white-space:nowrap}
.sg:hover{border-color:var(--gr);color:var(--gr);background:var(--gdim)}
.inw{padding:12px 18px 14px;background:var(--bg2);border-top:1px solid var(--bd);flex-shrink:0}
.inr{display:flex;gap:8px;align-items:flex-end}
textarea{flex:1;resize:none;background:var(--bg3);border:1px solid var(--bd);border-radius:var(--r);padding:10px 13px;font-family:inherit;font-size:13px;color:var(--tx);line-height:1.5;min-height:42px;max-height:100px}
textarea:focus{outline:none;border-color:var(--gr)}
textarea::placeholder{color:var(--tx3)}
.snd{width:38px;height:38px;border-radius:var(--rs);background:var(--gr);border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;color:#071a10;flex-shrink:0}
.snd:hover{opacity:.85}.snd:disabled{opacity:.3;cursor:not-allowed}
.inf{margin-top:6px;display:flex;justify-content:space-between;font-size:10px;color:var(--tx3)}
.abar{padding:5px 18px;background:var(--bg);border-top:1px solid var(--bd);display:flex;gap:16px;font-size:10px;color:var(--tx3);flex-shrink:0}
</style>
</head>
<body>
<aside class="side">
  <div class="sh">
    <div class="brand"><div class="bdot"></div>CRM Intelligence</div>
    <div class="bsub">Anonymised Salesforce · Claude POC</div>
  </div>
  <div class="sb">
    <span class="sl">Pipeline</span>
    <div class="mg">
      <div class="mc"><div class="ml">Total</div><div class="mv" id="m-t">—</div><div class="md up">↑ 12% vs Q2</div></div>
      <div class="mc"><div class="ml">Win rate</div><div class="mv" id="m-w">—</div><div class="md dn">↓ 3pts</div></div>
      <div class="mc"><div class="ml">Avg deal</div><div class="mv" id="m-a">—</div><div class="md up">↑ $11K</div></div>
      <div class="mc"><div class="ml">At risk</div><div class="mv dn" id="m-r">—</div><div class="md" style="color:var(--tx3)">deals >30d</div></div>
    </div>
    <span class="sl">Deals</span>
    <div id="dl">Loading…</div>
  </div>
</aside>

<main class="main">
  <div class="tb">
    <div><div class="tt">Ask your pipeline</div><div class="ts">Anonymised data · No PII · claude-sonnet-4</div></div>
    <div class="tr">
      <select id="persona">
        <option value="sales-manager">Sales Manager</option>
        <option value="sales-rep">Sales Rep</option>
        <option value="vp-sales">VP Sales</option>
        <option value="rev-ops">RevOps</option>
      </select>
      <div class="pill"><div class="adot"></div>Claude online</div>
      <div class="pill phpill">🦔 PostHog</div>
    </div>
  </div>

  <div class="msgs" id="msgs">
    <div class="wc" id="wc">
      <div class="wi">🤖</div>
      <div class="wh">CRM Intelligence ready</div>
      <p class="wp">Ask anything about your pipeline. Powered by Claude with your anonymised Salesforce data. Interactions tracked by PostHog.</p>
    </div>
  </div>

  <div class="sgs" id="sgs">
    <button class="sg" onclick="sg('Which deals are at risk of slipping this quarter?')">Which deals are at risk?</button>
    <button class="sg" onclick="sg('Win rate by industry?')">Win rate by industry</button>
    <button class="sg" onclick="sg('Deals stuck in negotiation over 30 days?')">Stuck in negotiation</button>
    <button class="sg" onclick="sg('Give me an executive pipeline summary')">Exec summary</button>
    <button class="sg" onclick="sg('Which region has the strongest pipeline?')">Pipeline by region</button>
  </div>

  <div class="inw">
    <div class="inr">
      <textarea id="inp" placeholder="Ask about pipeline, deals, forecast…" rows="1" onkeydown="hk(event)" oninput="rsz(this)"></textarea>
      <button class="snd" id="snd" onclick="send()">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
      </button>
    </div>
    <div class="inf"><span>PII stripped · API key never leaves server</span><span id="qc">0 queries</span></div>
  </div>
  <div class="abar">
    <span>Queries: <span id="sq">0</span></span>
    <span>Messages: <span id="sm">0</span></span>
    <span>Helpful: <span id="sh">0</span></span>
    <span>PostHog events: <span id="se">0</span></span>
  </div>
</main>

<script>
const AVC=[['#1a3a2a','#1cb87a'],['#1a2a3a','#4a9eff'],['#2a1a3a','#a088ff'],['#3a2a1a','#f5a623'],['#2a1a1a','#ff5c5c']];
const SC={negotiation:'sn',proposal:'sp','closed-won':'sc',discovery:'sd'};
let hist=[],evts=0,qs=0,ms=0,hl=0;
const SID='s'+Date.now();

function ph(e,p={}){evts++;document.getElementById('se').textContent=evts;console.log('[PostHog]',{event:e,...p,persona:document.getElementById('persona').value,session_id:SID});}

async function loadData(){
  const[m,d]=await Promise.all([fetch('/api/metrics').then(r=>r.json()),fetch('/api/deals').then(r=>r.json())]);
  document.getElementById('m-t').textContent='$'+(m.total/1e6).toFixed(1)+'M';
  document.getElementById('m-w').textContent=m.win_rate+'%';
  document.getElementById('m-a').textContent='$'+Math.round(m.avg/1000)+'K';
  document.getElementById('m-r').textContent=m.at_risk;
  document.getElementById('dl').innerHTML=d.slice(0,8).map((x,i)=>{
    const[bg,fg]=AVC[i%5],r=x.days>30&&x.st!=='closed-won';
    return\`<div class="di"><div class="dav" style="background:\${bg};color:\${fg}">\${x.i}</div><div class="dbo"><div class="dc">\${x.co}\${r?' ⚠':''}</div><div class="ds"><span class="bg \${SC[x.st]||''}">\${x.st}</span></div></div><div class="da">$\${Math.round(x.amt/1000)}K</div></div>\`;
  }).join('');
  ph('app_loaded',{deals:d.length});
}

const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const fmt=s=>esc(s).replace(/\\*\\*(.*?)\\*\\*/g,'<strong>$1</strong>').replace(/\\n/g,'<br>');
const scr=()=>{const m=document.getElementById('msgs');m.scrollTop=m.scrollHeight;};

function addU(t){
  document.getElementById('wc')?.remove();document.getElementById('sgs').style.display='none';
  const d=document.createElement('div');d.className='mr u';
  d.innerHTML=\`<div class="mav u">You</div><div class="mb">\${esc(t)}</div>\`;
  document.getElementById('msgs').appendChild(d);scr();ms++;document.getElementById('sm').textContent=ms;
}
function addTyp(){
  const id='t'+Date.now(),d=document.createElement('div');d.className='mr';d.id=id;
  d.innerHTML='<div class="mav ai">AI</div><div class="mb"><div class="typ"><div class="td"></div><div class="td"></div><div class="td"></div></div></div>';
  document.getElementById('msgs').appendChild(d);scr();return id;
}
function addAI(text){
  const id='m'+Date.now(),d=document.createElement('div');d.className='mr';d.id=id;
  d.innerHTML=\`<div class="mav ai">AI</div><div class="mb">\${fmt(text)}<div class="fbr"><button class="fb" onclick="rt('\${id}',true,this)">👍 Helpful</button><button class="fb" onclick="rt('\${id}',false,this)">👎 Not helpful</button></div></div>\`;
  document.getElementById('msgs').appendChild(d);scr();ms++;document.getElementById('sm').textContent=ms;return id;
}
function rt(id,g,btn){
  ph('response_rated',{rating:g?'helpful':'not_helpful'});
  if(g){hl++;document.getElementById('sh').textContent=hl;}
  btn.closest('.fbr').innerHTML=\`<span style="font-size:10px;color:var(--tx3)">\${g?'👍 Helpful':'👎 Noted'}</span>\`;
}

async function callClaude(text){
  hist.push({role:'user',content:text});
  document.getElementById('snd').disabled=true;
  const tid=addTyp();ph('query_sent',{preview:text.substring(0,60)});
  try{
    const r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:hist,persona:document.getElementById('persona').value})});
    const data=await r.json();
    document.getElementById(tid)?.remove();
    if(data.error)throw new Error(data.error);
    hist.push({role:'assistant',content:data.content});
    const mid=addAI(data.content);
    qs++;document.getElementById('sq').textContent=qs;document.getElementById('qc').textContent=qs+' queries';
    ph('response_received',{msg_id:mid});
  }catch(e){
    document.getElementById(tid)?.remove();
    addAI('Error: '+e.message);
    ph('api_error',{error:e.message});
  }
  document.getElementById('snd').disabled=false;
}

function send(){const el=document.getElementById('inp'),v=el.value.trim();if(!v)return;el.value='';el.style.height='auto';addU(v);callClaude(v);}
function sg(t){ph('suggestion_clicked',{text:t});addU(t);callClaude(t);}
function hk(e){if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send();}}
function rsz(el){el.style.height='auto';el.style.height=Math.min(el.scrollHeight,100)+'px';}
document.getElementById('persona').addEventListener('change',e=>ph('persona_switched',{persona:e.target.value}));
loadData();ph('session_started');
</script>
</body>
</html>`;
