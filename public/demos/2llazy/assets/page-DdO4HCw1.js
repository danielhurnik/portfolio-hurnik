const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./StatsClient-DcSEPBQS.js","./next-cache-DUXPHYmg.js","./next-link-BUm7SdEI.js","./PageHeader-EIqg4mAf.js","./createSvgIcon-lpHX9wq3.js","./EmptyState-CRD9H9EB.js","./StatusChip-CmPT4MUq.js","./index-CV7hd-lO.js","./Chip-DDIGGMYs.js","./CardContent-SnaVDboh.js"])))=>i.map(i=>d[i]);
import{K as m,a as c,j as n,A as d,O as f}from"./next-cache-DUXPHYmg.js";import{p as r}from"./prisma-CjHwfeQ0.js";import"./applications-DjdV2k_7.js";import{_ as R}from"./preload-helper-D8_b-Rn0.js";import{S as E}from"./loading-Bw2u6x05.js";import"./index-CV7hd-lO.js";import"./Skeleton-DF_Rk7cC.js";function w(t){return r.application.groupBy({by:["status"],where:{userId:t},_count:{_all:!0}})}function y(t){return r.$queryRaw`
    SELECT TO_CHAR(DATE_TRUNC('week', "createdAt"), 'YYYY-MM-DD') as week, COUNT(*) as count
    FROM "Application"
    WHERE "createdAt" > NOW() - INTERVAL '8 weeks'
      AND "userId" = ${t}
    GROUP BY week ORDER BY week
  `}function S(t){return r.$queryRaw`
    SELECT j.source, COUNT(*) as count
    FROM "Application" a
    JOIN "JobPosting" j ON a."jobId" = j.id
    WHERE a."userId" = ${t}
    GROUP BY j.source
  `}function _(t,a){return a>0?Math.round(t/a*100):0}async function A(t){const[a,i,o]=await Promise.all([w(t),y(t),S(t)]),s=a.map(e=>({status:e.status,count:e._count._all})),u=s.reduce((e,{count:l})=>e+l,0),p=s.find(({status:e})=>e==="INTERVIEW")?.count??0;return{byStatus:s,bySource:o.map(e=>({source:e.source,count:Number(e.count)})),weekly:i.map(e=>({week:e.week,count:Number(e.count)})),totalApplications:u,interviewRate:_(p,u)}}function O(t){return m(()=>A(t))()}function j(t){const a=c.lazy(async()=>({default:await t()}));return function(o){return n.jsx(c.Suspense,{fallback:n.jsx(E,{}),children:n.jsx(a,{...o})})}}const k=j(()=>R(()=>import("./StatsClient-DcSEPBQS.js"),__vite__mapDeps([0,1,2,3,4,5,6,7,8,9]),import.meta.url).then(t=>t.StatsClient));function N(t){return n.jsx(k,{...t})}const L=60;async function W(){const t=await d();t?.user?.id||f("/login");const a=await O(t.user.id);return n.jsx(N,{...a})}export{W as default,L as revalidate};
