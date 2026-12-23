from pathlib import Path
import json,base64,re,zipfile
import os
os.chdir(Path(__file__).resolve().parent/'client')
s=Path('index.html').read_text()
files=json.loads(re.search('const files=(.*);',s).group(1))
def enc(f):
 return 'data:image/'+f.split('.')[-1]+';base64,'+base64.b64encode(Path(f).read_bytes()).decode()
s=s.replace('im.src=src','im.src=packedImages[src]||src')
s=s.replace('const flightImages=new Map();','const flightImages=new Map();\nconst packedImages='+json.dumps({f:enc(f) for f in files})+';')
modules=json.loads(re.search('const modules=(.*);',s).group(1))
scripts={f:Path(f).read_text() for f in ['style.css','assets/surfaces.js','rules.js','network.js']+[m+'.js' for m in modules]}
scripts['devtools.js']=scripts['devtools.js'].replace('const offlineCode=null','const offlineCode="111"')
s=s[:s.index(' async function code(')]+' const source='+json.dumps(scripts,ensure_ascii=False).replace('</','<\\/')+''';
 async function code(url){
  const el=document.createElement(url.endsWith('.css')?'style':'script');
  el.textContent=source[url];document.head.append(el);progress()
 }
'''+s[s.index(' async function image('):]
dest=Path(os.environ.get('BBS_OUT','../dist'));dest.mkdir(parents=True,exist_ok=True)
name='Bound_by_Stars_Offline_0.0.2'
(dest/(name+'.html')).write_text(s)
with zipfile.ZipFile(dest/(name+'.zip'),'w',zipfile.ZIP_DEFLATED,compresslevel=4) as f:f.writestr(name+'.html',s)
if os.environ.get('BBS_TEST'):
 (dest/'qa002.html').write_text(s.replace('<title>', '''<script>window.onerror=(m,s,l)=>document.title='FAIL '+m+' '+l;</script><title>''').replace('layout();beginFlight();','layout();setTimeout(test010,100);')+'<script>'+Path('../tests/browser.js').read_text()+'</script>')
