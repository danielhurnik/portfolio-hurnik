const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./StatsClient-DM9uECh3.js","./next-cache-Q7mn5GSq.js","./next-link-CTpXaAli.js","./EmptyState-dYayjY8q.js","./createSvgIcon-ByABd5zX.js","./StatusChip-Bk6GTocb.js","./Chip-D2cHRbKS.js"])))=>i.map(i=>d[i]);
import{O as m,a as c,j as n,F as d,W as f}from"./next-cache-Q7mn5GSq.js";import{p as r}from"./prisma-CjHwfeQ0.js";import{_ as R}from"./preload-helper-D8_b-Rn0.js";import{S as E}from"./loading-2-zljSK_.js";import"./Skeleton-CGf3VEdE.js";function w(t){return r.application.groupBy({by:["status"],where:{userId:t},_count:{_all:!0}})}function y(t){return r.$queryRaw`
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
  `}function _(t,a){return a>0?Math.round(t/a*100):0}async function O(t){const[a,u,s]=await Promise.all([w(t),y(t),S(t)]),o=a.map(e=>({status:e.status,count:e._count._all})),i=o.reduce((e,{count:l})=>e+l,0),p=o.find(({status:e})=>e==="INTERVIEW")?.count??0;return{byStatus:o,bySource:s.map(e=>({source:e.source,count:Number(e.count)})),weekly:u.map(e=>({week:e.week,count:Number(e.count)})),totalApplications:i,interviewRate:_(p,i)}}function A(t){return m(()=>O(t))()}function j(t){const a=c.lazy(async()=>({default:await t()}));return function(s){return n.jsx(c.Suspense,{fallback:n.jsx(E,{}),children:n.jsx(a,{...s})})}}const k=j(()=>R(()=>import("./StatsClient-DM9uECh3.js"),__vite__mapDeps([0,1,2,3,4,5,6]),import.meta.url).then(t=>t.StatsClient));function N(t){return n.jsx(k,{...t})}const P=60;async function W(){const t=await d();t?.user?.id||f("/login");const a=await A(t.user.id);return n.jsx(N,{...a})}export{W as default,P as revalidate};
