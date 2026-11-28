# Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
"""Index public-domain scan OCR by original scan leaf."""
from pathlib import Path
import json,urllib.request,xml.etree.ElementTree as ET
root=Path(__file__).resolve().parents[1]
url='https://archive.org/download/b2488442x/b2488442x_djvu.xml'
data=urllib.request.urlopen(url,timeout=90).read()
pages=[]
for index,page in enumerate(ET.fromstring(data).iter('OBJECT')):
    text='\n'.join(' '.join(w.text or '' for w in line.iter('WORD')) for line in page.iter('LINE'))
    if text.strip():pages.append([f'Brihat Jataka · scan leaf {index+1}',text,f'Varaha Mihira · N. Chidambaram Iyer (1885) · Wellcome Collection · uncorrected OCR · https://archive.org/details/b2488442x/page/n{index}/mode/1up'])
if len(pages)<200:raise SystemExit('Incomplete book scan')
(root/'src-tauri/resources/classical.json').write_text(json.dumps(pages,ensure_ascii=False),encoding='utf8')
print(len(pages),'searchable scan leaves')
