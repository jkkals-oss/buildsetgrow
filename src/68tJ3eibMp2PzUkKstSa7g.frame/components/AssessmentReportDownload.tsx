import React,{useRef,useState} from 'react'
import {downloadAssessmentPdf} from './assessmentPdf.mjs'
// Current results are the review surface. Build projection only on explicit download.
export function AssessmentReportDownload({projection}:{projection:any}){
 const [status,setStatus]=useState(''),[busy,setBusy]=useState(false);const locked=useRef(false)
 const download=()=>{if(locked.current)return;locked.current=true;setBusy(true);setStatus('Preparing your PDF…');try{downloadAssessmentPdf(projection());setStatus('Your PDF download was requested. Check your browser downloads.')}catch{setStatus('The PDF could not be prepared. Please try again. Your assessment results are unchanged.')}finally{locked.current=false;setBusy(false)}}
 return <section className="ba-report-download" aria-labelledby="ba-report-heading"><h3 id="ba-report-heading">Take your assessment with you</h3><p id="ba-report-help">Free PDF. Created on this device. No email, additional AI processing or submission required. Exported findings may contain commercially sensitive information; review your results before saving or sharing.</p><button type="button" className="ba-btn" aria-describedby="ba-report-help" aria-busy={busy} disabled={busy} onClick={download}>Download assessment PDF</button><p role="status" aria-live="polite">{status}</p></section>
}
