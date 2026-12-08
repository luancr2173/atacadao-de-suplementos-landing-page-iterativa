import sys, asyncio, os, json
from playwright.async_api import async_playwright
w,h,out=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]; pts=sys.argv[4].split(',')
mob = w<820
os.makedirs(out,exist_ok=True)
PROXY=os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--ignore-certificate-errors'],proxy={'server':PROXY,'bypass':'localhost,127.0.0.1'} if PROXY else None)
    ctx=await b.new_context(viewport={'width':w,'height':h},is_mobile=mob,has_touch=mob,ignore_https_errors=True,device_scale_factor=1)
    pg=await ctx.new_page(); logs=[]
    pg.on('console',lambda m: logs.append(m.type+': '+m.text) if m.type in('error','warning') else None); pg.on('pageerror',lambda e: logs.append('ERR '+str(e)))
    pg.on('requestfailed',lambda r: logs.append('FAIL '+r.url[:100]))
    await pg.goto('http://localhost:8765/index.html',wait_until='networkidle',timeout=90000); await pg.wait_for_timeout(5000)
    for i,pt in enumerate(pts):
      sid,f=pt.split(':'); f=float(f)
      y=await pg.evaluate(f"(()=>{{const s=document.getElementById('{sid}');const t=s.getBoundingClientRect().top+scrollY;return Math.round(t+{f}*Math.max(s.offsetHeight-innerHeight,innerHeight*.5))}})()")
      await pg.evaluate(f"window.scrollTo(0,{y})"); await pg.wait_for_timeout(1600)
      await pg.screenshot(path=f"{out}/{i:02d}_{sid}_{f}.jpg",type='jpeg',quality=70)
    print('\n'.join(logs[:30]))
    await b.close()
asyncio.run(main())
