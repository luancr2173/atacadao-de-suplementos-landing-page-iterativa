import asyncio, os, sys, json
from playwright.async_api import async_playwright
PROXY=os.environ.get('HTTPS_PROXY'); url=sys.argv[1]; w,h=int(sys.argv[2]),int(sys.argv[3]); mob=w<820
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--ignore-certificate-errors'],proxy={'server':PROXY,'bypass':'localhost,127.0.0.1'})
    ctx=await b.new_context(viewport={'width':w,'height':h},is_mobile=mob,has_touch=mob); pg=await ctx.new_page()
    cdp=await ctx.new_cdp_session(pg); await cdp.send('Network.enable'); await cdp.send('Performance.enable')
    tot={'bytes':0,'n':0}; kinds={}
    def fin(e): tot['bytes']+=e['encodedDataLength']; tot['n']+=1
    cdp.on('Network.loadingFinished',fin)
    t0=asyncio.get_event_loop().time()
    await pg.goto(url,wait_until='networkidle',timeout=120000)
    load=asyncio.get_event_loop().time()-t0
    await pg.wait_for_timeout(5000)
    end=await pg.evaluate("document.getElementById('time').getBoundingClientRect().top+scrollY")
    m0={x['name']:x['value'] for x in (await cdp.send('Performance.getMetrics'))['metrics']}
    await pg.evaluate("window.__f=0;(function f(){window.__f++;requestAnimationFrame(f)})()")
    # rolagem contínua: 300 passos de ~16ms, do topo até o fim das cenas
    steps=300
    await pg.evaluate(f"""new Promise(r=>{{let i=0;const end={end};const t=setInterval(()=>{{scrollTo(0,end*i/{steps});if(++i>{steps}){{clearInterval(t);r()}}}},16)}})""")
    m1={x['name']:x['value'] for x in (await cdp.send('Performance.getMetrics'))['metrics']}
    frames=await pg.evaluate('window.__f'); secs=m1['Timestamp']-m0['Timestamp']
    d=lambda k: round((m1[k]-m0[k])*1000)
    print(json.dumps({'peso_KB':round(tot['bytes']/1024),'requisicoes':tot['n'],'load_s':round(load,1),
      'rolagem_s':round(secs,1),'fps':round(frames/secs,1),'script_ms':d('ScriptDuration'),'layout_ms':d('LayoutDuration'),'estilo_ms':d('RecalcStyleDuration'),'tarefas_ms':d('TaskDuration')}))
    await b.close()
asyncio.run(main())
