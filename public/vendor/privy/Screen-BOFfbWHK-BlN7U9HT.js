import{d6 as r,d7 as t,ee as o,ef as y}from"./login-lqS3uW46.js";import{p as w,h as j}from"./ModalHeader-DKqCtraU-DIk4kkB_.js";import{n as k}from"./index-CWARkn2w-DrIm_foC.js";const E=t.div`
  /* spacing tokens */
  --screen-space: 16px; /* base 1x = 16 */
  --screen-space-lg: calc(var(--screen-space) * 1.5); /* 24px */

  position: relative;
  overflow: hidden;
  margin: 0 calc(-1 * var(--screen-space)); /* extends over modal padding */
  height: 100%;
  border-radius: var(--privy-border-radius-lg);
`,S=t.div`
  display: flex;
  flex-direction: column;
  gap: calc(var(--screen-space) * 1.5);
  width: 100%;
  background: var(--privy-color-background);
  padding: 0 var(--screen-space-lg) var(--screen-space);
  height: 100%;
  border-radius: var(--privy-border-radius-lg);
`,z=t.div`
  position: relative;
  display: flex;
  flex-direction: column;
`,$=t(w)`
  margin: 0 -8px;
`,V=t.div`
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;

  /* Enable scrolling */
  overflow-y: auto;

  /* Hide scrollbar but keep functionality when scrollable */
  /* Add padding for focus outline space, offset with negative margin */
  padding: 3px;
  margin: -3px;

  &::-webkit-scrollbar {
    display: none;
  }
  scrollbar-gutter: stable both-edges;
  scrollbar-width: none;
  -ms-overflow-style: none;

  /* Gradient effect for scroll indication */
  ${({$colorScheme:e})=>e==="light"?"background: linear-gradient(var(--privy-color-background), var(--privy-color-background) 70%) bottom, linear-gradient(rgba(0, 0, 0, 0) 20%, rgba(0, 0, 0, 0.06)) bottom;":e==="dark"?"background: linear-gradient(var(--privy-color-background), var(--privy-color-background) 70%) bottom, linear-gradient(rgba(255, 255, 255, 0) 20%, rgba(255, 255, 255, 0.06)) bottom;":void 0}

  background-repeat: no-repeat;
  background-size:
    100% 32px,
    100% 16px;
  background-attachment: local, scroll;
`,C=t.div`
  display: flex;
  flex-direction: column;
  gap: var(--screen-space-lg);
  margin-top: 1.5rem;
`,I=t.div`
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--screen-space);
`;let T=t.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
`,B=t.h3`
  && {
    font-size: 20px;
    line-height: 32px;
    font-weight: 500;
    color: var(--privy-color-foreground);
    margin: 0;
  }
`,F=t.p`
  && {
    margin: 0;
    font-size: 16px;
    font-weight: 300;
    line-height: 24px;
    color: var(--privy-color-foreground);
  }
`,d=t.div`
  background: ${({$variant:e})=>{switch(e){case"success":return"var(--privy-color-success-bg)";case"warning":return"var(--privy-color-warn)";case"error":return"var(--privy-color-error-bg)";case"loading":case"logo":return"transparent";default:return"var(--privy-color-background-2)"}}};

  border-radius: 50%;
  width: 64px;
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: center;
`,R=t.div`
  display: flex;
  align-items: center;
  justify-content: center;

  img,
  svg {
    max-height: 90px;
    max-width: 180px;
  }
`,H=t.div`
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 82px;

  > div {
    position: relative;
  }

  > div > :first-child {
    position: relative;
  }

  > div > :last-child {
    position: absolute;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
  }
`;const n=({children:e,...i})=>r.jsx(E,{children:r.jsx(S,{...i,children:e})});let L=t.div`
  position: absolute;
  top: 0;
  left: calc(-1 * var(--screen-space-lg));
  width: calc(100% + calc(var(--screen-space-lg) * 2));
  height: 4px;
  background: var(--privy-color-background-2);
  border-top-left-radius: inherit;
  border-top-right-radius: inherit;
  overflow: hidden;
`,A=t(j)`
  padding: 0;
  && a {
    padding: 0;
    color: var(--privy-color-foreground-3);
  }
