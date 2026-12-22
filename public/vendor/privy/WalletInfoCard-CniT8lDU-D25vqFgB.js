import{d3 as d,d6 as e,d7 as r}from"./login-lqS3uW46.js";import{b as p}from"./ModalHeader-DKqCtraU-DIk4kkB_.js";import{e as f}from"./ErrorMessage-D8VaAP5m-D2Or_Hhd.js";import{r as x}from"./LabelXs-oqZNqbm_-BYC0nZ-2.js";import{p as h}from"./Address-TaaqlHC--AuNkCiPg.js";import{d as g}from"./shared-FM0rljBt-DLkoQA2n.js";import{C as j}from"./check-D5A0kMv8.js";import{C as u}from"./copy-ChasfiSY.js";let v=r(g)`
  && {
    padding: 0.75rem;
    height: 56px;
  }
`,y=r.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
`,C=r.div`
  display: flex;
  flex-direction: column;
  gap: 0;
`,b=r.div`
  font-size: 12px;
  line-height: 1rem;
  color: var(--privy-color-foreground-3);
`,w=r(x)`
  text-align: left;
  margin-bottom: 0.5rem;
`,z=r(f)`
  margin-top: 0.25rem;
`,E=r(p)`
  && {
    gap: 0.375rem;
    font-size: 14px;
  }
`;const R=({errMsg:t,balance:s,address:n,className:c,title:a,showCopyButton:m=!1})=>{let[o,l]=d.useState(!1);return d.useEffect(()=>{if(o){let i=setTimeout(()=>l(!1),3e3);return()=>clearTimeout(i)}},[o]),e.jsxs("div",{children:[a&&e.jsx(w,{children:a}),e.jsx(v,{className:c,$state:t?"error":void 0,children:e.jsxs(y,{children:[e.jsxs(C,{children:[e.jsx(h,{address:n,showCopyIcon:!1}),s!==void 0&&e.jsx(b,{children:s})]}),m&&e.jsx(E,{onClick:function(i){i.stopPropagation(),navigator.clipboard.writeText(n).then(()=>l(!0)).catch(console.error)},size:"sm",children:e.jsxs(e.Fragment,o?{children:["Copied",e.jsx(j,{size:14})]}:{children:["Copy",e.jsx(u,{size:14})]})})]})}),t&&e.jsx(z,{children:t})]})};export{R as j};
