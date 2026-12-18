// Presentation-only PDF serializer. Input must be an approved display projection, never raw assessment state.
// Synthetic fixtures are NOT the authoritative report contract. No network or storage operations.
const encoder=new TextEncoder();
const W=612,H=792,M=48,BOTTOM=64;
const palette={ink:'0.063 0.094 0.125',accent:'0.663 0.325 0.196',muted:'0.34 0.34 0.32',rule:'0.84 0.81 0.77'};
const cp1252=new Map([[0x20ac,128],[0x201a,130],[0x0192,131],[0x201e,132],[0x2026,133],[0x2020,134],[0x2021,135],[0x02c6,136],[0x2030,137],[0x0160,138],[0x2039,139],[0x0152,140],[0x017d,142],[0x2018,145],[0x2019,146],[0x201c,147],[0x201d,148],[0x2022,149],[0x2013,150],[0x2014,151],[0x02dc,152],[0x2122,153],[0x0161,154],[0x203a,155],[0x0153,156],[0x017e,158],[0x0178,159]]);
function display(s){if(typeof s!=='string')throw Error('Report text must be a string');if(s.length>24000)throw Error('Report text exceeds presentation limit');return s.normalize('NFC').replace(/\r\n?/g,'\n').replace(/\t/g,' ').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]/g,'').replace(/\u2028|\u2029/g,'\n')}
function glyph(c){const n=c.codePointAt(0);return n>=32&&n<=126||n>=160&&n<=255?n:cp1252.get(n)}
// Unsupported characters are represented explicitly rather than silently dropped.
function printable(s){return Array.from(display(s),c=>c==='\n'||glyph(c)!==undefined?c:'[U+'+c.codePointAt(0).toString(16).toUpperCase()+']').join('')}
function literal(s){return '('+Array.from(s,c=>{const n=glyph(c);if(n===undefined)throw Error('Unexpected glyph');return n===40||n===41||n===92||n>126?'\\'+n.toString(8).padStart(3,'0'):String.fromCharCode(n)}).join('')+')'}
// Conservative width envelope for standard Type 1 fonts, including wide Latin glyphs.
function width(s,size){return Array.from(s,c=>c==='W'||c==='M'||c==='Æ'||c==='Œ'||c==='@'?size: c===' '?size*.32:/[ilI.,:;!|']/u.test(c)?size*.32:/[mw]/.test(c)?size*.9:/[a-z0-9]/.test(c)?size*.62:size*.76).reduce((a,b)=>a+b,0)}
function wrap(s,size,max){const lines=[];for(const paragraph of printable(s).split('\n')){let line='';for(const word of paragraph.split(/ +/)){if(!word)continue;const next=line?line+' '+word:word;if(width(next,size)<=max){line=next;continue}if(line){lines.push(line);line=''}for(const c of word){if(line&&width(line+c,size)>max){lines.push(line);line=''}line+=c}}lines.push(line)}return lines}
function onlyKeys(v,keys){return v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(k=>keys.includes(k))}
export function buildAssessmentPdf(projection){
 if(!onlyKeys(projection,['title','stateLabel','stateNotice','sections'])||typeof projection.title!=='string'||typeof projection.stateLabel!=='string'||typeof projection.stateNotice!=='string'||!Array.isArray(projection.sections)||projection.sections.length>64)throw Error('Invalid presentation input');
 let chars=0;for(const t of [projection.title,projection.stateLabel,projection.stateNotice])chars+=display(t).length;
 for(const section of projection.sections){if(!onlyKeys(section,['heading','paragraphs'])||typeof section.heading!=='string'||!Array.isArray(section.paragraphs)||section.paragraphs.length>128)throw Error('Invalid presentation section');chars+=display(section.heading).length;for(const p of section.paragraphs)chars+=display(p).length}
 if(chars>100000)throw Error('Report exceeds presentation limit');
 const pages=[];let commands=[],y=0;
 const text=(s,x,baseline,size,font,color)=>commands.push('BT /'+font+' '+size+' Tf '+color+' rg 1 0 0 1 '+x+' '+baseline+' Tm '+literal(s)+' Tj ET');
 const rule=(yy)=>commands.push(palette.rule+' RG 0.8 w '+M+' '+yy+' m '+(W-M)+' '+yy+' l S');
 function start(){commands=[];pages.push(commands);commands.push(palette.ink+' rg 0 '+(H-12)+' '+W+' 12 re f');text('BUILDSETGROW',M,H-39,11,'F2',palette.accent);text('BUSINESS GROWTH ASSESSMENT',M,H-55,8,'F1',palette.muted);rule(H-66);y=H-90}
 function room(height){if(y-height<BOTTOM)start()}
 function block(s,size,leading,font,color,after=8){for(const line of wrap(s,size,W-2*M)){room(leading);text(line,M,y,size,font,color);y-=leading}y-=after}
 function heading(s){const lines=wrap(s,15,W-2*M);room(Math.min(lines.length,3)*20+30);block(s,15,20,'F2',palette.ink,5)}
 start();block(projection.title,25,31,'F3',palette.ink,12);block(projection.stateLabel,11,16,'F2',palette.accent,3);block(projection.stateNotice,11,16,'F1',palette.muted,15);
 for(const section of projection.sections){if((section.heading.startsWith('Priority 1 · ')&&y<350))start();heading(section.heading);for(const p of section.paragraphs){
  const overview=projection.title==='Business growth assessment'||projection.title==='Business assessment'&&pages.length===1&&!section.heading.startsWith('Priority ');
  if(/^Financial (findings|opportunity)$/.test(section.heading)&&(/annual repetitive|annual labor-cost|hypothetical 25%|people ×/i.test(p))&&!p.includes('reported revenue')){
   const lines=wrap(p,13,W-2*M);room(lines.length*17+6);block(p,13,17,'F2',palette.accent,6)
  }else if(overview)block(p,10.5,14,'F1',palette.ink,5);
  else block(p,11,16,'F1',palette.ink,7);
 }y-=7}
 const count=pages.length;pages.forEach((p,i)=>{commands=p;rule(46);text('BuildSetGrow  |  Indicative assessment, not a guarantee',M,30,8,'F1',palette.muted);text(String(i+1)+' / '+count,W-M-54,30,8,'F1',palette.muted)});
 const objects=['<< /Type /Catalog /Pages 2 0 R /Lang (en-US) >>','', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>'];
 const kids=[];for(const p of pages){const pageId=objects.length+1,streamId=pageId+1,stream=p.join('\n')+'\n';kids.push(pageId+' 0 R');objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents '+streamId+' 0 R >>','<< /Length '+encoder.encode(stream).length+' >>\nstream\n'+stream+'endstream')}
 objects[1]='<< /Type /Pages /Count '+count+' /Kids ['+kids.join(' ')+'] >>';
 let out='%PDF-1.4\n',offsets=[0];for(let i=0;i<objects.length;i++){offsets.push(encoder.encode(out).length);out+=(i+1)+' 0 obj\n'+objects[i]+'\nendobj\n'}
 const xref=encoder.encode(out).length;out+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
 return encoder.encode(out)
}
export function downloadAssessmentPdf(projection, browser=window){const bytes=buildAssessmentPdf(projection),url=browser.URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));try{const link=browser.document.createElement('a');link.href=url;link.download='BuildSetGrow-assessment.pdf';browser.document.body.append(link);try{link.click()}finally{link.remove()}}finally{browser.setTimeout(()=>browser.URL.revokeObjectURL(url),30000)}}
