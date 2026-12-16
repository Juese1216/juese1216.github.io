"""Reproduce the numerical companion for the SC'25 paper from a user-provided
PDF and the verified HyTiS-aes v2 archive. No archive code is executed.

Run with Python 3 and pypdf. The path indices and calibrated axes below are
specific to the ACM version of DOI 10.1145/3712285.3759771, not arbitrary PDFs.
"""
from pathlib import Path
import hashlib, json, sys
if len(sys.argv)!=3:
 raise SystemExit('usage: python tools/paper_data.py path-to-paper.pdf path-to-hytis_artifacts.zip')
root=Path(__file__).resolve().parents[1]
out=root/'data'
out.mkdir(exist_ok=True)
assert hashlib.md5(Path(sys.argv[2]).read_bytes()).hexdigest()=='ba028ffe10f256d3bc19a7f61263c31a'
import logging;logging.disable(logging.CRITICAL)
import pypdf
r=pypdf.PdfReader(sys.argv[1])
def obj(p,n):
 x=r.pages[p-1]['/Resources']['/XObject'][n]
 while len(x.get_data())<40:x=next(iter(x['/Resources']['/XObject'].values())).get_object()
 return x
charts={'f1':obj(2,'/Fm1'),'f5':obj(4,'/Im12'),'f9h':obj(9,'/Fm11'),'f9a':obj(9,'/Fm12'),'f10':obj(10,'/Fm13'),'f11':obj(10,'/Fm14')}

from pypdf.generic import ContentStream
def ops(name):
 s=ContentStream(charts[name],r)
 return s.operations
def paths(name):
 paths=[];xyz=[];g=[];rgb='gray'
 for a,o in ops(name):
  if o==b'q':g.append(rgb)
  if o==b'Q':rgb=g.pop()
  if o in [b'RG',b'rg']:rgb=''.join('%02x'%round(i*255) for i in a)
  if o in [b'G',b'g']:rgb='gray'
  if o==b'm':xyz=[(float(a[0]),float(a[1]))]
  if o==b'l':xyz.append((float(a[0]),float(a[1])))
  if o in [b'S',b'B',b'f',b's',b'f*',b'b',b'B*']:
   if xyz:paths.append((rgb,o.decode(),xyz))
   xyz=[]
 return paths
def marks(name):
 marks={};x=y=0;g=[]
 for a,o in ops(name):
  if o==b'q':g.append((x,y))
  elif o==b'Q':x,y=g.pop()
  elif o==b'cm':x+=float(a[4]);y+=float(a[5])
  elif o==b'Do':marks.setdefault(str(a[0]),[]).append((x,y))
 return marks

import csv,ast,zipfile,io
z=zipfile.ZipFile(sys.argv[2])
csvbytes=z.read('hytis_artifacts/adasche/tile_layouts/tmp.csv')
rows=list(csv.DictReader(io.StringIO(csvbytes.decode())))
methods=['row_major','col_major','grouped','grouped_n']
def vals(row,metric):return [float(row['pst_tma_mm__'+key+'.'+metric]) for key in methods]
def time5(y):return 2**((y-117.529532)/37.114131)

def writecsv(name,header,body):
 with open(out/(name+'.csv'),'w',encoding='utf-8-sig',newline='') as f:
  w=csv.writer(f)
  w.writerow(header.split(','))
  w.writerows(body)

# Figure 1. Only include markers inside the visible plotting area.
f1=marks('f1')
def m1(x):return round(1000+(x-54.74)*3500/317.86)
def ms1(y):return round(.025+(y-42.68)*.115/100.96,6)
q1=[[m1(x),ms1(y),ms1(t)] for (x,y),(x1,t) in zip(f1['/M0'],f1['/M1']) if 54.74<=x<=372.6 and abs(x-x1)<.000001]
assert [v[0] for v in q1]==list(range(1024,4481,64))
writecsv('fig1-plot','M,cuBLAS_ms_approx,Inductor_Triton_ms_approx',q1)

# Figure 5. Use the authors' source CSV and verify every mark independently.
q5=[]
mk5=marks('f5')
p5=paths('f5')
assert len(rows)==23
for i,row in enumerate(rows):
 t=vals(row,'t')
 read=vals(row,'DmRd.sum')
 chosen=read.index(min(read))
 for j in range(4):
  assert abs(t[j]-time5(mk5['/P'+str(j)][i][1]))<.000001
 assert abs(t[chosen]-time5(p5[12][2][i][1]))<.000001
 delta=float(row['DmRd.sum.diff'])
 assert abs(delta-(p5[21+i][2][2][1]-27.76)*20/(61.71064-27.76))<.00001
 q5.append(dict(shape=list(ast.literal_eval(row['mnk'])),tile=ast.literal_eval(row['cfg']),ms=t,
   read=read,write=vals(row,'DmWt.sum'),hit=vals(row,'L2tHit.pct'),pick=chosen,diff=delta))
