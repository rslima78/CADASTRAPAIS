import json,re,datetime,collections,hashlib
from pathlib import Path
import openpyxl
root=Path(__file__).resolve().parents[2]
w=openpyxl.load_workbook(root/'Estudantes.xlsx',read_only=True,data_only=True)
rows=[]
for n,r in enumerate(list(w.active.values)[1:],2):
 if not r[0]: continue
 cpf=re.sub(r'\D','',str(r[2])).zfill(11)
 birth=datetime.datetime.strptime(str(r[5]).strip(),'%d/%m/%Y').date().isoformat()
 key=str(r[1]).strip()+'|'+str(r[3])+'|'+str(r[4])
 rows.append(dict(id=hashlib.sha256(key.encode()).hexdigest()[:24],nome=str(r[0]).strip(),cpf=cpf,nascimento=birth,turma=f'{r[3]} • {r[4]}',mae=str(r[7] or '').strip(),pai=str(r[8] or '').strip()))
assert len({r['id'] for r in rows})==len(rows),'Matrículas duplicadas'
assert all(len(r['cpf'])==11 for r in rows)
(root/'app/data/estudantes.json').write_text(json.dumps(rows,ensure_ascii=False),encoding='utf-8')
print(f'{len(rows)} estudantes validados; {sum(not r["pai"] for r in rows)} sem nome do pai.')
