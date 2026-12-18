// Independent integer-scaled rational oracle. No production imports.
const gcd=(a,b)=>b===0n?a:gcd(b,a%b);
export function fraction(n,d=1n){if(d<=0n||n<0n)throw Error("invalid fraction");const g=gcd(n,d);return [n/g,d/g]}
export function decimal(s){if(typeof s!=="string"||!/^\d+(?:\.\d+)?$/.test(s))throw Error("invalid decimal");let [a,b=""]=s.split(".");return fraction(BigInt(a+b),10n**BigInt(b.length))}
export function scaled(s,scale,min,max){const [n,d]=decimal(s);const z=n*BigInt(scale);if(z%d||z/d<BigInt(min)*BigInt(scale)||z/d>BigInt(max)*BigInt(scale))throw Error("bounds");return z/d}
export function arithmetic(a){const p=scaled(a.people,1,0,10000),h=scaled(a.hours,2,0,168),w=scaled(a.weeks,1,1,52);if(!["annual","hourly"].includes(a.basis))throw Error("basis");const rate=a.basis==="annual"?fraction(scaled(a.salary,100,0,10000000),208000n):fraction(scaled(a.rate,100,0,1000),100n);const t=fraction(p*h*w,2n);const c=fraction(t[0]*rate[0],t[1]*rate[1]);return {weeklyTeamHours:fraction(p*h,2n),annualHours:t,hourlyRateUsd:rate,annualLaborCostUsd:c,annualHoursAvailable:fraction(t[0],t[1]*4n),annualLaborValueUsd:fraction(c[0],c[1]*4n)}}
export const numberOf=([n,d])=>Number(n)/Number(d);