(out/'fig5-original.csv').write_bytes(csvbytes)
writecsv('fig5-tidy','sample,M,N,K,bM,bN,bK,layout,time_ms,DRAM_read_GiB,DRAM_write_GiB,L2_hit_pct,lowest_read',
 ([i+1,*a['shape'],*a['tile'][:3],method,a['ms'][j],a['read'][j],a['write'][j],a['hit'][j],int(j==a['pick'])] for i,a in enumerate(q5) for j,method in enumerate(['Row','Column','Group-M','Group-N'])))

# Figure 9. Compare the KDE outlines and the three graphical reference marks.
# This is not a way to recover individual benchmark runs.
q9={}
names=['Split-K','Stream-K','Inductor-Triton','HyTiS (L1)','HyTiS (STL)','HyTiS']
for gpu,graph in [('H100','f9h'),('A100','f9a')]:
 pp=paths(graph)
 q9[gpu]=[]
 def norm(y):
  return round(1+.5*(y-pp[18][2][0][1])/(pp[20][2][0][1]-pp[18][2][0][1]),5)
 for i,label in enumerate(names):
  center=pp[9+i][2][0][0]
  lo,med,hi=[norm(pp[j][2][0][1]) for j in [29+i,41+i,23+i]]
  points=pp[3+i][2][1:101]
  width=max(abs(x-center) for x,y in points)
  shape=[round(abs(x-center)*1000/width) for x,y in points]
  assert len(shape)==100 and lo<med<hi and norm(points[-1][1])==hi
  q9[gpu].append(dict(label=label,lo=lo,med=med,hi=hi,width=shape))
writecsv('fig9-plot','gpu,method_as_labelled,low_approx,median_approx,high_approx',(
 [gpu,v['label'],v['lo'],v['med'],v['hi']] for gpu,series in q9.items() for v in series))
writecsv('fig9-density-contours','gpu,method_as_labelled,normalized_speedup_approx,relative_half_width',(
 [gpu,v['label'],round(v['lo']+(v['hi']-v['lo'])*i/99,6),w/1000] for gpu,series in q9.items() for v in series for i,w in enumerate(v['width'])))

# Figure 10. The 512..8000 domain and 64 steps match exps-1.0/fig10.py.
p10=paths('f10')
def m10(x):return round(512+(x-54.02)*7488/318.535)
q10=[]
for part,n,k,zero,ymax,si,areas in [('a',1024,4096,192.224,.23,17,range(2,6)),('b',2048,8192,53.624,.90,52,range(32,40))]:
 mvals=[]
 for line in zip(*[p10[si+j][2] for j in range(3)]):
  a={m10(x) for x,y in line}
  assert len(a)==1
  m=a.pop()
  if 512<=m<=8000:mvals.append([m]+[round((y-zero)*ymax/84.976,6) for x,y in line])
 assert [v[0] for v in mvals]==list(range(512,8001,64))
 spans=[[min(m10(x) for x,y in p10[j][2]),max(m10(x) for x,y in p10[j][2])] for j in areas]
 q10.append(dict(n=n,k=k,curves=mvals,spans=spans))
writecsv('fig10-plot','panel,M,N,K,cuBLAS_ms_approx,Inductor_Triton_ms_approx,HyTiS_ms_approx,shaded_region',
 ([part,v[0],panel['n'],panel['k'],*v[1:],int(any(l<=v[0]<=r for l,r in panel['spans']))] for part,panel in zip(['a','b'],q10) for v in panel['curves']))

# Figure 11. Markers at the same position are retained. The two plots do
# not necessarily show all 1,000 inputs and must not be joined by row number.
m11=marks('f11')
q11=[]
for idx,(left,bottom,dY) in enumerate([(50.69,56.235676,28.551351),(297.29,53.198298,22.476596)]):
 coords=[]
 for x,y in m11['/M'+str(idx)]:
  vtile=round((x-left)*8000/183.265)
  val=round(1+.1*(y-bottom)/dY,5)
  if 0<=vtile<=8000 and 41.96<=y<=147.6:
   coords.append([vtile,val])
 q11.append(coords)
writecsv('fig11-plot','threshold,vtiles,lower_bound_approx',
 (['l'+str(i+1),*pt] for i,group in enumerate(q11) for pt in group))

# Table 1. These are the authors' qualitative classifications, not timings.
t1=[
 ['Inductor',0,1,'Fixed','None'],
 ['Split-K',1,0,'Fixed','Accumulation Sync.'],
 ['Stream-K',1,0,'Fixed','Accumulation Sync.'],
 ['MikPoly',0,0,'-','None'],
 ['HyTiS',1,1,'Adaptive','None']]
writecsv('table1-paper','method,wave_quantization,auto_scheduling,tile_layout,additional_overhead',t1)

