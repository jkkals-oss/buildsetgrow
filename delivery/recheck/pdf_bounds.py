"""Poppler text-position check for the synthetic browser captures."""
from pathlib import Path
import subprocess
import sys
import xml.etree.ElementTree as ET
files=sorted(Path(sys.argv[1]).glob("report-*.pdf"))
assert len(files)==16
count=0
for path in files:
    root=ET.fromstring(subprocess.check_output(["pdftotext","-bbox",str(path),"-"]))
    pages=root.findall(".//{*}page")
    assert pages
    for page in pages:
        words=page.findall(".//{*}word")
        assert words
        for w in words:
            assert 0<=float(w.get("xMin"))<=float(w.get("xMax"))<=float(page.get("width")),path
            assert 0<=float(w.get("yMin"))<=float(w.get("yMax"))<=float(page.get("height")),path
        count+=1
print(len(files),"PDFs,",count,"pages, extracted word boxes within page bounds")
