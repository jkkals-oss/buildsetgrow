import {readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {buildCommercialPlan} from "./build-commercial-plan.mjs";
const [input,output]=process.argv.slice(2);if(!input||!output)throw Error("usage: node prepare.mjs <pinned independent-campaign.json> <new sidecar path>");
const raw=readFileSync(input);const blob=createHash("sha1").update("blob "+raw.length+"\0").update(raw).digest("hex");if(blob!=="faa74db9c30c7fc0bf9a71abc9b518cb1b0b3cd9")throw Error("original campaign identity mismatch");
const mapping=JSON.parse(readFileSync(new URL("./mapping.json",import.meta.url),"utf8"));const sidecar=buildCommercialPlan(JSON.parse(raw),mapping);
writeFileSync(output,JSON.stringify(sidecar,null,2)+"\n",{flag:"wx"});console.log("38 fixtures; 60 planned generations; 40 comparison judgments; zero provider calls");
