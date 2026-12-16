import React,{useRef,useState} from 'react'
import {downloadAssessmentPdf} from './assessmentPdf.mjs'
// Isolated presentation component; intentionally not mounted on the assessment until the authoritative projection is approved.
export function AssessmentReportDownload({projection}:{projection:any}){
 const [status,setStatus]=useState(''),[busy,setBusy]=useState(false);const locked=useRef(false)
 const download=()=>{if(locked.current)return;locked.current=true;setBusy(true);setStatus('Preparing your PDF…');try{downloadAssessmentPdf(projection);setStatus('Your PDF download was requested. Check your browser downloads.')}catch{setStatus('The PDF could not be prepared. Please try again. Your assessment results are unchanged.')}finally{locked.current=false;setBusy(false)}}
 return <section className="ba-report-download" aria-labelledby="ba-report-heading"><h3 id="ba-report-heading">Take your assessment with you</h3><p id="ba-report-help">Free PDF. Created on this device. No email, additional AI processing or submission required.</p><button type="button" className="ba-btn" aria-describedby="ba-report-help" aria-busy={busy} disabled={busy} onClick={download}>Download assessment PDF</button><p role="status" aria-live="polite">{status}</p></section>
}