`,W=t.div`
  height: 100%;
  width: ${({pct:e})=>e}%;
  background: var(--privy-color-foreground-3);
  border-radius: 2px;
  transition: width 300ms ease-in-out;
`,G=({step:e})=>e?r.jsx(L,{children:r.jsx(W,{pct:Math.min(100,e.current/e.total*100)})}):null;n.Header=({title:e,subtitle:i,icon:a,iconVariant:l,iconLoadingStatus:c,showBack:p,onBack:g,showInfo:h,onInfo:x,showClose:v,onClose:u,step:s,headerTitle:f,eyebrow:b,...m})=>r.jsxs(z,{...m,children:[r.jsx($,{backFn:p?g:void 0,infoFn:h?x:void 0,onClose:u,title:f,eyebrow:b,closeable:v}),r.jsx(n.Title,{title:e,subtitle:i,icon:a,iconVariant:l,iconLoadingStatus:c}),s&&r.jsx(G,{step:s})]}),n.Title=({title:e,subtitle:i,icon:a,iconVariant:l,iconLoadingStatus:c})=>a||l||e||i?r.jsxs(I,{children:[a||l?r.jsx(n.Icon,{icon:a,variant:l,loadingStatus:c}):null,!(!e&&!i)&&r.jsxs(T,{children:[e&&r.jsx(B,{children:e}),i&&r.jsx(F,{children:i})]})]}):null,(n.Body=o.forwardRef(({children:e,...i},a)=>r.jsx(V,{ref:a,...i,children:e}))).displayName="Screen.Body",n.Footer=({children:e,...i})=>r.jsx(C,{id:"privy-content-footer-container",...i,children:e}),n.Actions=({children:e,...i})=>r.jsx(M,{...i,children:e}),n.HelpText=({children:e,...i})=>r.jsx(N,{...i,children:e}),n.FooterText=({children:e,...i})=>r.jsx(q,{...i,children:e}),n.Watermark=()=>r.jsx(A,{}),n.Icon=({icon:e,variant:i="subtle",loadingStatus:a})=>i==="logo"&&e?r.jsx(R,typeof e=="string"?{children:r.jsx("img",{src:e,alt:""})}:o.isValidElement(e)?{children:e}:{children:o.createElement(e)}):i==="loading"?e?r.jsx(H,{children:r.jsxs("div",{style:{display:"flex",alignItems:"center",justifyContent:"center"},children:[r.jsx(y,{success:a?.success,fail:a?.fail}),typeof e=="string"?r.jsx("span",{style:{background:`url('${e}') 0 0 / contain`,height:"38px",width:"38px",borderRadius:"6px",margin:"auto",backgroundSize:"contain"}}):o.isValidElement(e)?o.cloneElement(e,{style:{width:"38px",height:"38px"}}):o.createElement(e,{style:{width:"38px",height:"38px"}})]})}):r.jsx(d,{$variant:i,children:r.jsx(k,{size:"64px"})}):r.jsx(d,{$variant:i,children:e&&(typeof e=="string"?r.jsx("img",{src:e,alt:"",style:{width:"32px",height:"32px",borderRadius:"6px"}}):o.isValidElement(e)?e:o.createElement(e,{width:32,height:32,stroke:(()=>{switch(i){case"success":return"var(--privy-color-icon-success)";case"warning":return"var(--privy-color-icon-warning)";case"error":return"var(--privy-color-icon-error)";default:return"var(--privy-color-icon-muted)"}})(),strokeWidth:2}))});let M=t.div`
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: calc(var(--screen-space) / 2);
`,N=t.div`
  && {
    margin: 0;
    width: 100%;
    text-align: center;
    color: var(--privy-color-foreground-2);
    font-size: 13px;
    line-height: 20px;

    & a {
      text-decoration: underline;
    }
  }
`,q=t.div`
  && {
    margin-top: -1rem;
    width: 100%;
    text-align: center;
    color: var(--privy-color-foreground-2);
    font-size: 0.6875rem; /* 11px */
    line-height: 1rem; /* 16px */
  }
`;export{E as c,S as d,I as v,n as w};
