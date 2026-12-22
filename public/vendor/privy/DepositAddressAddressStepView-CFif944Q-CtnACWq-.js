import{d3 as u,d6 as e,d7 as t,dU as U,dj as C}from"./login-lqS3uW46.js";import{v as N,f as v,u as b,b as j,h as k,a as S,y as g,x as y,w as x,t as D}from"./styles-DNKrjXAK-NVL0pHoz.js";import{a as w}from"./ScreenLayout-KqUZAt8c-VNUh5uE8.js";import{n as I}from"./ModalHeader-DKqCtraU-DIk4kkB_.js";import{$ as O}from"./QrCode-Bs_0oHCg-BZNGJY7y.js";import{u as R,o as F,f as A,s as P,a as z,b as L,c as M,d as $,e as B,g as q,h as W,i as H,F as V,j as Y}from"./floating-ui.react-w3ZwuduB.js";import{p as K}from"./CopyableText-CQapvaMr-D3CaOwrB.js";import{H as Q}from"./hourglass-BMFX3tkA.js";import{C as _}from"./check-D5A0kMv8.js";import{C as X}from"./chevron-up-DPAJiDSa.js";import{C as G}from"./chevron-down-D6gwooTQ.js";import{T as J}from"./triangle-alert-BN7jiJKN.js";import{c as T}from"./createLucideIcon-BqPfpou8.js";const Z=[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"M12 16v-4",key:"1dtifu"}],["path",{d:"M12 8h.01",key:"e9boi3"}]],ee=T("info",Z);const re=[["rect",{width:"5",height:"5",x:"3",y:"3",rx:"1",key:"1tu5fj"}],["rect",{width:"5",height:"5",x:"16",y:"3",rx:"1",key:"1v8r4q"}],["rect",{width:"5",height:"5",x:"3",y:"16",rx:"1",key:"1x03jg"}],["path",{d:"M21 16h-3a2 2 0 0 0-2 2v3",key:"177gqh"}],["path",{d:"M21 21v.01",key:"ents32"}],["path",{d:"M12 7v3a2 2 0 0 1-2 2H7",key:"8crl2c"}],["path",{d:"M3 12h.01",key:"nlz23k"}],["path",{d:"M12 3h.01",key:"n36tog"}],["path",{d:"M12 16v.01",key:"133mhm"}],["path",{d:"M16 12h1",key:"1slzba"}],["path",{d:"M21 12v.01",key:"1lwtk9"}],["path",{d:"M12 21v-1",key:"1880an"}]],oe=T("qr-code",re);class We extends u.Component{static getDerivedStateFromError(){return{hasError:!0}}componentDidCatch(o,n){this.props.onError(o)}componentDidUpdate(o){o.resetKey!==this.props.resetKey&&this.state.hasError&&this.setState({hasError:!1})}render(){return this.state.hasError?null:this.props.children}constructor(...o){super(...o),this.state={hasError:!1}}}function He(r,o){let n=Number(r);if(!Number.isFinite(n)||n===0)return r;let i=o!=null?n/10**o:n;return i>=1e3?new Intl.NumberFormat("en-US",{maximumFractionDigits:2}).format(i):i>=1?new Intl.NumberFormat("en-US",{maximumFractionDigits:4}).format(i):i>=1e-4?new Intl.NumberFormat("en-US",{maximumFractionDigits:6}).format(i):new Intl.NumberFormat("en-US",{maximumSignificantDigits:4}).format(i)}function Ve({address:r,caip2:o,config:n}){for(let i of n.currencies){let a=i.chains.find(s=>s.caip2===o&&s.address.toLowerCase()===r.toLowerCase());if(a)return{symbol:i.symbol.toUpperCase(),decimals:a.decimals}}return{symbol:r,decimals:void 0}}function Ye(r,o){let n=o[r];return n?.displayName??n?.display_name??r}function Ke(r,o){return r.chains.filter(n=>n.can_be_relay_deposit_source===!0).map(n=>{let i=o.chains[n.caip2];return i?{caip2:n.caip2,displayName:i.displayName,iconUrl:i.iconUrl,vmType:i.vmType,currencyAddress:n.address,currencyDecimals:n.decimals}:null}).filter(n=>n!==null)}function Qe(r,o){if(!r.chains[o.destinationChain])return`Unsupported destination chain: "${o.destinationChain}". Check that the chain is in CAIP-2 format (e.g. "eip155:8453") and is supported for deposit addresses.`;let n=o.destinationCurrency.toLowerCase();return r.currencies.some(i=>i.chains.some(a=>a.caip2===o.destinationChain&&a.address.toLowerCase()===n))?null:`Unsupported destination currency "${o.destinationCurrency}" on chain "${o.destinationChain}". Check that this token address is supported on the specified chain.`}let ne=new Set(["ROUTE_UNAVAILABLE","UNEXPECTED_STATE","TIMEOUT_WAITING_FOR_NEXT_ORDER","TIMEOUT_ORDER_COMPLETION","DEPOSIT_FAILED","DEPOSIT_REFUNDED","USER_EXITED","AMOUNT_TOO_LOW","INSUFFICIENT_LIQUIDITY","UNSUPPORTED_CHAIN","UNSUPPORTED_CURRENCY","UNSUPPORTED_ROUTE","NO_SWAP_ROUTES_FOUND","NO_INTERNAL_SWAP_ROUTES_FOUND","NO_QUOTES","SANCTIONED_WALLET_ADDRESS","REFUND_WALLET_CREATION_FAILED","DEPOSIT_ADDRESSES_NOT_ENABLED","NOT_AUTHENTICATED"]);function ie(r){return ne.has(r)}function Xe(r){return ie(r)?r:"UNKNOWN_ERROR"}const Ge=({trackingUrl:r,onViewBlockExplorer:o,onClose:n})=>{let i=r&&o?()=>{o(),window.open(r,"_blank","noopener,noreferrer")}:void 0;return e.jsx(w,{icon:Q,iconVariant:"subtle",title:"Transfer in progress",subtitle:"Your deposit was received and the transfer is now processing.",showClose:!0,onClose:n,secondaryCta:i?{label:"View on block explorer ↗",onClick:i}:void 0,watermark:!1,children:e.jsxs(N,{children:[e.jsxs(v,{children:[e.jsx(b,{$status:"done",children:e.jsx(_,{size:14,color:"var(--privy-color-icon-success)",strokeWidth:2})}),e.jsx(j,{children:"Deposit received"})]}),e.jsx(k,{}),e.jsxs(v,{children:[e.jsx(b,{$status:"active",children:e.jsx(te,{})}),e.jsx(j,{children:"Bridging"})]}),e.jsx(k,{}),e.jsxs(v,{children:[e.jsx(b,{$status:"pending"}),e.jsx(j,{children:"Funds arrived"})]})]})})};let te=t.span`
  width: 0.75rem;
  height: 0.75rem;
  border: 2px solid var(--privy-color-foreground-3);
  border-bottom-color: transparent;
  border-radius: 50%;
  display: inline-block;
  animation: spin 1s linear infinite;

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
`;function se({address:r,onClick:o}){let[n,i]=u.useState(!1);return e.jsx(e.Fragment,{children:n?e.jsx(ae,{onClick:()=>i(!1),style:{marginTop:"1.5rem"},children:e.jsx(O,{url:r,size:312,hideLogo:!0})}):e.jsxs(de,{title:"Click to copy address",onClick:o,style:{marginTop:"1.5rem"},children:[e.jsxs(le,{children:[e.jsx(ce,{children:"Deposit address"}),e.jsx(me,{children:r})]}),e.jsx(ue,{children:e.jsx(pe,{type:"button",onClick:a=>{a.stopPropagation(),i(!0)},children:e.jsx(oe,{size:16,color:"var(--privy-color-icon-muted)"})})})]})})}let ae=t.div`
  display: flex;
  justify-content: center;
  align-items: center;
  cursor: pointer;
  overflow: hidden;
`,de=t.div`
  display: flex;
  border-radius: var(--privy-border-radius-md);
  background: var(--privy-color-background-clicked);
  padding: 1rem;
  cursor: pointer;
  gap: 0.5rem;
`,le=t.div`
  flex: 1;
  min-width: 0;
  text-align: left;
`,ce=t.div`
  font-size: 0.75rem;
  color: var(--privy-color-icon-muted);
  line-height: 1rem;
  margin-bottom: 0.25rem;
`,me=t.div`
  word-break: break-all;
  font-size: 0.875rem;
  font-family: ui-monospace, monospace;
  font-weight: 500;
  line-height: 1.375rem;
  color: var(--privy-color-foreground);
`,ue=t.div`
  width: 1.5rem;
  flex-shrink: 0;
  display: flex;
  justify-content: center;
  padding-top: 0.25rem;
`,pe=t.button`
  && {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 1.5rem;
    height: 1.5rem;
    border: none;
    background: transparent;
    cursor: pointer;
    outline: none;
    box-shadow: none;
    border-radius: var(--privy-border-radius-xs);

    &:hover {
      background: var(--privy-color-background);
    }

    &:focus,
    &:focus-visible {
      outline: none;
      box-shadow: none;
    }
  }
`,E=r=>/^0x/i.test(r)||r.length>16;function he({quote:r,selectedCurrency:o,selectedChain:n,destinationSymbol:i,destinationChainName:a,destinationAsset:s}){let[p,h]=u.useState(!1),d=o.symbol.toUpperCase(),l=n.displayName,c=u.useRef(null);return e.jsxs(fe,{children:[e.jsxs(ge,{onClick:u.useCallback(()=>{let m=document.getElementById("privy-modal-content");m&&(c.current&&clearTimeout(c.current),m.style.transition="none",c.current=setTimeout(()=>{m.style.transition="",c.current=null},160)),h(f=>!f)},[]),children:[e.jsxs(ye,{children:[o.logoURI&&e.jsx(S,{src:o.logoURI,alt:d,style:{width:"2rem",height:"2rem"}}),n.iconUrl&&e.jsx(xe,{src:n.iconUrl,alt:l})]}),e.jsxs(ve,{children:[e.jsx(be,{children:"You send"}),e.jsxs(je,{children:[d," on ",l]})]}),e.jsx(Ce,{children:e.jsx(p?X:G,{size:16})})]}),e.jsx(_e,{$expanded:p,children:e.jsx(Te,{children:e.jsxs(ke,{children:[r.indicative_rate&&e.jsxs(g,{children:[e.jsx(y,{children:"Conversion rate"}),e.jsxs(x,{style:{display:"flex",alignItems:"center",gap:"0.25rem"},children:[U.formatConversionRate({rate:r.indicative_rate,sourceSymbol:d,destinationSymbol:i.toUpperCase()}),e.jsx(Ue,{content:"Estimated rate based on current market conditions. Final execution price may vary depending on transfer size and routing."})]})]}),e.jsxs(g,{children:[e.jsx(y,{children:"Receive"}),e.jsxs(x,{children:[i&&!E(i)?i.toUpperCase():E(s)?C(s):s.toUpperCase(),a?` on ${a}`:""]})]}),r.slippage_bps!=null&&e.jsxs(g,{children:[e.jsx(y,{children:"Max slippage"}),e.jsxs(x,{children:[(r.slippage_bps/100).toFixed(1),"%"]})]}),r.refund_address&&e.jsxs(g,{children:[e.jsx(y,{children:"Refund address"}),e.jsx(x,{children:e.jsx(K,{value:r.refund_address,iconOnly:!0,iconSize:11,children:C(r.refund_address,4,4)})})]})]})})}),e.jsxs(Ee,{children:[e.jsx(J,{size:16,color:"var(--privy-color-icon-muted)",style:{flexShrink:0}}),e.jsxs(we,{children:["Only send ",e.jsx("strong",{children:d})," on ",e.jsx("strong",{children:l}),". Other assets may be lost."]})]})]})}let fe=t.div`
  border-radius: var(--privy-border-radius-md);
  border: 1px solid var(--privy-color-foreground-4);
  overflow: hidden;
`,ge=t.button`
  && {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.75rem 1rem;
    background: transparent;
    border: none;
    cursor: pointer;
    color: var(--privy-color-foreground);
    outline: none;
    box-shadow: none;

    &:focus,
    &:focus-visible {
      outline: none;
      box-shadow: none;
    }
  }
`,ye=t.span`
  position: relative;
  width: 2rem;
  height: 2rem;
  flex-shrink: 0;
`,xe=t(D)`
  && {
    position: absolute;
    top: -0.125rem;
    right: -0.25rem;
    width: 0.75rem;
    height: 0.75rem;
    box-sizing: content-box;
    border: 1.5px solid var(--privy-color-background);
    background-color: var(--privy-color-background);
  }
`,ve=t.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
`,be=t.span`
  font-size: 0.75rem;
  color: var(--privy-color-foreground-3);
  line-height: 1rem;
