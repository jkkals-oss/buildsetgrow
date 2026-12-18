// Standalone private copy of the accepted presentation. No runtime scripts or remote assets.
function escape(text){
 return text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
}
export function view(report,pdf){
 let binary=''
 for(let i=0;i<pdf.length;i+=8192) binary+=String.fromCharCode(...pdf.subarray(i,i+8192))
 return new TextEncoder().encode(`<!doctype html>
<html lang="en"><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(report.title)}</title>
<style>
body{margin:auto;max-width:46rem;padding:2rem 6%;background:#101820;color:#faf7f0;font:17px/1.6 system-ui;overflow-wrap:anywhere}
h1,h2{font-family:Georgia,serif;line-height:1.2}h2{color:#ffa47a}section{border-top:1px solid #45505b;margin-top:2rem}
a{display:inline-block;padding:.7rem 1rem;border-radius:2rem;background:#ff9861;color:#101820;font-weight:bold}
</style>
<main><header>BuildSetGrow · ${escape(report.stateLabel)}</header>
<h1>${escape(report.title)}</h1><p>${escape(report.stateNotice)}</p>
<a download="BuildSetGrow-assessment.pdf" href="data:application/pdf;base64,${btoa(binary)}">Download assessment PDF</a>
${report.sections.map(s=>'<section><h2>'+escape(s.heading)+'</h2>'+s.paragraphs.map(p=>'<p>'+escape(p)+'</p>').join('')+'</section>').join('\n')}
</main></html>`)
}
