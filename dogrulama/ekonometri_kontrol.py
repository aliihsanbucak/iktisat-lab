"""JS sonuçlarını bağımsız NumPy/SciPy hesabıyla kıyaslar. Uygulama Python gerektirmez."""
import json
import subprocess
from pathlib import Path
import numpy as np
from scipy.stats import t

KOK=Path(__file__).resolve().parents[1]
rng=np.random.default_rng(214)
cases=[]
for n in [28,60,120,287,800]:
    for p in [1,2,3]:
        x=rng.normal(size=(p,n))
        y=(1.2+x[0]*2+np.sin(np.arange(n)*.2)*2+rng.normal(size=n)*x[-1]**2)
        cases.append([y.tolist(),x.tolist()])

code="""
import {ekk,adf,kpss} from './src/ekonometri.js';
import {donemEkle} from './src/cekirdek.js';
import fs from 'node:fs';
const q=JSON.parse(fs.readFileSync(0,'utf8')).map(([y,x])=>{
  const s=y.map((deger,i)=>({deger,donem:donemEkle('1950-01',i)}));
  return [['klasik','hc1','hac'].map(yontem=>ekk(y,x,{yontem,gecikme:4})),
    [false,true].flatMap(trend=>[false,true].map(fark=>[adf(s,{trend,fark,gecikme:2}),kpss(s,{trend,fark,gecikme:3})])),
    ['aic','bic'].map(gecikme=>adf(s,{gecikme}))];
});
console.log(JSON.stringify(q));
"""
js=json.loads(subprocess.run(["node","--input-type=module","-e",code],cwd=KOK,input=json.dumps(cases),text=True,stdout=subprocess.PIPE,check=True).stdout)
sapmalar=[]
def kontrol(a,b):
    np.testing.assert_allclose(a,b,rtol=1e-8,atol=1e-10)
    sapmalar.append(float(np.max(np.abs(np.asarray(a)-b))))

def adf_reg(y,p,trend=False,bas=None):
    i=np.arange(bas or p+1,len(y))
    X=np.column_stack([np.ones(len(i)),y[i-1]]+[y[i-j]-y[i-j-1] for j in range(1,p+1)]+([i] if trend else []))
    dy=y[i]-y[i-1]
    beta=np.linalg.lstsq(X,dy,rcond=None)[0]
    resid=dy-X@beta
    n,k=X.shape
    return beta[1]/np.sqrt((resid@resid/(n-k))*np.linalg.inv(X.T@X)[1,1]), (resid@resid),n,k

for (ys,xs),(models,tests,autos) in zip(cases,js):
    y=np.array(ys)
    X=np.column_stack([np.ones(len(y)),*xs])
    n,k=X.shape
    beta=np.linalg.lstsq(X,y,rcond=None)[0]
    u=y-X@beta
    B=np.linalg.inv(X.T@X)
    for j,r in enumerate(models):
        V=B*(u@u)/(n-k)
        if j:
            z=X*u[:,None]
            S=z.T@z
            if j==2:
                for h in range(1,5):
                    g=z[h:].T@z[:-h]
                    S+=(1-h/5)*(g+g.T)
            V=B@S@B*(n/(n-k))
        sh=np.sqrt(np.diag(V))
        ist=beta/sh
        for alan,beklenen in {"deger":beta,"sh":sh,"t":ist,"p":2*t.sf(abs(ist),n-k),
            "alt":beta-t.ppf(.975,n-k)*sh,"ust":beta+t.ppf(.975,n-k)*sh}.items():
            kontrol([z[alan] for z in r["katsayilar"]],beklenen)
        kontrol(r["hata"],u)
        kontrol(r["dw"],np.diff(u)@np.diff(u)/(u@u))
    for j,(a,kp) in enumerate(tests):
        v=np.diff(y) if j%2 else y
        kontrol(a["istatistik"],adf_reg(v,2,j>=2)[0])
        h=np.arange(len(v))
        e=v-v.mean() if j<2 else v-np.polyval(np.polyfit(h,v,1),h)
        omega=np.sum(e**2)+2*sum((1-i/4)*(e[i:]@e[:-i]) for i in range(1,4))
        kontrol(kp["istatistik"],np.sum(e.cumsum()**2)/(len(e)*omega))
    for j,a in enumerate(autos):
        ust=min(12,(n-3)//3,n-21)
        ic=[]
        for p in range(ust+1):
            _,ss,N,K=adf_reg(y,p,bas=ust+1)
            ic.append(N*np.log(ss/N)+(2 if j==0 else np.log(N))*K)
        assert np.argmin(ic)==a['p']
        kontrol(a["istatistik"],adf_reg(y,a['p'])[0])
print(f"{len(cases)*3} EKK, {len(cases)*6} ADF, {len(cases)*4} KPSS. {len(sapmalar)} kontrol. En büyük mutlak fark {max(sapmalar):.3g}.")