`,je=t.span`
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.25rem;
`,Ce=t.span`
  margin-left: auto;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: var(--privy-border-radius-full);
  background-color: var(--privy-color-background-clicked);
  color: var(--privy-color-foreground-3);
`,ke=t.div`
  display: flex;
  flex-direction: column;
  padding: 0 1rem 0.75rem;

  & > * {
    padding: 0.5rem 0;
    border-bottom: 1px solid var(--privy-color-foreground-4);
  }

  & > *:last-child {
    border-bottom: none;
  }
`,Ee=t.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0 0.75rem 0.75rem;
  padding: 0.625rem 0.75rem;
  border-radius: var(--privy-border-radius-sm);
  background: var(--privy-color-background-2);
`,we=t.span`
  font-size: 0.8125rem;
  line-height: 1.25rem;
  color: var(--privy-color-icon-muted);
  text-align: left;
`,_e=t.div`
  display: grid;
  grid-template-rows: ${({$expanded:r})=>r?"1fr":"0fr"};
  transition: grid-template-rows 150ms ease-out;
`,Te=t.div`
  overflow: hidden;
`;function Ue({content:r}){let[o,n]=u.useState(!1),{refs:i,floatingStyles:a,context:s}=R({open:o,onOpenChange:n,placement:"top",whileElementsMounted:Y,middleware:[F(6),A(),P({padding:8})]}),p=z(s,{move:!1,handleClose:L()}),h=M(s),{getReferenceProps:d,getFloatingProps:l}=$([p,h,B(s),q(s),W(s,{role:"tooltip"})]),{isMounted:c,styles:m}=H(s,{duration:150});return e.jsxs(e.Fragment,{children:[e.jsx("button",{ref:i.setReference,type:"button","aria-label":"More information about conversion rate",style:{display:"inline-flex",alignItems:"center",justifyContent:"center",padding:0,border:"none",background:"none",color:"var(--privy-color-icon-muted)",cursor:"pointer"},...d(),children:e.jsx(ee,{size:14})}),c&&e.jsx(V,{root:document.getElementById("privy-modal-content")??void 0,children:e.jsx(Ne,{ref:i.setFloating,style:{...a,...m},...l(),children:r})})]})}let Ne=t.div`
  max-width: 13rem;
  padding: 0.5rem 0.625rem;
  border-radius: var(--privy-border-radius-sm, 0.375rem);
  background: var(--privy-color-foreground);
  color: var(--privy-color-background);
  font-size: 0.6875rem;
  line-height: 1rem;
  font-weight: 400;
  text-align: left;
  z-index: 10;
`;const Je=({quote:r,selectedCurrency:o,selectedChain:n,destinationSymbol:i,destinationChainName:a,destinationAsset:s,onBack:p,onClose:h})=>{let[d,l]=u.useState(!1),c=o?.symbol?.toUpperCase()??"funds",m=n?.displayName??"",f=async()=>{d||(await navigator.clipboard.writeText(r.deposit_address),l(!0),setTimeout(()=>l(!1),2e3))};return e.jsxs(w,{title:`Send ${c}${m?` on ${m}`:""}`,subtitle:"Send funds to the address below. Conversion and routing handled by Relay.",showBack:!0,onBack:p,showClose:!0,onClose:h,watermark:!1,children:[e.jsx(he,{quote:r,selectedCurrency:o,selectedChain:n,destinationSymbol:i,destinationChainName:a,destinationAsset:s}),e.jsx(se,{address:r.deposit_address,onClick:f}),e.jsx(I,{style:{marginTop:"1rem",marginBottom:"0.5rem",...d?{backgroundColor:"var(--privy-color-icon-success)",borderColor:"var(--privy-color-icon-success)"}:{}},onClick:f,children:d?e.jsxs(e.Fragment,{children:["Copied ",e.jsx(_,{size:16,style:{marginLeft:"0.25rem"}})]}):"Copy address"}),e.jsx(Se,{children:"Routing and bridging are handled by Relay. Privy does not control execution timing, liquidity, or transaction outcomes."})]})};let Se=t.p`
  && {
    margin: 0.5rem 0 0;
    font-size: 0.6875rem;
    line-height: 1.125rem;
    color: var(--privy-color-icon-muted);
    text-align: center;
  }
`;export{Qe as H,Ye as K,oe as Q,Je as T,He as V,Ke as X,Ve as Y,Xe as Z,Ge as e,We as q};
