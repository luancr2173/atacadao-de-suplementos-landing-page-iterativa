import asyncio, sys, os
from playwright.async_api import async_playwright
VIEWS=[('desktop',1440,900,False),('tablet',768,1024,True),('celular',390,844,True)]
PROXY=os.environ.get('HTTPS_PROXY')
CHECK=r'''() => {
 const f=[], W=innerWidth, ids=new Set([...document.querySelectorAll('[id]')].map(e=>e.id));
 const vis=e=>{ if(!e.offsetParent && getComputedStyle(e).position!=='fixed') return false; for(let p=e;p&&p!==document.body;p=p.parentElement){const c=getComputedStyle(p); if(+c.opacity<.05||c.visibility==='hidden'||c.display==='none') return false} const r=e.getBoundingClientRect(); return r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<W };
 if (document.documentElement.scrollWidth > W+1) f.push('rolagem horizontal: '+document.documentElement.scrollWidth+'px');
 document.querySelectorAll('img').forEach(i=>{ if(i.complete && !i.naturalWidth) f.push('imagem quebrada: '+i.getAttribute('src')) });
 document.querySelectorAll('a[href^="#"]').forEach(a=>{ const h=a.getAttribute('href').slice(1); if(h && !ids.has(h)) f.push('âncora inexistente: #'+h) });
 document.querySelectorAll('p,li,dd,figcaption').forEach(e=>{ if(!vis(e))return; const r=e.getBoundingClientRect(), lh=parseFloat(getComputedStyle(e).lineHeight)||20;
   if(r.width>0 && r.width<140 && r.height>lh*3.2 && e.textContent.trim().length>30) f.push('texto espremido ('+Math.round(r.width)+'px): '+e.textContent.trim().slice(0,50)) });
 document.querySelectorAll('h1,h2,h3,.btn,.tag').forEach(e=>{ if(!vis(e))return; if(e.scrollWidth>e.clientWidth+2 && getComputedStyle(e).overflow!=='hidden') f.push('texto vazando: '+e.textContent.trim().slice(0,40)) });
 const box=[...document.querySelectorAll('h1,h2,h3,.btn,.stat b,#lv-eq span,.chip')].filter(e=>vis(e) && !e.closest('[aria-hidden=true],#mmenu,#ct-track')).map(e=>[e,e.getBoundingClientRect()]);
 for(let i=0;i<box.length;i++) for(let j=i+1;j<box.length;j++){ const [a,r]=box[i],[b,s]=box[j];
   if(a.contains(b)||b.contains(a)) continue; const x=Math.min(r.right,s.right)-Math.max(r.left,s.left), y=Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top);
   if(x>4 && y>4) f.push('sobreposição: "'+a.textContent.trim().slice(0,25)+'" x "'+b.textContent.trim().slice(0,25)+'"') }
 const fl=document.querySelector('.wa-float'); if(fl && vis(fl)){ const q=fl.getBoundingClientRect(); box.forEach(([e,r])=>{ if(e===fl)return; const x=Math.min(r.right,q.right)-Math.max(r.left,q.left), y=Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top); if(x>4&&y>4) f.push('botão flutuante cobre: '+e.textContent.trim().slice(0,30)) }) }
 if (W<600) document.querySelectorAll('a.btn,button,#nav a,summary,.chip').forEach(e=>{ if(!vis(e))return; const r=e.getBoundingClientRect(); if(r.width && r.height<40 && !e.closest('[aria-hidden=true]')) f.push('alvo de toque pequeno: '+e.textContent.trim().slice(0,30)) });
 return f }'''
async def main():
  total=0; pts=[s.split(':') for s in sys.argv[1].split(',')]
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--ignore-certificate-errors'],proxy={'server':PROXY,'bypass':'localhost,127.0.0.1'} if PROXY else None)
    for nome,w,h,mob in VIEWS:
      ctx=await b.new_context(viewport={'width':w,'height':h},is_mobile=mob,has_touch=mob,ignore_https_errors=True)
      page=await ctx.new_page(); f=[]
      page.on('console',lambda m:f.append('console: '+m.text) if m.type=='error' else None)
      page.on('pageerror',lambda e:f.append('JS: '+str(e)))
      page.on('requestfailed',lambda r:f.append('falhou: '+r.url[:90]))
      page.on('response',lambda r:f.append(f'HTTP {r.status}: '+r.url[:90]) if r.status>=400 else None)
      await page.goto('http://localhost:8765/index.html',wait_until='networkidle',timeout=90000); await page.wait_for_timeout(5000)
      for sid,fr in pts:
        y=await page.evaluate(f"(()=>{{const s=document.getElementById('{sid}');const t=s.getBoundingClientRect().top+scrollY;return Math.round(t+{fr}*Math.max(s.offsetHeight-innerHeight,innerHeight*.5))}})()")
        await page.evaluate(f'scrollTo(0,{y})'); await page.wait_for_timeout(500)
        f+=[f'[{sid} {fr}] '+x for x in await page.evaluate(CHECK)]
      for l in await page.evaluate("[...new Set([...document.querySelectorAll('a[href]')].map(a=>a.href))]"):
        if 'localhost' in l:
          r=await page.request.get(l.split('#')[0]); 
          if r.status!=200: f.append('link quebrado: '+l)
        elif not l.startswith('https://'): f.append('link estranho: '+l)
      f=sorted(set(f)); total+=len(f)
      print(('OK  ' if not f else 'FALHOU ')+f'[{nome}]'); [print('   - '+x) for x in f]
      await ctx.close()
    await b.close()
  print(f'\nTotal de falhas: {total}')
asyncio.run(main())
