const o="data: ";function u(e){if(e.startsWith(o))try{return JSON.parse(e.slice(o.length))}catch{return}}async function f(e,c){const d=e.getReader(),i=new TextDecoder;let t="";const n=a=>{const r=u(a);r!==void 0&&c(r)};for(;;){const{done:a,value:r}=await d.read();if(a)break;t+=i.decode(r,{stream:!0});const s=t.split(`
`);t=s.pop()??"",s.forEach(n)}n(t)}export{o as S,f as r};