# Table 2. Parse only literals from the two public programs. The sample list
# includes repeated inputs, so retain both positions, without inventing times.
def workload_spec(name):
 source=z.read('hytis_artifacts/exps-1.0/'+name+'.py').decode('utf8')
 syntax=ast.parse(source)
 nks=next(ast.literal_eval(node.value) for node in syntax.body if isinstance(node,ast.Assign)
          and getattr(node.targets[0],'id',None)=='NKS')
 assert 'itertools.product(NKS, range(512, 8192, 64))' in source
 assert ('itertools.product('+', '.join(['range(1024, 8192+1, 1024)']*3)+')') in source
 assert 'MultipleBatchBenchHelper(MNKS[:]' in source
 return nks
pairs=workload_spec('fig9')
assert len(set(pairs))==len(pairs)==15 and pairs==workload_spec('table3')
helper=z.read('hytis_artifacts/adasche/bench_helper.py').decode('utf8').split('class MultipleBatchBenchHelper(')[1]
assert 'for trans_b in [True, False]:' in helper and 'trans_b=trans_b' in helper
common=list(range(512,8192,64))
grid=list(range(1024,8193,1024))
t2=dict(pairs=pairs,common=common,grid=grid)
inputs=[('common',m,n,k) for n,k in pairs for m in common]
inputs.extend(('grid',m,n,k) for m in grid for n in grid for k in grid)
workloads=[]
first_seen={}
for layout in ('NT','NN'):
 for kind,m,n,k in inputs:
  case_id=len(workloads)+1
  shape=(layout,m,n,k)
  b_shape=(n,k) if layout=='NT' else (k,n)
  workloads.append([case_id,kind,*shape,*b_shape,first_seen.get(shape,'')])
  first_seen.setdefault(shape,case_id)
assert len(workloads)==4624 and len(first_seen)==4498
writecsv('table2-workloads','case_id,series,layout,M,N,K,B_rows,B_columns,duplicate_of',workloads)

# Table 3. Each scalar average is followed by [region average, percent] for
# low, middle, and high. All values and percentages are transcribed, not estimated.
t3={
 'H100':[
 [[1.08,[.95,16],[1,23],[1.15,61]],[2.4,[.69,42],[1,12],[4.43,46]],[.97,[.82,46],[1.01,40],[1.36,14]]],
 [[1.11,[.96,3],[1,20],[1.15,77]],[3.3,[.71,31],[1,10],[5.15,59]],[.97,[.83,46],[1,39],[1.36,15]]],
 [[1.12,[.96,2],[1,17],[1.15,81]],[3.2,[.72,32],[1,10],[5.13,58]],[1.07,[.87,20],[1,52],[1.35,28]]]],
 'A100':[
 [[.96,[.87,51],[1,28],[1.11,21]],[.94,[.58,68],[1,14],[2.31,18]],[.96,[.81,42],[1,39],[1.25,19]]],
 [[1.05,[.93,26],[1,30],[1.16,44]],[1.28,[.66,52],[1,15],[2.54,33]],[.99,[.83,37],[1,41],[1.26,22]]],
 [[1.06,[.93,23],[1,30],[1.17,47]],[1.30,[.67,52],[1,15],[2.57,33]],[1.07,[.82,20],[1,40],[1.27,40]]]]}
writecsv('table3-paper','gpu,method,metric,average,low_avg,low_pct,mid_avg,mid_pct,high_avg,high_pct',
 ([gpu,names[3+i],['Speedup','SM Balance','DRAM Read'][j],a[0],*a[1],*a[2],*a[3]]
 for gpu,methods3 in t3.items() for i,values in enumerate(methods3) for j,a in enumerate(values)))
q10text=[[[1.10,1.19],[1.07,1.15]],[[1.16,1.09],[1.11,1.06]]]
writecsv('fig10-paper','panel,N,K,region,vs_cuBLAS,vs_Inductor_Triton',([part,panel['n'],panel['k'],region,*value]
 for part,panel,text in zip(['a','b'],q10,q10text) for region,value in zip(['prominent','other'],text)))
writecsv('performance-paper','gpu,mean_vs_cuBLAS,mean_vs_Inductor_Triton,mean_vs_SplitK,mean_vs_StreamK,offline_min_per_layout,mean_candidates,max_candidates',
 [['H100',1.12,1.22,1.98,1.73,19,14,66],['A100',1.06,1.21,1.34,1.18,36,16,77]])
js=dict(f1=q1,f5=q5,f9=q9,f10=q10,f10text=q10text,f11=q11,t1=t1,t2=t2,t3=t3)
(root/'src'/'evidence.js').write_bytes(('// Generated by tools/paper_data.py. See data/README.md for provenance.\nconst Evidence = '+json.dumps(js,separators=(',',':'))+';\n').encode('utf8'))
print('points and configurations:',len(q1),len(q5),len(q9['H100']),[len(x['curves']) for x in q10],list(map(len,q11)))
