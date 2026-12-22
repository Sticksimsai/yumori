import{d3 as E,gq as os,hD as is,hE as ss,gr as as,gG as ls,gs as Gt,gO as Mn,hF as cs,gv as us,gw as ds,gx as vo,ee as pt,gJ as ps,hG as ms,d6 as i,d7 as h,hH as fs,eo as hs,hI as gs,hJ as g,bZ as Qe,hK as ys,dT as To,hL as bs,cx as vs,hM as Ts,et as xs,es as ws,ep as xo,d1 as _s,d2 as Cs,d9 as As,hN as Ss,ew as ks,er as $s,ei as Pn}from"./login-lqS3uW46.js";import{a as Es}from"./LoadingSkeleton-BMsgO5PV-ChVDi4X0.js";import{Z as Ds,u as js,s as Ns,N as Is,$ as Rs,a as Os,w as Ls,e as Ms,V as Ps}from"./use-resolve-button-type-B_UM50Mc.js";import{l as Us,b as Fs,g as zs,j as Ws,U as Bs}from"./user-DtdDGC1d.js";import{n as wo}from"./index-CWARkn2w-DrIm_foC.js";import{c as Be}from"./createLucideIcon-BqPfpou8.js";import{C as Br}from"./circle-alert-mgavvl7F.js";import{C as Ys}from"./chevron-up-DPAJiDSa.js";import{C as Yr}from"./chevron-down-D6gwooTQ.js";import{c as Hs}from"./ModalHeader-DKqCtraU-DIk4kkB_.js";import{w as St,v as Gs,c as Vs,d as qs}from"./Screen-BOFfbWHK-BlN7U9HT.js";import{r as Xs}from"./PhoneCountryDropdown-ByTf_otu-WyUP_okc.js";import{e as Ks}from"./ErrorMessage-D8VaAP5m-D2Or_Hhd.js";import{e as Zs}from"./sanitize-amount-input-DE8xlD-I-BIlzqZA5.js";import{C as rr}from"./circle-x-CKOLPZfb.js";import{C as _o}from"./check-D5A0kMv8.js";import{F as Js}from"./file-check-D7T1JctP.js";import{W as Qs}from"./wallet-CeVCQOKu.js";import{M as ea}from"./mail-yYBP_JDM.js";let Hr=E.createContext(null);Hr.displayName="GroupContext";let ta=E.Fragment;function ra(e){var t;let[r,o]=E.useState(null),[s,a]=Ps(),[u,c]=ps(),f=E.useMemo(()=>({switch:r,setSwitch:o}),[r,o]),v={},y=e,b=vo();return pt.createElement(c,{name:"Switch.Description",value:u},pt.createElement(a,{name:"Switch.Label",value:s,props:{htmlFor:(t=f.switch)==null?void 0:t.id,onClick(j){r&&(ms(j.currentTarget)&&j.preventDefault(),r.click(),r.focus({preventScroll:!0}))}}},pt.createElement(Hr.Provider,{value:f},b({ourProps:v,theirProps:y,slot:{},defaultTag:ta,name:"Switch.Group"}))))}let na="button";function oa(e,t){var r;let o=E.useId(),s=js(),a=ss(),{id:u=s||`headlessui-switch-${o}`,disabled:c=a||!1,checked:f,defaultChecked:v,onChange:y,name:b,value:j,form:Z,autoFocus:A=!1,...I}=e,O=E.useContext(Hr),[V,de]=E.useState(null),ee=E.useRef(null),te=as(ee,t,O===null?null:O.setSwitch,de),Q=Us(v),[ge,oe]=Fs(f,y,Q??!1),se=ls(),[Ee,ve]=E.useState(!1),Ye=Gt(()=>{ve(!0),oe?.(!ge),se.nextFrame(()=>{ve(!1)})}),Te=Gt(_=>{if(Ns(_.currentTarget))return _.preventDefault();_.preventDefault(),Ye()}),yt=Gt(_=>{_.key===Mn.Space?(_.preventDefault(),Ye()):_.key===Mn.Enter&&zs(_.currentTarget)}),ae=Gt(_=>_.preventDefault()),xe=Is(),Re=cs(),{isFocusVisible:et,focusProps:Oe}=Rs({autoFocus:A}),{isHovered:tt,hoverProps:rt}=Os({isDisabled:c}),{pressed:De,pressProps:bt}=Ls({disabled:c}),Y=us({checked:ge,disabled:c,hover:tt,focus:et,active:De,autofocus:A,changing:Ee}),x=ds({id:u,ref:te,role:"switch",type:Ms(e,V),tabIndex:e.tabIndex===-1?0:(r=e.tabIndex)!=null?r:0,"aria-checked":ge,"aria-labelledby":xe,"aria-describedby":Re,disabled:c||void 0,autoFocus:A,onClick:Te,onKeyUp:yt,onKeyPress:ae},Oe,rt,bt),w=E.useCallback(()=>{if(Q!==void 0)return oe?.(Q)},[oe,Q]),D=vo();return pt.createElement(pt.Fragment,null,b!=null&&pt.createElement(Ws,{disabled:c,data:{[b]:j||"on"},overrides:{type:"checkbox",checked:ge},form:Z,onReset:w}),D({ourProps:x,theirProps:I,slot:Y,defaultTag:na,name:"Switch"}))}let ia=os(oa),sa=ra,aa=Ds,la=is,ca=Object.assign(ia,{Group:sa,Label:aa,Description:la});const ua=[["path",{d:"M12 5v14",key:"s699le"}],["path",{d:"m19 12-7 7-7-7",key:"1idqje"}]],da=Be("arrow-down",ua);const pa=[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"m9 12 2 2 4-4",key:"dzmm74"}]],Co=Be("circle-check",pa);const ma=[["line",{x1:"12",x2:"12",y1:"2",y2:"22",key:"7eqyqh"}],["path",{d:"M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6",key:"1b0p4s"}]],fa=Be("dollar-sign",ma);const ha=[["path",{d:"M15 2h-4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8",key:"14sh0y"}],["path",{d:"M16.706 2.706A2.4 2.4 0 0 0 15 2v5a1 1 0 0 0 1 1h5a2.4 2.4 0 0 0-.706-1.706z",key:"1970lx"}],["path",{d:"M5 7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 1.732-1",key:"l4dndm"}]],ga=Be("files",ha);const ya=[["path",{d:"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8",key:"5wwlr5"}],["path",{d:"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",key:"r6nss1"}]],ba=Be("house",ya);const va=[["path",{d:"M21 12a9 9 0 1 1-6.219-8.56",key:"13zald"}]],Ta=Be("loader-circle",va);const xa=[["line",{x1:"19",x2:"5",y1:"5",y2:"19",key:"1x9vlm"}],["circle",{cx:"6.5",cy:"6.5",r:"2.5",key:"4mh3h7"}],["circle",{cx:"17.5",cy:"17.5",r:"2.5",key:"1mdrzq"}]],wa=Be("percent",xa);const _a=[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",key:"afitv7"}],["circle",{cx:"12",cy:"10",r:"3",key:"ilqhr7"}],["path",{d:"M7 21v-2a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2",key:"1m6ac2"}]],Ca=Be("square-user",_a),Aa=h.div`
  animation: ${Es} 2s linear infinite;
  border-radius: var(--privy-border-radius-sm);
  color: transparent;
`,Sa=({checked:e,...t})=>i.jsx($a,{checked:e,$checked:e,...t,children:i.jsx(Ea,{$checked:e})});let Ao="2.75rem",Rr="1.125rem",Or="0.1875rem",ka=`calc(${Ao} - ${Rr} - (2 * ${Or}))`,$a=h(ca)`
  appearance: none;
  flex-shrink: 0;
  box-sizing: border-box;
  position: relative;
  width: ${Ao};
  height: ${"1.5rem"};
  padding: 0;
  border: none;
  border-radius: var(--privy-border-radius-full);
  cursor: pointer;

  /* Doubled specificity to outrank cssNormalize's scoped button reset */
  && {
    background: ${({$checked:e})=>e?"var(--privy-color-accent)":"var(--privy-color-icon-default-disabled)"};
  }
  transition: background 160ms ease;

  &:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }

  &:focus-visible {
    outline: 0.125rem solid var(--privy-color-accent);
    outline-offset: 0.125rem;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`,Ea=h.span`
  position: absolute;
  top: ${Or};
  left: ${Or};
  width: ${Rr};
  height: ${Rr};
  border-radius: var(--privy-border-radius-full);
  /* stylelint-disable-next-line declaration-property-value-disallowed-list -- the knob is white in
     both color schemes so it reads against the accent track */
  background: #fff;
  transform: ${({$checked:e})=>e?`translateX(${ka})`:"translateX(0)"};
  transition: transform 160ms ease;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;const ke=fs(()=>null),k=(e,t)=>{let r=ke.getState();r===null||r.controller.signal.aborted||t!=null&&r.flowId!==t||ke.setState(e)},M=()=>{let e=ke.getState();if(e===null)throw Error("No tMMF flow is open");return e},R="—";let Da=new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",year:"numeric"});const ja=e=>Da.format(e);let Na=new Intl.NumberFormat("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});const pe=e=>Na.format(Number(e)),ft=e=>{let t=Math.round(100*Number(e));return`${t<0?"-":""}${ys(t)}`},Ia=e=>{let t=/^(.*?)([.,]\d{2}\D*)$/.exec(e);return t?[t[1]??e,t[2]??""]:[e,""]};let Ra=new Intl.DateTimeFormat("en-US",{month:"2-digit",day:"2-digit",year:"numeric",timeZone:"UTC"});const So=e=>{let t=ko(e);return t?Ra.format(t):e};let Oa=new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",timeZone:"UTC"});const Lr=e=>{let t=ko(e);return t?Oa.format(t):e};let ko=e=>{let t=/^(\d{4})-(\d{2})-(\d{2})(T.*)?$/.exec(e);if(!t)return null;let[,r,o,s]=t,a=new Date(Date.UTC(Number(r),Number(o)-1,Number(s)));return a.getUTCDate()===Number(s)&&a.getUTCMonth()===Number(o)-1?a:null},La=new Intl.NumberFormat("en-US",{style:"percent",minimumFractionDigits:2,maximumFractionDigits:2});const Gr=e=>{let t=Number(e);return e.trim()!==""&&Number.isFinite(t)?La.format(t):e},Vr=e=>e?Gr(e.value):null,Ma=6,$o=({side:e,fundDetails:t})=>{if(e==="sell")return null;let r=t?.minimum_order_usd;return r&&Nt.test(r)?r:null},Pa=({amount:e,available:t,asset:r,minimum:o})=>qr(e)?o!==null&&H(e)<H(o)?`The minimum is ${o} ${r}.`:t.status==="ready"&&H(e)>H(t.value)?`You only have ${Eo(t.value)} ${r} available.`:void 0:void 0,Eo=e=>pe(Qe(H(e)/10n**BigInt(16),2)),Do=({amount:e,available:t,minimum:r})=>qr(e)&&(r===null||H(e)>=H(r))&&t.status==="ready"&&H(e)<=H(t.value),jo=({side:e,orderType:t,amount:r,navUsd:o,terms:s})=>{if(!Oo(r))return"0";let a=Io({orderType:t,navUsd:o,terms:s});if(a===null)return null;let u=H(r.replace(/\.$/,"")),c=10n**BigInt(18),f=s&&Nt.test(s.fee_bps)?H(s.fee_bps):0n,v=y=>y-Mr(y,f);return e==="sell"?Qe(v(u*a/c),18):a===0n?null:Qe(v(u)*c/a,18)},No=({side:e,orderType:t,amount:r,navUsd:o,terms:s})=>{if(!Oo(r))return"0";if(!s||!Nt.test(s.fee_bps))return null;let a=H(s.fee_bps),u=H(r.replace(/\.$/,""));if(e==="buy")return Qe(Mr(u,a),18);let c=Io({orderType:t,navUsd:o,terms:s});return c===null?null:Qe(Mr(u*c/10n**BigInt(18),a),18)};let Io=({orderType:e,navUsd:t,terms:r})=>{let o=r?.rate??null,s=e==="secondary"?o??t:t??o;return s!==null&&Nt.test(s)?H(s):null},Mr=(e,t)=>e*t/(Ua*10n**BigInt(18));const Ro=({tradeTerms:e,side:t,orderType:r})=>e?.[r][t==="buy"?"deposit":"withdraw"]??null;let Ua=10000n;const Fa=({type:e,amount:t,navUsd:r,fee:o})=>{if(![t,r,o].every(c=>Nt.test(c)))return null;let s=H(r);if(s===0n)return null;let a=10n**BigInt(18),u=e==="tmmf_deposit"?(H(t)-H(o))*a/s:H(t)*s/a-H(o);return Qe(u>0n?u:0n,18)},Oo=e=>qr(e.replace(/\.$/,"")),za=(e,t)=>{let r=H(e)-H(t);return Qe(r>0n?r:0n,18)};let Nt=/^\d+(\.\d+)?$/,qr=e=>/^\d+(\.\d+)?$/.test(e)&&H(e)>0n,H=e=>vs(e,18);const nr=(e,{navUsd:t=null}={})=>{let r=e.nav_usd??t,o=gs(e);return{sent:e.steps?.find(a=>a.type!=="wisdomtree_settlement")?.status==="confirmed"||o?.status==="pending"||o?.status==="confirmed",settled:o?.status==="confirmed",delivered:e.status==="succeeded",received:e.received?.amount??null,expectedDelivery:r?Fa({type:e.type,amount:e.requested.amount,navUsd:r,fee:e.fee?.amount??"0"}):null}};class Lo extends Error{constructor(t){super("TMMF_ORDER_FAILED"),this.name="TmmfOrderFailedError",this.order=t}}const Wa=e=>({step:"trade-amount",side:e,orderType:"primary",amount:""}),qt=e=>{k({state:Wa(e)}),Xr(e)},Ba=e=>{let{state:t}=M();t.step==="trade-amount"&&k({state:{...t,orderType:e}})},Xr=async e=>{let{api:t,controller:r,flowId:o}=M();k({trade:{available:{status:"loading"}}},o);let s=()=>{let a=ke.getState();return a?.flowId===o&&Kr(a.state)&&a.state.side===e};try{let a=await t.getAvailable(e,r.signal);s()&&k({trade:{available:{status:"ready",value:a}}},o)}catch(a){s()&&k({trade:{available:{status:"error",error:ht(a)}}},o)}},Ya=()=>{let{state:e}=M();e.step==="trade-amount"&&Xr(e.side)},Ha=e=>{let{state:t}=M();t.step==="trade-amount"&&k({state:{...t,amount:e}})},Ga=()=>{let{state:e,trade:t,fundDetails:r}=M();if(e.step!=="trade-amount")return;let o=$o({side:e.side,fundDetails:r});Do({amount:e.amount,available:t.available,minimum:o})&&k({state:{...e,step:"trade-confirm"}})},Va=async()=>{let e,{state:t,api:r,flowId:o}=M();if(t.step!=="trade-confirm")return;let s={side:t.side,orderType:t.orderType,amount:t.amount};k({state:{...s,step:"trade-submitting"}},o);try{e=await r.placeOrder(s)}catch(a){return void(Un(o)&&k({state:{...s,step:"trade-error",error:ht(a)}},o))}Un(o)&&(k({placedOrders:{...M().placedOrders,[s.side]:e},state:{...s,step:"trade-pending",order:e}},o),await qa(e,s.orderType))},qa=async(e,t)=>{let{api:r,controller:o,flowId:s}=M();await To({operation:()=>r.getOrder(e.id,o.signal),until:a=>(Ja(a,s),a.status!=="pending"||t==="primary"&&nr(a).sent),interval:5e3,attempts:720,signal:o.signal})},Xa=()=>{let{state:e}=M();e.step==="trade-error"&&(k({state:{step:"trade-amount",side:e.side,orderType:e.orderType,amount:e.amount}}),Xr(e.side))},Ka=()=>{let{state:e}=M();if(!Kr(e))return;let t=Za(e);t&&k({state:t})},Za=e=>e.step==="trade-confirm"?{...e,step:"trade-amount"}:null,Kr=e=>e.step.startsWith("trade-");let Ja=(e,t)=>{let r=ke.getState();if(!r||r.flowId!==t)return;let o=Qa(e);r.placedOrders[o]?.id===e.id&&k({placedOrders:{...r.placedOrders,[o]:e}},t);let{state:s}=r;if(s.step!=="trade-pending"||s.order.id!==e.id)return;let a={side:s.side,orderType:s.orderType,amount:s.amount};switch(e.status){case"pending":return void k({state:{...a,step:"trade-pending",order:e}},t);case"succeeded":return void k({state:{...a,step:"trade-success",order:e}},t);case"rejected":case"failed":return void k({state:{...a,step:"trade-error",error:new Lo(e)}},t);default:return void e.status}},Un=e=>{let t=ke.getState();return t?.flowId===e&&!t.controller.signal.aborted&&t.state.step==="trade-submitting"};const Qa=e=>e.type==="tmmf_deposit"?"buy":"sell",ht=e=>e instanceof Error?e:Error("tMMF request failed"),el=()=>{k({state:{step:"balance"}}),Mo()},Mo=async()=>{let{api:e,controller:t,flowId:r}=M();k({balance:{status:"loading"}},r);try{let o=await e.getPosition(t.signal);k({balance:{status:"ready",value:o}},r)}catch(o){k({balance:{status:"error",error:ht(o)}},r)}},tl=()=>{k({state:{step:"balance-dividends"}})},Zt=()=>{k({state:{step:"balance"}})},rl=async e=>{k({state:{step:"order-status",order:e}},M().flowId),await nl(e)},nl=async(e,{fresh:t=!1}={})=>{let{api:r,controller:o,flowId:s}=M();await To({operation:()=>r.getOrder(e.id,o.signal),until:a=>{let u=ke.getState();return u?.flowId!==s||u.state.step!=="order-status"||u.state.order.id!==e.id||(k({state:{step:"order-status",order:a}},s),a.status!=="pending")},delay:t?5e3:void 0,interval:5e3,attempts:720,signal:o.signal})};let ol={"data.first_name":{label:"first name",field:"firstName"},"data.last_name":{label:"last name",field:"lastName"},"data.email":{label:"email",field:"email"},"data.phone":{label:"phone number",field:"phoneNumber"},"data.date_of_birth":{label:"date of birth",field:"dateOfBirth"},"data.identifying_information":{label:"SSN",field:"idNumber"},"data.residential_address.street_line_1":{label:"street address",field:"streetLine1"},"data.residential_address.street_line_2":{label:"street address line 2",field:"streetLine2"},"data.residential_address.city":{label:"city",field:"city"},"data.residential_address.subdivision":{label:"state",field:"subdivision"},"data.residential_address.postal_code":{label:"postal code",field:"postalCode"},"data.residential_address.country":{label:"country",field:null},"data.source_of_funds":{label:"source of funds",field:"sourceOfFunds"}};const Po=e=>{let t=ll(e);if(!t)return null;let r=t.map(o=>ol[o]);return r.every(o=>o!==void 0)?r:null},il=e=>Po(e)?.map(({label:t})=>t)??null,sl=e=>{let t=e.length===1?"it":"them";return`WisdomTree could not verify your ${cl(e)}. Check ${t} and try again.`},al=({label:e})=>`WisdomTree could not verify your ${e}.`;let ll=e=>{let t=e.data,r=typeof t=="object"&&t!==null?t.rejected_fields:void 0;return Array.isArray(r)&&r.length>0&&r.every(o=>typeof o=="string")?r:null},cl=e=>e.length<=2?e.join(" and "):`${e.slice(0,-1).join(", ")}, and ${e.at(-1)}`;const ul=[{value:"Savings",label:"Savings"},{value:"Employment or business income",label:"Employment or business income"},{value:"Inheritance",label:"Inheritance"},{value:"Investment",label:"Investment"}],dl=({email:e,phone:t}={})=>({firstName:"",lastName:"",dateOfBirth:"",email:e??"",...t?ml(t):{phoneCountry:"US",phoneNumber:""},streetLine1:"",streetLine2:"",city:"",subdivision:"",postalCode:"",idNumber:"",sourceOfFunds:null}),Jt=e=>{switch(e){case"about-you":return["firstName","lastName","dateOfBirth"];case"contact":return["email","phoneNumber"];case"address":return["streetLine1","streetLine2","city","subdivision","postalCode"];case"identification":return["idNumber"];default:return[]}};let pl=/^(?!\.)(?!.*\.\.)([A-Z0-9_'+\-.]*)[A-Z0-9_+-]@([A-Z0-9][A-Z0-9-]*\.)+[A-Z]{2,}$/i,ml=e=>{let{countryCode:t,phone:r}=ws(e);return{phoneCountry:t,phoneNumber:xo(t).input(r.replace(/\D/g,""))}},fl=(e,t)=>{let r=e.trim();return Ts(r.startsWith("+")?r:xs(r,t))};const Uo=e=>{let t=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(e);if(!t)return null;let[r,o,s]=[Number(t[1]),Number(t[2]),Number(t[3])],a=new Date(s,r-1,o);return a.getFullYear()===s&&a.getMonth()===r-1&&a.getDate()===o&&s>=1900?a:null},hl=e=>{let t=e.replace(/\D/g,"").slice(0,8);return[t.slice(0,2),t.slice(2,4),t.slice(4,8)].filter(Boolean).join("/")};let gl=(e,t,r)=>new Date(e.getFullYear()+t,e.getMonth(),e.getDate())<=r,yl=e=>[String(e.getFullYear()),String(e.getMonth()+1).padStart(2,"0"),String(e.getDate()).padStart(2,"0")].join("-");const ze=["about-you","contact","address","identification"],bl=()=>{let{state:e}=M();e.step==="sign-up-intro"&&Fo({step:"sign-up-requirements"})},Tr=()=>{let{state:e,kycDraft:t}=M();if(!Jr(e))return;let r=vl(Zr(e,t));r&&Fo(r)},Zr=(e,t)=>e.step!=="sign-up-form"||t?e:{step:"sign-up-requirements"},vl=e=>{switch(e.step){case"sign-up-requirements":return{step:"sign-up-intro"};case"sign-up-form":{let t=ze[ze.indexOf(e.page)-1];return t?{...e,page:t,errors:{}}:{step:"sign-up-requirements"}}case"sign-up-source-of-funds":return{step:"sign-up-form",page:ze[ze.length-1],errors:{}};default:return null}},Jr=e=>e.step.startsWith("sign-up-");let Fo=e=>k({state:e});const Tl=(e={})=>{let{state:t,kycDraft:r}=M();Jr(t)&&Zr(t,r).step==="sign-up-requirements"&&k({kycDraft:r??dl(e),state:{step:"sign-up-form",page:"about-you",errors:{}}})},zo=e=>{let{state:t,kycDraft:r}=M();if(!r)return;let o=t.step==="sign-up-form"?Object.fromEntries(Object.entries(t.errors).filter(([s])=>!(s in e))):null;k({kycDraft:{...r,...e},...t.step==="sign-up-form"&&o?{state:{...t,errors:o}}:{}})},xl=(e=new Date)=>{let{state:t,kycDraft:r}=M();if(t.step!=="sign-up-form"||!r)return;let o=(({page:a,draft:u,now:c})=>{let f={},v=(y,b)=>{String(u[y]).trim()===""&&(f[y]=b)};for(let y of Jt(a))switch(y){case"firstName":v(y,"Enter your first name.");break;case"lastName":v(y,"Enter your last name.");break;case"dateOfBirth":{let b=Uo(u.dateOfBirth);b?gl(b,18,c)||(f[y]="You must be 18 or older."):f[y]="Enter your date of birth as MM/DD/YYYY.";break}case"email":pl.test(u.email.trim())||(f[y]="Enter a valid email address.");break;case"phoneNumber":hs(u.phoneNumber,u.phoneCountry)||(f[y]="Enter a valid phone number.");break;case"streetLine1":u.streetLine1.trim().length<4&&(f[y]="Enter your street address.");break;case"city":v(y,"Enter your city.");break;case"subdivision":v(y,"Choose your state or territory.");break;case"postalCode":v(y,"Enter your postal code.");break;case"idNumber":u.idNumber.length!==9&&(f[y]="Enter all 9 digits.")}return f})({page:t.page,draft:r,now:e});if(Object.keys(o).length>0)return void k({state:{...t,errors:o}});let s=ze[ze.indexOf(t.page)+1];k({state:s?{...t,page:s,errors:{}}:{step:"sign-up-source-of-funds",error:null}})},wl=e=>{let{state:t}=M();t.step==="sign-up-source-of-funds"&&(zo({sourceOfFunds:e}),k({state:{...t,error:null}}))},_l=()=>{let{state:e,kycDraft:t}=M();return e.step==="sign-up-source-of-funds"&&t?t.sourceOfFunds?(r=>{let o=Uo(r.dateOfBirth);if(!o||!r.sourceOfFunds)throw Error("The KYC draft is incomplete");let s=r.streetLine2.trim();return{first_name:r.firstName.trim(),last_name:r.lastName.trim(),email:r.email.trim(),phone:fl(r.phoneNumber,r.phoneCountry),date_of_birth:yl(o),residential_address:{street_line_1:r.streetLine1.trim(),...s?{street_line_2:s}:{},city:r.city.trim(),subdivision:r.subdivision,postal_code:r.postalCode.trim(),country:"USA"},identifying_information:[{type:"ssn",issuing_country:"USA",number:r.idNumber}],source_of_funds:r.sourceOfFunds}})(t):(k({state:{...e,error:"Choose where your money comes from."}}),null):null},Cl=async()=>{let e,{kyc:t,flowId:r,target:o}=M();k({state:{step:"sign-up-loading"}},r);try{e=Qr(await t.getStatus({environment:o.environment}))}catch(a){return void Bo(r,"sign-up-loading",Qt(a))}if(!Dt(r,"sign-up-loading"))return;let s=en(e);k(s?{state:s,signUpStatus:tn(e)}:{state:Qt(Error(`Unknown KYC status: ${String(e.status)}`))},r)},Al=(e=new Date)=>{let t=_l();t&&Wo(t,e)},Sl=()=>{let{state:e}=M();e.step==="sign-up-error"&&e.retry==="submit"&&k({state:kl(e.error)})};let kl=e=>{let t=new Map;for(let s of Po(e)??[])s.field&&t.set(s.field,al(s));let r=ze.find(s=>Jt(s).some(a=>t.has(a)));if(r){let s=Jt(r);return{step:"sign-up-form",page:r,errors:Object.fromEntries([...t].filter(([a])=>s.includes(a)))}}let o=t.get("sourceOfFunds");return o?{step:"sign-up-source-of-funds",error:o}:{step:"sign-up-form",page:ze[0],errors:{}}};const $l=()=>{let{state:e}=M();if(e.step==="sign-up-error"){if(e.retry==="status")return void Cl();Wo(e.data)}},Wo=async(e,t=new Date)=>{let r,o,{kyc:s,flowId:a,target:u,controller:c}=M();k({state:{step:"sign-up-submitting"}},a);try{r=await bs(s.submit({data:e,environment:u.environment}),9e4,c.signal)}catch(b){return void Bo(a,"sign-up-submitting",{step:"sign-up-error",error:ht(b),retry:"submit",data:e})}if(!Dt(a,"sign-up-submitting"))return;let f={...M().signUpProgress,documentsSubmittedAt:t};try{o=Qr(r)}catch(b){return void k({signUpProgress:f,signUpStatus:"in_review",state:Qt(b)},a)}let v=o.status==="not_started"?{...o,status:"pending"}:o,y=en(v);k({signUpProgress:f,signUpStatus:tn(v)??"in_review",state:y??Qt(Error(`Unknown KYC status: ${String(v.status)}`))},a)},El=async e=>{let{kyc:t,flowId:r,target:o}=M();for(let s=0;s<180;s++){let a;if(await Dl(e),e.aborted||!Dt(r,"sign-up-in-review"))return;try{a=Qr(await t.getStatus({environment:o.environment}))}catch(c){console.error("[tMMF] Unable to read the KYC status",c);continue}if(e.aborted||!Dt(r,"sign-up-in-review"))return;if(a.status==="pending"||a.status==="not_started")continue;let u=en(a);if(u)return void k({state:u,signUpStatus:tn(a)},r)}},Qr=e=>{if("kyc_statuses"in e){let t=e.kyc_statuses.find(r=>r.provider==="wisdomtree");if(!t)throw Error("The KYC status response lists no WisdomTree status");return t}if(e.provider!==void 0&&e.provider!=="wisdomtree")throw Error(`The KYC status is ${e.provider}'s, not WisdomTree's`);return e},en=({status:e,kyc:t})=>{switch(e){case"not_started":return{step:"sign-up-intro"};case"pending":return{step:"sign-up-in-review"};case"action_required":return{step:"sign-up-action-required"};case"approved":return{step:"sign-up-approved"};case"rejected":case"suspended":return{step:"sign-up-not-approved",reasons:t?.rejection_reasons??[]};default:return null}},tn=({status:e})=>{switch(e){case"not_started":default:return null;case"pending":return"in_review";case"action_required":return"action_required";case"approved":return"approved";case"rejected":case"suspended":return"rejected"}};let Qt=e=>({step:"sign-up-error",error:ht(e),retry:"status"}),Dt=(e,t)=>{let r=ke.getState();return r?.flowId===e&&!r.controller.signal.aborted&&r.state.step===t},Bo=(e,t,r)=>{Dt(e,t)&&k({state:r},e)},Dl=e=>new Promise(t=>{if(e.aborted)return t();let r=()=>{clearTimeout(o),t()},o=setTimeout(()=>{e.removeEventListener("abort",r),t()},1e4);e.addEventListener("abort",r,{once:!0})});const Yo="USDC";let $e="3:30 p.m.",Ho=`${$e} ET`,Go=`Orders placed after ${$e} ET fill the next business day.`,Vo=`Waiting for ${$e} ET`;const jl=e=>{if(e?.order_type==="secondary"){if(e.status==="pending")return"in about a minute";let r=Xo(new Date(e.created_at));return r?Lr(r):R}let t=e?.expected_settlement_date??(e?.status==="pending"&&e.order_type==="primary"?qo(new Date(e.created_at)):null);return t?`${Lr(t)} at ${$e} ET`:R},Nl=e=>{if(!e)return null;let t=e.order_type==="secondary"?Xo(new Date(e.created_at)):e.expected_settlement_date??(e.status==="pending"?qo(new Date(e.created_at)):null);return t?Lr(t):null},qo=e=>{let t=Ko(e);if(!t)return null;let r=Date.UTC(Number(t.year),Number(t.month)-1,Number(t.day)),o=()=>[0,6].includes(new Date(r).getUTCDay()),s=60*Number(t.hour)+Number(t.minute);if(o()||s>=Il)do r+=Rl;while(o());return new Date(r).toISOString().slice(0,10)};let Xo=e=>{let t=Ko(e);return t?`${t.year}-${t.month}-${t.day}`:null},Ko=e=>Number.isNaN(e.getTime())?null:Object.fromEntries(Ol.formatToParts(e).map(({type:t,value:r})=>[t,r])),Il=930,Rl=864e5,Ol=new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}),Ll=1e4,Ml=e=>{let t=r=>r?.trim()&&Number.isFinite(Number(r))&&Number(r)>=0?Gr(r):R;return`${t(e?.gross_expense_ratio)} gross / ${t(e?.expense_ratio)} net`},Zo={title:"7-day yield",body:"The current yield reflects the current earnings of the Fund, while the total return reflects a specific past holding period. The 7-Day Yield is the average income return over the previous seven days, assuming the rate stays the same for one year. It is the Fund’s total income net of expenses, divided by the total number of outstanding shares."},Jo=(e,t)=>({title:"NAV per share",body:`${e} seeks to maintain a stable $1.00 net asset value per share, as of ${t?So(t):R}. You could lose money by investing in the fund.`});const Qo=({side:e,orderType:t,fund:r,fundDetails:o=null,order:s=null})=>{let a=(({fundDetails:c,side:f})=>{let v=c?.trade_terms?.secondary[f==="buy"?"deposit":"withdraw"],y=Number(v?.fee_bps);return v?.fee_bps.trim()&&Number.isFinite(y)&&y>=0?{rate:Gr(String(y/Ll)),isFree:y===0}:{rate:`${R}%`,isFree:!1}})({fundDetails:o,side:e}),u={fund:r,isPrimary:t==="primary",fillTime:jl(s),fillDay:Nl(s),expenseRatios:Ml(o),feeRate:a.rate,isInstantFree:a.isFree};switch(e){case"buy":return Pl(u);case"sell":return Hl(u);default:throw Error(`Unknown tMMF trade side: ${String(e)}`)}};let ei=e=>e?` on ${e}`:"",ti=({feeRate:e,isInstantFree:t})=>t?"No fee":`${e} fee`,Pl=e=>({icon:fa,sendAsset:Yo,receiveAsset:e.fund,collapsibleDisclosures:!1,paidTo:{label:"Paid to WisdomTree",info:{title:"Paid to WisdomTree",body:"WisdomTree, the issuer of the fund, receives the payment for your trade."}},fee:null,amount:Ul(e),confirm:Fl(e),submitting:{title:"Submitting your purchase",subtitle:"Approve the transaction in your wallet if asked. Keep this window open."},pending:zl(e),success:Wl(e),error:{notPlaced:{title:"Your purchase did not go through",subtitle:"Your USDC is still in your wallet. Try again, or contact support if this keeps happening."},failed:{title:"Your purchase did not complete",subtitle:"WisdomTree could not complete it after your USDC left your wallet. Check your wallet balance, and contact support if the USDC does not come back."}},info:Bl(e),status:Yl(e)}),Ul=e=>({title:`Buy ${e.fund}`,subtitle:e.isPrimary?`Pay with USDC from your wallet. Orders fill at ${$e} ET each business day.`:"Pay with USDC from your wallet. Instant purchases arrive in about a minute.",cta:"Review purchase",instantLabel:"Buy instantly",instantDescription:`${ti(e)} · Arrives in about a minute`}),Fl=({isPrimary:e,feeRate:t,isInstantFree:r})=>({title:"Confirm your purchase",subtitle:"Check the details before you buy.",sendLabel:"You pay",settles:e?Ho:"In about 1 minute",disclosure:e?Go:r?"Secondary market purchases have no fee.":`Secondary market purchases include a ${t} fee, taken from the amount you pay.`,cta:"Confirm purchase",showPaidTo:!e}),zl=({fund:e,isPrimary:t,fillTime:r})=>({title:t?"Your purchase is scheduled":"Your purchase is in progress",subtitle:t?`${e} arrives ${r}. You can close this window.`:`${e} usually arrives in about a minute. You can close this window.`,sentTitle:"USDC sent",sentDescription:o=>`${o} USDC left your wallet.`,settleTitle:t?Vo:"Trade confirming",settleDescription:t?`WisdomTree fills your order ${r}.`:`Buying ${e} on the secondary market.`,deliveredTitle:`${e} delivered`,deliveredDescription:o=>`${o??R} ${e} to your wallet.`}),Wl=({fund:e,fillDay:t})=>({title:"Purchase complete",subtitle:({received:r})=>`You bought ${r??R} ${e}${ei(t)}. It is now in your wallet.`,sentLabel:"You paid",receivedLabel:"You received",lastRow:"apy"}),Bl=({fund:e,isPrimary:t,expenseRatios:r,feeRate:o,isInstantFree:s})=>({send:a=>({title:"What you pay",body:`You pay ${a} USDC. ${t?"There is no transaction fee.":s?"Instant purchases have no fee.":`Instant purchases include a ${o} fee.`} The expense ratio is ${r} and is charged inside the fund, not at purchase.`}),nav:a=>Jo(e,a),settles:t?{title:"When your order settles",body:`Orders received by WisdomTree Securities, Inc. before ${$e} ET fill and settle the same day. Later orders fill the next business day.`}:{title:"When your trade settles",body:"Instant purchases settle on the secondary market in about a minute."},receive:{title:"Estimated amount",body:t?`This is an estimate. Your ${e} amount is set at ${$e} ET, and delivered to your wallet when the order settles.`:"This is an estimate based on the current secondary market price. The final amount is confirmed when the trade settles, usually in about a minute."},apy:Zo}),Yl=({fund:e,isPrimary:t,fillTime:r})=>({title:t?"Purchase scheduled":"Purchase in progress",subtitle:o=>t?`You placed this order ${o}. ${e} arrives ${r}.`:`You placed this order ${o}. ${e} usually arrives in about a minute.`,banner:o=>t?`${o} ${e} arrives ${r}. Tap to check status.`:`${o} ${e} usually arrives in about a minute. Tap to check status.`}),Hl=e=>({icon:da,sendAsset:e.fund,receiveAsset:Yo,collapsibleDisclosures:!0,paidTo:{label:"Paid by WisdomTree",info:{title:"Paid by WisdomTree",body:"WisdomTree, the issuer of the fund, buys back your shares and pays you for them."}},amount:Gl(e),fee:Vl(e),confirm:ql(e),submitting:{title:"Submitting your sale",subtitle:"Approve the transaction in your wallet if asked. Keep this window open."},pending:Xl(e),success:Kl(e),error:Zl(e),info:Jl(e),status:Ql(e)}),Gl=e=>({title:`Sell ${e.fund}`,subtitle:e.isPrimary?`Get USDC back in your wallet. WisdomTree redeems shares at ${$e} ET each business day.`:"Get USDC back in your wallet. Instant sales arrive in about a minute.",cta:"Review sale",instantLabel:"Sell instantly",instantDescription:`${ti(e)} · Arrives in about a minute`}),Vl=({isPrimary:e,expenseRatios:t,feeRate:r,isInstantFree:o})=>e?{label:"Redemption fee",value:"No fee",positive:!0,info:{title:"Redemption fee",body:`There is no fee to sell. The expense ratio is ${t}.`}}:o?{label:"Sell fee",value:"No fee",positive:!0,info:{title:"Sell fee",body:"Instant sales have no fee."}}:{label:`Sell fee (${r})`,value:null,positive:!1,info:{title:"Sell fee",body:`Instant sales include a ${r} fee.`}},ql=({isPrimary:e,feeRate:t,isInstantFree:r})=>({title:"Confirm your sale",subtitle:"Check the details before you sell.",sendLabel:"You sell",settles:e?Ho:"In about 1 minute",disclosure:e?Go:r?"Secondary market sales have no fee.":`Secondary market sales include a ${t} fee, taken from the USDC you receive.`,cta:"Confirm sale",showPaidTo:!e}),Xl=({fund:e,isPrimary:t,fillTime:r})=>({title:t?"Your sale is scheduled":"Your sale is in progress",subtitle:t?`USDC arrives ${r}. You can close this window.`:"USDC usually arrives in about a minute. You can close this window.",sentTitle:`${e} sent`,sentDescription:o=>`${o} ${e} left your wallet.`,settleTitle:t?Vo:"Trade confirming",settleDescription:t?`WisdomTree redeems your ${e} ${r}.`:`Selling ${e} on the secondary market.`,deliveredTitle:"USDC delivered",deliveredDescription:o=>`${o??R} USDC to your wallet.`}),Kl=({fund:e,fillDay:t})=>({title:"Sale complete",subtitle:({sent:r})=>`You sold ${r} ${e}${ei(t)}. Your USDC is now in your wallet.`,sentLabel:"You sold",receivedLabel:"You received",lastRow:"remaining-balance"}),Zl=({fund:e})=>({notPlaced:{title:"Your sale did not go through",subtitle:`Your ${e} is still in your wallet. Try again, or contact support if this keeps happening.`},failed:{title:"Your sale did not complete",subtitle:`WisdomTree could not complete it after your ${e} left your wallet. Check your wallet balance, and contact support if the ${e} does not come back.`}}),Jl=({fund:e,isPrimary:t})=>({send:null,nav:r=>Jo(e,r),settles:t?{title:"When your sale settles",body:`Sell orders received by WisdomTree Securities, Inc. before ${$e} ET are redeemed and settle the same day. Later orders are redeemed the next business day.`}:{title:"When your trade settles",body:"Instant sales settle on the secondary market in about a minute."},receive:{title:"Estimated amount",body:t?`This is an estimate. You receive USDC at ${$e} ET. ${e} redemptions settle the same day.`:"This is an estimate based on the current secondary market price. Your USDC arrives when the trade settles, usually in about a minute."},apy:Zo}),Ql=({isPrimary:e,fillTime:t})=>({title:e?"Sale scheduled":"Sale in progress",subtitle:r=>e?`You placed this order ${r}. USDC arrives ${t}.`:`You placed this order ${r}. USDC usually arrives in about a minute.`,banner:r=>e?`${r} USDC arrives ${t}. Tap to check status.`:`${r} USDC usually arrives in about a minute. Tap to check status.`}),ri=e=>e?So(e):R;const ni=(e,t)=>`${e?ft(e):R} NAV per share as of ${ri(t)}`,Pr=e=>`${Vr(e)??R} as of ${ri(e?.date??null)}`,Ur=e=>{if(!e)return R;let t=e.replaceAll("_"," ");return t.charAt(0).toUpperCase()+t.slice(1)},oi=(e,t)=>Qo({side:e.type==="tmmf_deposit"?"buy":"sell",orderType:e.order_type,fund:t,order:e}),ec=(e,t,r=null)=>{let o=e.reduce((f,v)=>f&&Date.parse(f.created_at)>=Date.parse(v.created_at)?f:v,null);if(!o)return null;let s=oi(o,t),{received:a,expectedDelivery:u}=nr(o,{navUsd:r}),c=a??u;return{title:s.status.title,description:s.status.banner(c?pe(c):R),order:o}},rn=()=>i.jsx(wo,{size:"9.75rem"}),tc=({title:e,description:t,tone:r="info",onClick:o})=>{let s=i.jsxs(i.Fragment,{children:[i.jsx(nc,{children:e}),i.jsx(oc,{children:t})]});return i.jsx(rc,o?{as:"button",type:"button",$tone:r,onClick:o,children:s}:{$tone:r,children:s})};let xr={info:{background:"--privy-color-info-bg",hover:"--privy-color-info-bg-hover",border:"--privy-color-border-focus"},success:{background:"--privy-color-success-bg",hover:"--privy-color-success-bg",border:"--privy-color-border-success"},warning:{background:"--privy-color-warn-bg",hover:"--privy-color-warn-bg",border:"--privy-color-border-warning"},error:{background:"--privy-color-error-bg",hover:"--privy-color-error-bg-hover",border:"--privy-color-border-error"}},rc=h.div`
  && {
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
    width: 100%;
    margin: 0;
    padding: 1rem;
    border: 1px solid ${({$tone:e})=>g(xr[e].border)};
    border-radius: 0.25rem;
    background: ${({$tone:e})=>g(xr[e].background)};
    color: ${g("--privy-color-foreground")};
    font: inherit;
    text-align: left;
  }

  &&:is(button) {
    cursor: pointer;
  }

  &&:is(button):hover {
    background: ${({$tone:e})=>g(xr[e].hover)};
  }

  &&:is(button):focus-visible {
    box-shadow: ${g("--privy-shadow-focus-ring")};
  }
`,nc=h.span`
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1.375rem;
`,oc=h.span`
  font-size: 0.875rem;
  font-weight: 400;
  line-height: 1.375rem;
`;const gt=h.dl`
  && {
    display: flex;
    flex-direction: column;
    width: 100%;
    margin: 0;
    border: 1px solid ${g("--privy-color-border-default")};
    border-radius: ${g("--privy-border-radius-md")};
    background: ${g("--privy-color-background")};
    overflow: hidden;
  }
`,J=({label:e,value:t,tone:r="default",onInfo:o,infoLabel:s})=>i.jsxs(ic,{children:[i.jsxs(sc,{children:[e,o?i.jsx(lc,{type:"button","aria-label":s??(typeof e=="string"?`About ${e}`:"More information"),onClick:o,children:i.jsx(Br,{size:16,strokeWidth:1.5,absoluteStrokeWidth:!0,"aria-hidden":"true"})}):null]}),i.jsx(ac,{$tone:r,children:t})]});let ic=h.div`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
  min-height: 3.5rem;
  padding: 0 1rem;

  /* The divider is inset by the row padding, so it is drawn instead of using a border. */
  &::after {
    content: '';
    position: absolute;
    right: 1rem;
    bottom: 0;
    left: 1rem;
    border-bottom: 1px solid ${g("--privy-color-border-default")};
  }

  &:last-child::after {
    display: none;
  }
`,sc=h.dt`
  && {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    margin: 0;
    font-size: 0.875rem;
    font-weight: 500;
    line-height: 1.375rem;
    color: ${g("--privy-color-foreground-2")};
    text-align: left;
  }
`,ac=h.dd`
  && {
    margin: 0;
    font-size: 0.875rem;
    font-weight: 600;
    line-height: 1.375rem;
    color: ${({$tone:e})=>g(e==="positive"?"--privy-color-icon-success":"--privy-color-foreground")};
    text-align: right;
  }
`,lc=h.button`
  && {
    display: flex;
    flex-shrink: 0;
    margin: 0;
    padding: 0;
    border: none;
    border-radius: ${g("--privy-border-radius-full")};
    background: none;
    color: ${g("--privy-color-icon-muted")};
    cursor: pointer;
  }

  &&:hover {
    color: ${g("--privy-color-icon-muted-hover")};
  }

  &&:focus-visible {
    box-shadow: ${g("--privy-shadow-focus-ring")};
  }
`,wr="https://www.wisdomtreeconnect.com/digital-funds/money-market/wtgxx",Fn="https://www.wisdomtreeconnect.com/prospectus-regulatory-reports";const $t={prospectus:{label:"Prospectus (WTGXX)",url:Fn},lossNoticeProspectus:{label:"WisdomTree prospectus",url:Fn},fundDetails:{label:"Fund details and performance (WTGXX)",url:wr},definitions:{label:"Definitions",url:wr},riskInformation:{label:"Risk information",url:wr},brokerCheck:{label:"BrokerCheck: WisdomTree Securities, Inc.",url:"https://brokercheck.finra.org/firm/summary/317624"},generalDisclosures:{label:"WisdomTree general disclosures",url:null}};let Fr="Yield, NAV and price information is provided by our integration partners, and may be lower or higher than quoted and may also be out of date.",ii="Performance data shown represents past performance and is no guarantee of future results. Please see the individual performance disclaimers for each product.",si="You could lose money by investing in WTGXX, including possible loss of principal. A money market fund seeks to preserve the value of your investment at $1.00 per share but cannot guarantee it will do so; other funds have a net asset value (NAV) that floats and will rise and fall with market conditions. An investment in a Fund is not a bank account and is not insured or guaranteed by the Federal Deposit Insurance Corporation or any other government agency. A Fund’s adviser is not required to reimburse the Fund for losses, and you should not expect that the adviser will provide financial support to a Fund at any time, including during periods of market stress.",ai="WisdomTree Digital Funds are distributed by WisdomTree Securities, Inc., Member FINRA. WisdomTree is not affiliated with any other named entities.",cc=["fundDetails","definitions","riskInformation","brokerCheck"];const nn=({confirmButtonLabel:e,collapsible:t=!1})=>i.jsxs(uc,{children:[i.jsx(zn,{title:"Important information",collapsible:t,preview:Fr,footer:i.jsx(Et,{link:$t.prospectus,$size:"md"}),children:i.jsxs(fc,{children:[i.jsx(be,{children:Fr}),i.jsx(be,{children:ii}),i.jsx(be,{$weight:600,children:i.jsx(Et,{link:$t.lossNoticeProspectus,$size:"inherit"})}),i.jsx(be,{$weight:700,children:si}),i.jsx(be,{children:ai})]})}),i.jsx(zn,{title:"Additional disclosures",collapsible:t,children:i.jsx(bc,{children:cc.map(r=>i.jsx("li",{children:i.jsx(Et,{link:$t[r],$size:"sm"})},r))})}),i.jsx(be,{$weight:600,$tone:"default",children:"NOT FDIC INSURED | NO BANK GUARANTEE | MAY LOSE VALUE"}),e?i.jsxs(be,{children:["By tapping the “",e,"” button below, I acknowledge that I have carefully reviewed the terms and agree to each of the agreements listed above in connection with my Fund transactions."]}):null]}),zr=({variant:e="card"})=>i.jsxs(vc,{$variant:e,children:[i.jsx(be,{children:Fr}),i.jsx(be,{children:ii}),i.jsx(Yn,{$size:"md",children:"Important information"}),i.jsx(Yn,{$size:"sm",children:i.jsx(Et,{link:$t.lossNoticeProspectus,$size:"inherit"})}),i.jsx(be,{$weight:700,children:si}),i.jsx(be,{children:ai}),i.jsx(Et,{link:$t.generalDisclosures,$size:"md"})]});let zn=({title:e,collapsible:t,preview:r,footer:o,children:s})=>{let[a,u]=E.useState(!0),c=E.useId(),f=!t||a,v=()=>u(y=>!y);return i.jsxs(dc,{children:[t?i.jsxs(mc,{type:"button","aria-expanded":a,"aria-controls":c,onClick:v,children:[i.jsx(Wn,{children:e}),i.jsx(a?Ys:Yr,{size:16,strokeWidth:2,absoluteStrokeWidth:!0,"aria-hidden":"true"})]}):i.jsx(Wn,{children:e}),i.jsx(pc,{id:c,children:f?s:r?i.jsxs(hc,{children:[i.jsx(gc,{children:r}),i.jsx(yc,{type:"button",tabIndex:-1,"aria-hidden":"true",onClick:v,children:"read more"})]}):null}),o]})},_r={sm:{fontSize:"0.75rem",fontWeight:400,lineHeight:"1.125rem"},md:{fontSize:"0.875rem",fontWeight:500,lineHeight:"1.375rem"},inherit:{fontSize:"inherit",fontWeight:"inherit",lineHeight:"inherit"}};const Et=({link:e,$size:t})=>e.url?i.jsx(Bn,{$size:t,href:e.url,target:"_blank",rel:"noopener noreferrer",children:e.label}):i.jsx(Bn,{as:"span",$size:t,children:e.label});let uc=h.div`
  display: flex;
  flex-direction: column;
  gap: 1rem;
  width: 100%;
  text-align: left;
`,dc=h.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.25rem;
  width: 100%;
`,pc=h.div`
  width: 100%;
  min-width: 0;
`,Wn=h.span`
  flex: 1;
  min-width: 0;
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1.375rem;
  color: ${g("--privy-color-foreground")};
  text-align: left;
`,mc=h.button`
  && {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    width: 100%;
    margin: 0;
    padding: 0;
    border: none;
    border-radius: ${g("--privy-border-radius-xs")};
    background: none;
    color: ${g("--privy-color-icon-muted")};
    cursor: pointer;
  }

  &&:focus-visible {
    box-shadow: ${g("--privy-shadow-focus-ring")};
  }
`,fc=h.div`
  display: flex;
  flex-direction: column;
  gap: 1.125rem;
`,be=h.p`
  && {
    margin: 0;
    font-size: 0.75rem;
    font-weight: ${({$weight:e=400})=>e};
    line-height: 1.125rem;
    color: ${({$tone:e="muted"})=>g(e==="default"?"--privy-color-foreground":"--privy-color-foreground-2")};
    text-align: left;
  }
`,hc=h.div`
  display: flex;
  align-items: center;
  gap: 0.125rem;
  width: 100%;
`,gc=h.span`
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: 0.75rem;
  line-height: 1.125rem;
  color: ${g("--privy-color-foreground-2")};
  white-space: nowrap;
  text-overflow: ellipsis;
`,yc=h.button`
  && {
    flex-shrink: 0;
    margin: 0;
    padding: 0;
    border: none;
    background: none;
    font-size: 0.75rem;
    font-weight: 600;
    line-height: 1.125rem;
    color: ${g("--privy-color-foreground-interactive")};
    cursor: pointer;
  }
`,bc=h.ul`
  && {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }
`,Bn=h.a`
  && {
    font-size: ${({$size:e})=>_r[e].fontSize};
    font-weight: ${({$size:e})=>_r[e].fontWeight};
    line-height: ${({$size:e})=>_r[e].lineHeight};
    color: ${g("--privy-color-foreground-interactive")};
    text-align: left;
    text-decoration: none;
  }

  &&[href]:hover {
    text-decoration: underline;
  }
`,vc=h.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.5rem;
  box-sizing: border-box;
  width: 100%;
  padding: ${({$variant:e})=>e==="card"?"1rem":"0"};
  border-radius: ${g("--privy-border-radius-md")};
  background: ${({$variant:e})=>e==="card"?g("--privy-color-background-hover"):"none"};
  text-align: left;
`,Yn=h.p`
  && {
    margin: 0;
    font-size: ${({$size:e})=>e==="md"?"0.8125rem":"0.75rem"};
    font-weight: 600;
    line-height: 1.25rem;
    color: ${g("--privy-color-foreground")};
  }
`;const on=()=>{window.location.assign("mailto:connectsupport@wisdomtree.com")};function Hn(e,t){(t==null||t>e.length)&&(t=e.length);for(var r=0,o=Array(t);r<t;r++)o[r]=e[r];return o}function Tc(e,t){var r=e==null?null:typeof Symbol<"u"&&e[Symbol.iterator]||e["@@iterator"];if(Array.isArray(e)&&(r==null||r===(typeof Symbol<"u"&&[][Symbol.iterator])||r===[]["@@iterator"]))return e;if(r!=null){var o,s,a,u,c=[],f=!0,v=!1;try{if(a=(r=r.call(e)).next,t!==0)for(;!(f=(o=a.call(r)).done)&&(c.push(o.value),c.length!==t);f=!0);}catch(y){v=!0,s=y}finally{try{if(!f&&(u=r.return)!=null&&(u=u.call(r),Object(u)!==u))return}finally{if(v)throw s}}return c}}function xc(){throw new TypeError(`Invalid attempt to destructure non-iterable instance.
In order to be iterable, non-array objects must have a [Symbol.iterator]() method.`)}function wc(e,t){return Tc(e,t)||_c(e,t)||xc()}function _c(e,t){if(e){if(typeof e=="string")return Hn(e,t);var r={}.toString.call(e).slice(8,-1);return r==="Object"&&e.constructor&&(r=e.constructor.name),r==="Map"||r==="Set"?Array.from(e):r==="Arguments"||/^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(r)?Hn(e,t):void 0}}const Cc=Object.entries,Ac=Object.keys,Sc=Object.setPrototypeOf,li=Object.getPrototypeOf,ci=Object.getOwnPropertyDescriptor,ne=Object.freeze,G=Object.seal,Ze=Object.create,ui=Reflect.apply,kc=Reflect.construct,P={element:1,text:3,processingInstruction:7,comment:8,document:9,documentFragment:11},re=U(Array.prototype.forEach),$c=U(Array.prototype.lastIndexOf),Gn=U(Array.prototype.pop),Je=U(Array.prototype.push),Wr=U(Array.prototype.slice),Ec=U(Array.prototype.splice),mt=Array.isArray,Xt=sn(Set),Kt=U(Set.prototype.add),dt=U(Set.prototype.has),Dc=U(Set.prototype.delete),jc=sn(Map),Vn=U(Map.prototype.get),qn=U(Map.prototype.set),fe=U(String.prototype.toLowerCase),Cr=U(String.prototype.toString),Nc=U(String.prototype.match),ct=U(String.prototype.replace),ce=U(String.prototype.indexOf),Ic=U(String.prototype.trim),Rc=U(Number.prototype.toString),Oc=U(Boolean.prototype.toString),Xn=typeof BigInt>"u"?null:U(BigInt.prototype.toString),Kn=typeof Symbol>"u"?null:U(Symbol.prototype.toString),ue=U(Object.prototype.hasOwnProperty),At=U(Object.prototype.toString),Lc=RegExp.prototype.test,K=function(t,r){return t instanceof RegExp&&(t.lastIndex=0),ui(Lc,t,[r])},Ae=sn(TypeError);function U(e){return function(t){for(var r=arguments.length,o=new Array(r>1?r-1:0),s=1;s<r;s++)o[s-1]=arguments[s];return ui(e,t,o)}}function sn(e){return function(){for(var t=arguments.length,r=new Array(t),o=0;o<t;o++)r[o]=arguments[o];return kc(e,r)}}function N(e,t){let r=arguments.length>2&&arguments[2]!==void 0?arguments[2]:fe;if(Sc(e,null),!mt(t))return e;let o=t.length;for(;o--;){const s=t[o];e[typeof s=="string"?r(s):s]=!0}return e}function Mc(e){const t=[];for(let r=0;r<e.length;r++)t[r]=ue(e,r)?e[r]:null;return t}function er(e){const t=Ze(null);for(const o of Cc(e)){var r=wc(o,2);const s=r[0],a=r[1];mt(a)?t[s]=Mc(a):a&&typeof a=="object"&&a.constructor===Object?t[s]=er(a):t[s]=a}return t}function kt(e){const t=Ze(null),r=Ac(e);let o=r.length;for(;o--;)t[r[o]]=e[r[o]];return t}function Pc(e){switch(typeof e){case"string":return e;case"number":return Rc(e);case"boolean":return Oc(e);case"bigint":return Xn?Xn(e):"0";case"symbol":return Kn?Kn(e):"Symbol()";case"undefined":return At(e);case"function":case"object":{if(e===null)return At(e);const t=e,r=he(t,"toString");if(typeof r=="function"){const o=r(t);return typeof o=="string"?o:At(o)}return At(e)}default:return At(e)}}function he(e,t){for(;e!==null;){const o=ci(e,t);if(o){if(o.get)return U(o.get);if(typeof o.value=="function")return U(o.value)}e=li(e)}function r(){return null}return r}function Uc(e,t){for(;e!==null;){const r=ci(e,t);if(r)return r.get?U(r.get):null;e=li(e)}return null}function Fc(e){if(!e)return!1;try{return K(e,""),!0}catch{return!1}}const Zn=ne(["a","abbr","acronym","address","area","article","aside","audio","b","bdi","bdo","big","blink","blockquote","body","br","button","canvas","caption","center","cite","code","col","colgroup","content","data","datalist","dd","decorator","del","details","dfn","dialog","dir","div","dl","dt","element","em","fieldset","figcaption","figure","font","footer","form","h1","h2","h3","h4","h5","h6","head","header","hgroup","hr","html","i","img","input","ins","kbd","label","legend","li","main","map","mark","marquee","menu","menuitem","meter","nav","nobr","ol","optgroup","option","output","p","picture","pre","progress","q","rp","rt","ruby","s","samp","search","section","select","shadow","slot","small","source","spacer","span","strike","strong","style","sub","summary","sup","table","tbody","td","template","textarea","tfoot","th","thead","time","tr","track","tt","u","ul","var","video","wbr"]),Ar=ne(["svg","a","altglyph","altglyphdef","altglyphitem","animatecolor","animatemotion","animatetransform","circle","clippath","defs","desc","ellipse","filter","font","g","glyph","glyphref","hkern","image","line","lineargradient","marker","mask","metadata","mpath","path","pattern","polygon","polyline","radialgradient","rect","stop","style","switch","symbol","text","textpath","title","tref","tspan","view","vkern"]),Sr=ne(["feBlend","feColorMatrix","feComponentTransfer","feComposite","feConvolveMatrix","feDiffuseLighting","feDisplacementMap","feDistantLight","feDropShadow","feFlood","feFuncA","feFuncB","feFuncG","feFuncR","feGaussianBlur","feImage","feMerge","feMergeNode","feMorphology","feOffset","fePointLight","feSpecularLighting","feSpotLight","feTile","feTurbulence"]),zc=ne(["animate","color-profile","cursor","discard","font-face","font-face-format","font-face-name","font-face-src","font-face-uri","foreignobject","hatch","hatchpath","mesh","meshgradient","meshpatch","meshrow","missing-glyph","script","set","solidcolor","unknown","use"]),kr=ne(["math","menclose","merror","mfenced","mfrac","mglyph","mi","mlabeledtr","mmultiscripts","mn","mo","mover","mpadded","mphantom","mroot","mrow","ms","mspace","msqrt","mstyle","msub","msup","msubsup","mtable","mtd","mtext","mtr","munder","munderover","mprescripts"]),Wc=ne(["maction","maligngroup","malignmark","mlongdiv","mscarries","mscarry","msgroup","mstack","msline","msrow","semantics","annotation","annotation-xml","none"]),Jn=ne(["#text"]),Qn=ne(["accept","action","align","alt","autocapitalize","autocomplete","autopictureinpicture","autoplay","background","bgcolor","border","capture","cellpadding","cellspacing","checked","cite","class","clear","color","cols","colspan","command","commandfor","controls","controlslist","coords","crossorigin","datetime","decoding","default","dir","disabled","disablepictureinpicture","disableremoteplayback","download","draggable","enctype","enterkeyhint","exportparts","face","for","headers","height","hidden","high","href","hreflang","id","inert","inputmode","integrity","ismap","kind","label","lang","list","loading","loop","low","max","maxlength","media","method","min","minlength","multiple","muted","name","nonce","noshade","novalidate","nowrap","open","optimum","part","pattern","placeholder","playsinline","popover","popovertarget","popovertargetaction","poster","preload","pubdate","radiogroup","readonly","rel","required","rev","reversed","role","rows","rowspan","spellcheck","scope","selected","shape","size","sizes","slot","span","srclang","start","src","srcset","step","style","summary","tabindex","title","translate","type","usemap","valign","value","width","wrap","xmlns"]),$r=ne(["accent-height","accumulate","additive","alignment-baseline","amplitude","ascent","attributename","attributetype","azimuth","basefrequency","baseline-shift","begin","bias","by","class","clip","clippathunits","clip-path","clip-rule","color","color-interpolation","color-interpolation-filters","color-profile","color-rendering","cx","cy","d","dx","dy","diffuseconstant","direction","display","divisor","dominant-baseline","dur","edgemode","elevation","end","exponent","fill","fill-opacity","fill-rule","filter","filterunits","flood-color","flood-opacity","font-family","font-size","font-size-adjust","font-stretch","font-style","font-variant","font-weight","fx","fy","g1","g2","glyph-name","glyphref","gradientunits","gradienttransform","height","href","id","image-rendering","in","in2","intercept","k","k1","k2","k3","k4","kerning","keypoints","keysplines","keytimes","lang","lengthadjust","letter-spacing","kernelmatrix","kernelunitlength","lighting-color","local","marker-end","marker-mid","marker-start","markerheight","markerunits","markerwidth","maskcontentunits","maskunits","max","mask","mask-type","media","method","mode","min","name","numoctaves","offset","operator","opacity","order","orient","orientation","origin","overflow","paint-order","path","pathlength","patterncontentunits","patterntransform","patternunits","pointer-events","points","preservealpha","preserveaspectratio","primitiveunits","r","rx","ry","radius","refx","refy","repeatcount","repeatdur","restart","result","rotate","scale","seed","shape-rendering","slope","specularconstant","specularexponent","spreadmethod","startoffset","stddeviation","stitchtiles","stop-color","stop-opacity","stroke-dasharray","stroke-dashoffset","stroke-linecap","stroke-linejoin","stroke-miterlimit","stroke-opacity","stroke","stroke-width","style","surfacescale","systemlanguage","tabindex","tablevalues","targetx","targety","transform","transform-origin","text-anchor","text-decoration","text-orientation","text-rendering","textlength","type","u1","u2","unicode","values","vector-effect","viewbox","visibility","version","vert-adv-y","vert-origin-x","vert-origin-y","width","word-spacing","wrap","writing-mode","xchannelselector","ychannelselector","x","x1","x2","xmlns","y","y1","y2","z","zoomandpan"]),eo=ne(["accent","accentunder","align","bevelled","close","columnalign","columnlines","columnspacing","columnspan","denomalign","depth","dir","display","displaystyle","encoding","fence","frame","height","href","id","largeop","length","linethickness","lquote","lspace","mathbackground","mathcolor","mathsize","mathvariant","maxsize","minsize","movablelimits","notation","numalign","open","rowalign","rowlines","rowspacing","rowspan","rspace","rquote","scriptlevel","scriptminsize","scriptsizemultiplier","selection","separator","separators","stretchy","subscriptshift","supscriptshift","symmetric","voffset","width","xmlns"]),Vt=ne(["xlink:href","xml:id","xlink:title","xml:space","xmlns:xlink"]),Bc=G(/{{[\w\W]*|^[\w\W]*}}/g),Yc=G(/<%[\w\W]*|^[\w\W]*%>/g),Hc=G(/\${[\w\W]*/g),to=G(/{{|}}|\${|<%|%>/),Gc=G(/[{}%$<]+$/g),Vc=G(/[^\t\n\f\r ]/),ro=G(/\u0000/g),qc=G(/^data-[\-\w.\u00B7-\uFFFF]+$/),Xc=G(/^aria-[\-\w]+$/),no=G(/^(?:(?:(?:f|ht)tps?|mailto|tel|callto|sms|cid|xmpp|matrix):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i),Kc=G(/^(?:\w+script|data):/i),Zc=G(/[\u0000-\u0020\u00A0\u1680\u180E\u2000-\u2029\u205F\u3000]/g),Jc=G(/^html$/i),Qc=G(/^[a-z][.\w]*(-[.\w]+)+$/i),Er=G(/<[/\w!]/g),eu=G(/<[/\w]/g),tu=G(/<[/\w]|^-?>|--!?>|<!-$/g),ru=G(/<\/no(script|embed|frames)/i),oo=G(/\/>/i),nu=G(/((--!?|])>)|<\/(style|script|title|xmp|textarea|noscript|iframe|noembed|noframes)/i),ou=G(/^[\r\n\t ]+/);function iu(e){const t=e.getAttributes,r=e.getChildNodes,o=e.getParentNode,s=e.getShadowRoot,a=e.removeChild,u=e.MutationObserver,c=e.readNodeType,f=e.readNodeName,v=e.isDocumentFragment,y=e.stripAttributeNode,b=e.isPatchLinkageAttribute,j=e.transformCase,Z=e.isAllowedAttribute,A=e.isSafeForXml,I=e.getRemoved,O=e.createNodeIterator,V=e.sanitizeNode,de=e.runShadowNodeHooks;let ee=null,te=null;const Q=function(){return{visitedNodes:ee,returnCounts:te}},ge=function(){ee=Xt(),te=jc()},oe=function(x){ee=x.visitedNodes,te=x.returnCounts},se=function(x,w){let D=arguments.length>2&&arguments[2]!==void 0?arguments[2]:!1;const _=[x];for(;_.length>0;){const ie=_.pop();if(w(ie)===!1)continue;if(D&&c(ie)===P.element){const we=s(ie);v(we)&&_.push(we)}const q=r(ie);if(q)for(let we=q.length-1;we>=0;--we)_.push(q[we])}},Ee=function(x,w){const D=t(x);if(D)for(let _=D.length-1;_>=0;--_){const ie=D[_],q=ie&&ie.name;typeof q=="string"&&!(w&&Z(q))&&y(x,ie,q)}},ve=function(x){se(x,w=>{c(w)===P.element&&Ee(w,!0)})},Ye=function(x){ve(x);const w=r(x);w&&re(Wr(w),D=>{try{a(x,D)}catch{}}),c(x)===P.element&&Ee(x,!1)},Te=function(x){const w=[];return se(x,D=>{w.push(D)},!0),w},yt=function(x){let w=null;return u&&re(x,D=>{c(D)===P.element&&j(f(D))==="selectedcontent"&&(w=w||new u(()=>{}),w.observe(D,{childList:!0}))}),w},ae=function(x){re(x.takeRecords(),w=>{re(w.addedNodes,ve),re(w.removedNodes,ve)}),x.disconnect()},xe=function(x,w){const D=Xt();re(Te(x),_=>{c(_)===P.element&&Kt(D,_)}),re(w,_=>{c(_)===P.element&&!dt(D,_)&&Ee(_,!0)})},Re=function(x,w){let D=!1;return re(I(),_=>{_.element&&(D=D||_.element===x,ve(_.element))}),xe(x,w),D},et=function(x,w){Ye(x),Re(x,w)},Oe=8,tt="the tree kept changing during in-place sanitization; refusing to return it",rt=function(x){if(!ee)return;Kt(ee,x);const w=Vn(te,x);if(w!==void 0){if(w>=Oe)throw Ae(tt);qn(te,x,w+1)}},De=function(x){ee&&(Dc(ee,x),Vn(te,x)===void 0&&qn(te,x,0))},bt=function(x,w,D,_){const ie=O(x);let q;for(;q=ie.nextNode();)!dt(_,q)||dt(ee,q)||(w&&de(q),V(q,D))};return{saveTracking:Q,startTracking:ge,restoreTracking:oe,markVisited:rt,unmarkVisited:De,neutralizeSubtree:ve,neutralizePatchLinkage:function(x){A()&&se(x,w=>{const D=c(w);if(D===P.processingInstruction||D===P.comment&&K(eu,w.data)){const _=w===x?null:o(w);return _&&(Je(I(),{element:w}),a(_,w)),!1}if(D===P.element){const _=w,ie=j(f(w));try{_.hasAttribute&&_.hasAttribute("patchsrc")&&_.removeAttribute("patchsrc"),_.hasAttribute&&_.hasAttribute("for")&&b("for",ie)&&_.removeAttribute("for")}catch{}}return!0})},collectLiveNodes:Te,observeMirrorTargets:yt,neutralizeMirrorCopies:ae,sanitizeUnvisitedNodes:function(x,w){const D=ee;let _=null;const ie=()=>(_||(_=Xt(),re(w,q=>{Kt(_,q)})),_);for(let q=0;;q++){const we=Te(x),z=[x];let vt=!1;if(re(we,Le=>{c(Le)===P.documentFragment?Je(z,Le):!vt&&!dt(D,Le)&&(vt=dt(ie(),Le))}),!vt)return;if(q>=Oe)throw Ae(tt);re(z,(Le,ir)=>{bt(Le,ir>0,x,ie())})}},neutralizeDiscarded:Re,failClosed:et}}const su=ne(N({},["style","script","xmp","iframe","noembed","noframes","plaintext","noscript"])),au=ne(N({},["textarea","title"])),lu=ne(N({},["area","base","basefont","bgsound","br","col","embed","frame","hr","img","input","keygen","link","meta","param","source","track","wbr"])),cu=function(){return typeof window>"u"?null:window},uu=function(t,r){if(typeof t!="object"||typeof t.createPolicy!="function")return null;let o=null;const s="data-tt-policy-suffix";r&&r.hasAttribute(s)&&(o=r.getAttribute(s));const a="dompurify"+(o?"#"+o:"");try{return t.createPolicy(a,{createHTML(u){return u},createScriptURL(u){return u}})}catch{return console.warn("TrustedTypes policy "+a+" could not be created."),null}},io=function(){return{afterSanitizeAttributes:[],afterSanitizeElements:[],afterSanitizeShadowDOM:[],beforeSanitizeAttributes:[],beforeSanitizeElements:[],beforeSanitizeShadowDOM:[],uponSanitizeAttribute:[],uponSanitizeElement:[],uponSanitizeShadowNode:[]}},Fe=function(t,r,o,s){return ue(t,r)&&mt(t[r])?N(s.base?kt(s.base):{},t[r],s.transform):o},Dr=function(t,r,o){const s=ue(t,r)?t[r]:void 0;return s&&typeof s=="object"?er(s):o};function di(){let e=arguments.length>0&&arguments[0]!==void 0?arguments[0]:cu();const t=m=>di(m);if(t.version="3.5.2",t.removed=[],!e||!e.document||e.document.nodeType!==P.document||!e.Element)return t.isSupported=!1,t;let r=e.document;const o=r,s=e.HTMLTemplateElement,a=e.Node,u=e.Element,c=e.NodeFilter,f=e.DOMParser,v=e.MutationObserver,y=e.trustedTypes,b=u.prototype,j=he(b,"removeChild"),Z=he(b,"removeAttributeNode"),A=he(b,"nextSibling"),I=he(b,"closest"),O=he(b,"childNodes"),V=he(b,"parentNode"),de=he(b,"shadowRoot"),ee=he(b,"attributes"),te=a&&a.prototype?he(a.prototype,"nodeType"):null,Q=a&&a.prototype?he(a.prototype,"nodeName"):null,ge=a&&a.prototype?he(a.prototype,"ownerDocument"):null,oe=function(n){return te?te(n):n.nodeType},se=function(n){return Q?Q(n):n.nodeName},Ee=o.currentScript,ve=Ee&&Q&&fe(Q(Ee))==="script"?Ee:null,Ye=Uc(b,"namespaceURI"),Te=function(n){return Ye?Ye(n):n.namespaceURI},yt=function(n){return oe(n)===P.element?ee(n):null};if(typeof s=="function"){const m=r.createElement("template");m.content&&m.content.ownerDocument&&(r=m.content.ownerDocument)}let ae,xe="",Re,et=!1,Oe=0;const tt=function(){if(Oe>0)throw Ae('A configured TRUSTED_TYPES_POLICY callback (createHTML or createScriptURL) must not call DOMPurify.sanitize, as that causes infinite recursion. Do not pass a policy whose callbacks wrap DOMPurify as TRUSTED_TYPES_POLICY; see the "DOMPurify and Trusted Types" section of the README.')},rt=function(n,l){tt(),Oe++;try{return ae[n](l)}finally{Oe--}},De=function(n){return rt("createHTML",n)},bt=function(n){return rt("createScriptURL",n)},Y=function(n){return ae&&dr?De(n):n},x=function(){return et||(Re=uu(y,ve),et=!0),Re},w=r,D=w.implementation,_=w.createNodeIterator,ie=w.createDocumentFragment,q=w.getElementsByTagName,we=o.importNode;let z=io();t.isSupported=!!D&&typeof D.createDocument=="function";const vt=Bc,Le=Yc,ir=Hc,_i=qc,Ci=Xc,Ai=Kc,Si=Zc,ki=Qc;let dn=no,F=null;const sr=N({},[...Zn,...Ar,...Sr,...kr,...Jn]);let W=null;const ar=N({},[...Qn,...$r,...eo,...Vt]);let _e=null,Tt=null,pn=null,xt=null,It=null,mn=!0,lr=!0,fn=!1,cr=!0,je=!1,He=!0,Ge=!1,Rt=!1,Ot=null,Lt=null,ur=!1,nt=!1,Mt=!1,dr=!1,hn=!0,gn=!1;const yn="user-content-";let pr=!0,mr=!1,Ve=null,ot=!1,qe=null;const bn=N({},["annotation-xml","audio","colgroup","desc","foreignobject","head","iframe","math","mi","mn","mo","ms","mtext","noembed","noframes","noscript","plaintext","script","selectedcontent","style","svg","template","thead","title","video","xmp"]);let vn=null;const Tn=N({},["audio","video","img","source","image","track"]);let xn=null;const wn=N({},["alt","class","for","id","label","name","pattern","placeholder","role","summary","title","value","style","xmlns"]),Pt="http://www.w3.org/1998/Math/MathML",Ut="http://www.w3.org/2000/svg",ye="http://www.w3.org/1999/xhtml";let it=ye,_n=null;const $i=N({},[Pt,Ut,ye],Cr),Ei=ne(N({},["mi","mo","mn","ms","mtext"]));let fr=null;const Di=ne(N({},["annotation-xml"]));let hr=null;const ji=ne(Ze(null)),Ni=N({},["title","style","font","a","script"]);let Xe=null;const Ii=["application/xhtml+xml","text/html"],Ri="text/html";let X=null,wt=null,Ft=null;const Oi=r.createElement("form"),Cn=function(n){return n instanceof RegExp||n instanceof Function},zt=function(){let n=arguments.length>0&&arguments[0]!==void 0?arguments[0]:{};(!n||typeof n!="object")&&(n={}),n=er(n),Xe=Ii.indexOf(n.PARSER_MEDIA_TYPE)===-1?Ri:n.PARSER_MEDIA_TYPE,X=Xe==="application/xhtml+xml"?Cr:fe,F=Fe(n,"ALLOWED_TAGS",sr,{transform:X}),W=Fe(n,"ALLOWED_ATTR",ar,{transform:X}),_n=Fe(n,"ALLOWED_NAMESPACES",$i,{transform:Cr}),xn=Fe(n,"ADD_URI_SAFE_ATTR",wn,{transform:X,base:wn}),vn=Fe(n,"ADD_DATA_URI_TAGS",Tn,{transform:X,base:Tn}),qe=Fe(n,"FORBID_CONTENTS",bn,{transform:X}),Tt=Fe(n,"FORBID_TAGS",Ze(null),{transform:X}),pn=Fe(n,"FORBID_ATTR",Ze(null),{transform:X}),ot=ue(n,"USE_PROFILES")?n.USE_PROFILES&&typeof n.USE_PROFILES=="object"?er(n.USE_PROFILES):n.USE_PROFILES:!1,mn=n.ALLOW_ARIA_ATTR!==!1,lr=n.ALLOW_DATA_ATTR!==!1,fn=n.ALLOW_UNKNOWN_PROTOCOLS||!1,cr=n.ALLOW_SELF_CLOSE_IN_ATTR!==!1,je=n.SAFE_FOR_TEMPLATES||!1,He=n.SAFE_FOR_XML!==!1,Ge=n.WHOLE_DOCUMENT||!1,nt=n.RETURN_DOM||!1,Mt=n.RETURN_DOM_FRAGMENT||!1,dr=n.RETURN_TRUSTED_TYPE||!1,ur=n.FORCE_BODY||!1,hn=n.SANITIZE_DOM!==!1,gn=n.SANITIZE_NAMED_PROPS||!1,pr=n.KEEP_CONTENT!==!1,mr=n.IN_PLACE||!1,dn=Fc(n.ALLOWED_URI_REGEXP)?n.ALLOWED_URI_REGEXP:no,it=typeof n.NAMESPACE=="string"?n.NAMESPACE:ye,fr=Dr(n,"MATHML_TEXT_INTEGRATION_POINTS",Ei),hr=Dr(n,"HTML_INTEGRATION_POINTS",Di);const l=Dr(n,"CUSTOM_ELEMENT_HANDLING",ji);if(_e=Ze(null),ue(l,"tagNameCheck")&&Cn(l.tagNameCheck)&&(_e.tagNameCheck=l.tagNameCheck),ue(l,"attributeNameCheck")&&Cn(l.attributeNameCheck)&&(_e.attributeNameCheck=l.attributeNameCheck),ue(l,"allowCustomizedBuiltInElements")&&typeof l.allowCustomizedBuiltInElements=="boolean"&&(_e.allowCustomizedBuiltInElements=l.allowCustomizedBuiltInElements),G(_e),je&&(lr=!1),Mt&&(nt=!0),ot&&((ue(n,"ALLOWED_TAGS")||ue(n,"ALLOWED_ATTR"))&&typeof console<"u"&&typeof console.warn=="function"&&console.warn("DOMPurify: USE_PROFILES overrides ALLOWED_TAGS and ALLOWED_ATTR. Do not use these options together."),F=N({},Jn),W=Ze(null),ot.html===!0&&(N(F,Zn),N(W,Qn)),ot.svg===!0&&(N(F,Ar),N(W,$r),N(W,Vt)),ot.svgFilters===!0&&(N(F,Sr),N(W,$r),N(W,Vt)),ot.mathMl===!0&&(N(F,kr),N(W,eo),N(W,Vt))),xt=null,It=null,ue(n,"ADD_TAGS")&&(typeof n.ADD_TAGS=="function"?xt=n.ADD_TAGS:mt(n.ADD_TAGS)&&(F===sr&&(F=kt(F)),N(F,n.ADD_TAGS,X))),ue(n,"ADD_ATTR")&&(typeof n.ADD_ATTR=="function"?It=n.ADD_ATTR:mt(n.ADD_ATTR)&&(W===ar&&(W=kt(W)),N(W,n.ADD_ATTR,X))),ue(n,"ADD_FORBID_CONTENTS")&&mt(n.ADD_FORBID_CONTENTS)&&(qe===bn&&(qe=kt(qe)),N(qe,n.ADD_FORBID_CONTENTS,X)),pr&&(F["#text"]=!0),Ge&&N(F,["html","head","body"]),F.table&&(F.tbody=!0,delete Tt.tbody),n.TRUSTED_TYPES_POLICY){if(typeof n.TRUSTED_TYPES_POLICY.createHTML!="function")throw Ae('TRUSTED_TYPES_POLICY configuration option must provide a "createHTML" hook.');if(typeof n.TRUSTED_TYPES_POLICY.createScriptURL!="function")throw Ae('TRUSTED_TYPES_POLICY configuration option must provide a "createScriptURL" hook.');const d=ae;ae=n.TRUSTED_TYPES_POLICY;try{xe=De("")}catch(p){throw ae=d,p}}else n.TRUSTED_TYPES_POLICY===null?(ae=void 0,xe=""):(ae===void 0&&(ae=x()),ae&&typeof xe=="string"&&(xe=De("")));wt=ne(n)},An=N({},[...Ar,...Sr,...zc]),Sn=N({},[...kr,...Wc]),Li=function(n,l,d){return l===ye?n==="svg":l===Pt?n==="svg"&&(d==="annotation-xml"||fr[d]):!!An[n]},Mi=function(n,l,d){return l===ye?n==="math":l===Ut?n==="math"&&hr[d]:!!Sn[n]},Pi=function(n,l,d){return l===Ut&&!hr[d]||l===Pt&&!fr[d]?!1:!Sn[n]&&(Ni[n]||!An[n])},Ui=function(n){const l=Te(n),d=fe(se(n)),p=V(n);let C=it,S="template";return p&&oe(p)===P.element&&(C=Te(p),S=fe(se(p))),_n[l]?l===Ut?Li(d,C,S):l===Pt?Mi(d,C,S):l===ye?Pi(d,C,S):Xe==="application/xhtml+xml":!1},Me=function(n){Je(t.removed,{element:n}),le.unmarkVisited(n);const l=n?V(n):null;if(!l)throw Ae("a node selected for removal could not be detached from its tree and cannot be safely returned; refusing to sanitize in place");j(l,n)},kn=function(n,l,d){try{Z(n,l)}catch{try{n.removeAttribute(d)}catch{}}},st=function(n,l,d){if(!d)try{d=l.getAttributeNode(n)}catch{d=null}if(Je(t.removed,{attribute:d||null,from:l}),d)kn(l,d,n);else try{l.removeAttribute(n)}catch{}if(n==="is")if(nt||Mt)try{Me(l)}catch{}else try{l.setAttribute(n,"")}catch{}},$n=function(n,l){return He?n==="patchsrc"?!0:n==="for"&&l!=="label"&&l!=="output":!1},le=iu({getAttributes:ee,getChildNodes:O,getParentNode:V,getShadowRoot:de,removeChild:j,MutationObserver:v,readNodeType:oe,readNodeName:se,isDocumentFragment:m=>at(m),stripAttributeNode:kn,isPatchLinkageAttribute:$n,transformCase:m=>X(m),isAllowedAttribute:m=>!!W[X(m)],isSafeForXml:()=>He,getRemoved:()=>t.removed,createNodeIterator:m=>_t(m),sanitizeNode(m,n){Ht(m,n)},runShadowNodeHooks(m){Ce(z.uponSanitizeShadowNode,m,null)}}),Fi=function(n){const l=O(n)[0];l&&fe(se(l))==="remove"&&Me(l)},En=function(n){let l=null,d=null;if(ur)n="<remove></remove>"+n;else{const S=Nc(n,ou);d=S&&S[0]}Xe==="application/xhtml+xml"&&it===ye&&(n='<html xmlns="http://www.w3.org/1999/xhtml"><head></head><body>'+n+"</body></html>");const p=ae?De(n):n;if(it===ye)try{l=new f().parseFromString(p,Xe)}catch{}if(!l||!l.documentElement){l=D.createDocument(it,"template",null);try{l.documentElement.innerHTML=p}catch{}}const C=l.body||l.documentElement;return ur&&Fi(C),n&&d&&C.insertBefore(r.createTextNode(d),C.childNodes[0]||null),it===ye?q.call(l,Ge?"html":"body")[0]:Ge?l.documentElement:C},_t=function(n){let l=arguments.length>1&&arguments[1]!==void 0?arguments[1]:!1;const d=ge?ge(n):n.ownerDocument;return _.call(d||n,n,(l?0:c.SHOW_ELEMENT)|c.SHOW_COMMENT|c.SHOW_TEXT|c.SHOW_PROCESSING_INSTRUCTION|c.SHOW_CDATA_SECTION,null)},Wt=function(n){return n=ct(n,vt," "),n=ct(n,Le," "),n=ct(n,ir," "),n},gr=function(n){var l;yr(n);const d=(l=n.querySelectorAll)===null||l===void 0?void 0:l.call(n,"template");d&&re(d,p=>{at(p.content)&&gr(p.content)})},zi="table,tbody,thead,tfoot,tr,colgroup",Wi="caption caption,caption col,caption colgroup,caption tbody,caption td,caption tfoot,caption th,caption thead,caption tr,td caption,td col,td colgroup,td tbody,td td,td tfoot,td th,td thead,td tr,th caption,th col,th colgroup,th tbody,th td,th tfoot,th th,th thead,th tr",Bi=N({},["caption","colgroup","col","thead","tbody","tfoot","tr","td","th","style","script","template"]),Yi=function(n){var l;if(Xe==="application/xhtml+xml")return;const d=(l=n.querySelectorAll)===null||l===void 0?void 0:l.call(n,zi);!d||d.length===0||re(d,p=>{re(Wr(O(p)),C=>{const S=oe(C);if(!(S===P.text?K(Vc,C.data):S===P.element&&!Bi[fe(se(C))]))return;let T=p;for(;T&&fe(se(T))!=="table";)T=T===n?null:V(T);const $=T&&T!==n?V(T):null;if($)try{$.insertBefore(C,T)}catch{}})})},Hi=function(n){var l;if(Xe==="application/xhtml+xml")return!1;const d=(l=n.querySelectorAll)===null||l===void 0?void 0:l.call(n,Wi);if(!d||d.length===0)return!1;let p=!1;return re(d,C=>{if(p)return;const S=V(C),T=S&&oe(S)===P.element?I(S,"table,caption,td,th"):null;T&&fe(se(T))!=="table"&&(p=!0)}),p},Gi="{}%$<",Vi="{}%>",qi=function(n,l){return ce(n,"{")!==-1&&ce(l,"{")!==-1||ce(n,"}")!==-1&&ce(l,"}")!==-1||ce(n,"$")!==-1&&ce(l,"{")!==-1||ce(n,"<")!==-1&&ce(l,"%")!==-1||ce(n,"%")!==-1&&ce(l,">")!==-1},yr=function(n){Yi(n),n.normalize();const l=_t(n,!0);let d=null;const p=[];let C="",S="",T=l.nextNode();for(;T;){let $=T.data;if(K(ro,$)&&($=ct($,ro,""),T.data=$),K(to,$)&&($=Wt($),T.data=$),$&&oe(T)===P.text){const Pe=$[0],Ke=$.slice(-1);if(ce(Gi,Ke)!==-1&&(C+=Ke,Je(p,T)),ce(Vi,Pe)!==-1&&(S+=Pe),d){const me=d.data,Ne=me[me.length-1]+$[0];K(to,Ne)&&(d.data=Wt(me+$[0]))}d=T}T=l.nextNode()}qi(C,S)&&Hi(n)&&re(p,$=>{$.data=ct($.data,Gc,"")})},Bt=function(n){const l=Q?Q(n):null;return typeof l!="string"||X(l)!=="form"?!1:typeof n.nodeName!="string"||typeof n.textContent!="string"||typeof n.removeChild!="function"||n.attributes!==ee(n)||typeof n.removeAttribute!="function"||typeof n.removeAttributeNode!="function"||typeof n.getAttributeNode!="function"||typeof n.setAttribute!="function"||typeof n.namespaceURI!="string"||typeof n.insertBefore!="function"||typeof n.hasChildNodes!="function"||n.nodeType!==te(n)||n.childNodes!==O(n)},Dn=function(n){if(!te||typeof n!="object"||n===null)return null;try{const l=te(n);return typeof l=="number"?l:null}catch{return null}},at=function(n){return Dn(n)===P.documentFragment},lt=function(n){return Dn(n)!==null};function Ce(m,n,l){m.length!==0&&re(m,d=>{d.call(t,n,l,wt)})}const Xi=function(n,l){const d=!!lu[l],p=!!su[l];return!d&&!p&&!au[l]||Te(n)!==ye?!1:d?n.hasChildNodes():lt(n.firstElementChild)?!0:p&&typeof n.textContent=="string"&&K(Er,n.textContent)},Ki=function(n,l,d,p){return!!(He&&d===P.element&&!(l==="body"&&V(n)===p)&&n.hasChildNodes()&&!lt(n.firstElementChild)&&K(Er,n.textContent)&&K(Er,n.innerHTML)||He&&d===P.element&&Xi(n,l)||d===P.processingInstruction||He&&d===P.comment&&K(tu,n.data))},Yt=function(n,l){if(n instanceof RegExp)return K(n,l);if(n instanceof Function){for(var d=arguments.length,p=new Array(d>2?d-2:0),C=2;C<d;C++)p[C-2]=arguments[C];return!!n(l,...p)}return!1},Zi=function(n,l,d){if(!Tt[l]&&In(l)&&Yt(_e.tagNameCheck,l))return!1;if(pr&&!qe[l]&&!qe[fe(l)]){const p=V(n),C=O(n);if(C&&p&&n!==d){const S=C.length;for(let T=S-1;T>=0;--T)p.insertBefore(C[T],A(n))}}return Me(n),!0},jn=function(n,l,d,p){return n.length===0?l:l===d||l===p?kt(l):l},Ct=function(n,l){return n===l||V(n)!==null?!1:(mr&&le.neutralizeSubtree(n),le.unmarkVisited(n),!0)},Ji=function(n,l){if(le.markVisited(n),Ce(z.beforeSanitizeElements,n,null),Ct(n,l))return!0;if(Bt(n))return Me(n),!0;const d=X(se(n)),p=oe(n);if(F=jn(z.uponSanitizeElement,F,sr,Ot),Ce(z.uponSanitizeElement,n,{tagName:d,allowedTags:F}),Ct(n,l))return!0;if(Ki(n,d,p,l))return Me(n),!0;if((Tt[d]||!F[d]&&!(xt&&xt(d)))&&Zi(n,d,l))return!0;if(p===P.element&&!Ui(n)||(d==="noscript"||d==="noembed"||d==="noframes")&&K(ru,n.innerHTML))return Me(n),!0;if(je&&p===P.text){const C=n.textContent,S=Wt(C);C!==S&&(Je(t.removed,{element:n.cloneNode()}),n.textContent=S)}return Ce(z.afterSanitizeElements,n,null),Ct(n,l)},Nn=function(n,l,d){if(pn[l]||$n(l,n)||hn&&(l==="id"||l==="name")&&(d in r||d in Oi))return!1;if(lr&&K(_i,l)||mn&&K(Ci,l))return!0;if(!(W[l]||It&&It(l,n)))return In(n)&&Yt(_e.tagNameCheck,n)&&Yt(_e.attributeNameCheck,l,n)||l==="is"&&_e.allowCustomizedBuiltInElements&&Yt(_e.tagNameCheck,d);if(xn[l])return!0;const p=ct(d,Si,"");return K(dn,p)||(l==="src"||l==="xlink:href"||l==="href")&&n!=="script"&&ce(d,"data:")===0&&vn[n]||fn&&!K(Ai,p)?!0:!d},Qi=N({},["annotation-xml","color-profile","font-face","font-face-format","font-face-name","font-face-src","font-face-uri","missing-glyph"]),In=function(n){return!Qi[fe(n)]&&K(ki,n)},es=function(n,l,d,p){if(ae&&typeof y=="object"&&typeof y.getAttributeType=="function"&&!d)switch(y.getAttributeType(n,l)){case"TrustedHTML":return De(p);case"TrustedScriptURL":return bt(p)}return p},ts=function(n,l,d,p){try{return d?n.setAttributeNS(d,l,p):n.setAttribute(l,p),Bt(n)?(Me(n),!1):!0}catch{return st(l,n),!1}},Rn=function(n,l){return He&&K(nu,l)?!0:fe(n)==="attributename"&&ce(l,"href")!==-1},rs=function(n,l){if(Ce(z.beforeSanitizeAttributes,n,null),Ct(n,l))return;const d=yt(n);if(!d||Bt(n))return;W=jn(z.uponSanitizeAttribute,W,ar,Lt);const p={attrName:"",attrValue:"",keepAttr:!0,allowedAttributes:W,forceKeepAttr:void 0};let C=d.length;const S=X(se(n));for(;C--;){const T=d[C];if(!T)continue;const $=T.name,Pe=T.namespaceURI,Ke=T.value,me=X($),Ne=Ke;let L=$==="value"?Ne:Ic(Ne),Ue=!1;if(p.attrName=me,p.attrValue=L,p.keepAttr=!0,p.forceKeepAttr=void 0,Ce(z.uponSanitizeAttribute,n,p),L=p.attrValue,gn&&(me==="id"||me==="name")&&ce(L,yn)!==0&&(st($,n,T),L=yn+L,Ue=!0),Rn($,L)){st($,n,T);continue}if(!p.forceKeepAttr){if(!p.keepAttr){st($,n,T);continue}if(!cr&&K(oo,L)){st($,n,T);continue}if(je&&(L=Wt(L)),!Nn(S,me,L)){st($,n,T);continue}L=es(S,me,Pe,L),L!==Ne&&ts(n,$,Pe,L)&&Ue&&Gn(t.removed)}}Ce(z.afterSanitizeAttributes,n,null),Ct(n,l)},Ht=function(n,l){Ji(n,l),rs(n,l),at(n.content)&&br(n.content)},On=function(n){var l;if(!F.selectedcontent&&!xt)return;const d=(l=n.querySelectorAll)===null||l===void 0?void 0:l.call(n,"selectedcontent");!d||d.length===0||re(Wr(d),p=>{const C=_t(p);let S=C.nextNode();for(;S=C.nextNode();)Ht(S,p)})},Ln=function(n){return Ve!==null&&dt(Ve,n)},br=function(n){Ve&&Kt(Ve,n);let l=null;const d=_t(n);for(Ce(z.beforeSanitizeShadowDOM,n,null);l=d.nextNode();)if(Ce(z.uponSanitizeShadowNode,l,null),Ht(l,n),oe(l)===P.element){const p=de(l);at(p)&&!Ln(p)&&(vr(p),br(p))}On(n),je&&yr(n),Ce(z.afterSanitizeShadowDOM,n,null)},vr=function(n){const l=[{node:n,shadow:null}];for(;l.length>0;){const d=l.pop();if(d.shadow){Ln(d.shadow)||br(d.shadow);continue}const p=d.node,C=oe(p)===P.element,S=O(p);if(S)for(let T=S.length-1;T>=0;--T)l.push({node:S[T],shadow:null});if(C){const T=Q?Q(p):null;if(typeof T=="string"&&X(T)==="template"){const $=p.content;at($)&&l.push({node:$,shadow:null})}}if(C){const T=de(p);at(T)&&l.push({node:null,shadow:T},{node:T,shadow:null})}}},ns=function(n){let l=arguments.length>1&&arguments[1]!==void 0?arguments[1]:{},d=null,p=null,C=null,S=null;if(n||(n=""),typeof n!="string"&&!lt(n)&&(n=Pc(n),typeof n!="string"))throw Ae("dirty is not a string, aborting");if(!t.isSupported)return n;Rt?(F=Ot,W=Lt):zt(l),Ft=wt,t.removed=[];const T=mr&&typeof n!="string"&&lt(n);let $=[];const Pe=le.saveTracking();if(Ve=lt(n)?Xt():null,T){le.neutralizePatchLinkage(n),$=le.collectLiveNodes(n);const L=se(n);if(typeof L=="string"){const Ue=X(L);if(!F[Ue]||Tt[Ue])throw le.failClosed(n,$),Ae("root node is forbidden and cannot be sanitized in-place")}if(Bt(n))throw le.failClosed(n,$),Ae("root node is clobbered and cannot be sanitized in-place");le.startTracking()}else if(lt(n)){d=En("<!---->");const L=d.ownerDocument;p=L.importNode(n,!0);const Ue=p.nodeType===P.element&&Te(p)===ye;Ue&&L.body&&p.nodeName==="BODY"?(L.documentElement.replaceChild(p,L.body),d=p):Ue&&p.nodeName==="HTML"?(L.replaceChild(p,L.documentElement),d=p):d.appendChild(p),vr(d)}else{if(!nt&&!je&&!Ge&&n.indexOf("<")===-1)return Y(n);if(d=En(n),!d)return nt?null:dr?xe:""}const Ke=T?n:d;let me=null;try{T&&(me=le.observeMirrorTargets($),vr(n));const L=_t(Ke);for(;C=L.nextNode();)Ht(C,Ke);T?le.sanitizeUnvisitedNodes(n,$):On(d)}catch(L){throw T&&le.failClosed(n,$),L}finally{me&&le.neutralizeMirrorCopies(me),le.restoreTracking(Pe)}if(T){if(le.neutralizeDiscarded(n,$))throw Ae("a node selected for removal could not be safely returned; refusing to sanitize in place");return je&&gr(n),n}if(nt){if(je&&gr(d),Mt)for(S=ie.call(d.ownerDocument);d.firstChild;)S.appendChild(d.firstChild);else S=d;return(W.shadowroot||W.shadowrootmode)&&(S=we.call(o,S,!0)),S}je&&yr(d);let Ne=Ge?d.outerHTML:d.innerHTML;return Ge&&F["!doctype"]&&d.ownerDocument&&d.ownerDocument.doctype&&d.ownerDocument.doctype.name&&K(Jc,d.ownerDocument.doctype.name)&&(Ne="<!DOCTYPE "+d.ownerDocument.doctype.name+`>
`+Ne),Y(Ne)};return t.sanitize=function(m){let n=arguments.length>1&&arguments[1]!==void 0?arguments[1]:{};const l=Ft,d=F,p=W,C=t.removed,S=Ve;Ft=null;try{return ns(m,n)}finally{Ft=l,Ve=S,l&&(Rt||zt(l),F=d,W=p,t.removed=C)}},t.setConfig=function(){let m=arguments.length>0&&arguments[0]!==void 0?arguments[0]:{};zt(m),Rt=!0,Ot=F,Lt=W},t.clearConfig=function(){wt=null,Rt=!1,Ot=null,Lt=null,ae=Re,xe=""},t.isValidAttribute=function(m,n,l){wt||zt({});const d=X(m),p=X(n);return typeof l=="string"&&(Rn(n,l)||!cr&&K(oo,l))?!1:Nn(d,p,l)},t.addHook=function(m,n){typeof n=="function"&&ue(z,m)&&Je(z[m],n)},t.removeHook=function(m,n){if(ue(z,m)){if(n!==void 0){const l=$c(z[m],n);return l===-1?void 0:Ec(z[m],l,1)[0]}return Gn(z[m])}},t.removeHooks=function(m){ue(z,m)&&(z[m]=[])},t.removeAllHooks=function(){z=io()},t}var du=di();const pu=e=>{let t=hu();return t?.isSupported?t.sanitize(e,{ALLOWED_TAGS:mu,ALLOWED_ATTR:["href"],ALLOW_DATA_ATTR:!1,ALLOW_ARIA_ATTR:!1,ALLOWED_URI_REGEXP:fu}):""};let mu=["a","b","br","div","em","h1","h2","h3","h4","h5","h6","i","li","ol","p","section","span","strong","sub","sup","table","tbody","td","th","thead","tr","u","ul"],fu=/^(?:https?|mailto):/i,jr=null,hu=()=>typeof window>"u"?null:(jr||(jr=du(window)).addHook("afterSanitizeAttributes",e=>{if(e.tagName==="A"){if(!e.getAttribute("href"))return void e.removeAttribute("href");e.setAttribute("target","_blank"),e.setAttribute("rel","noopener noreferrer")}}),jr);const B=({id:e,className:t,children:r,title:o,subtitle:s,icon:a,iconVariant:u,primaryCta:c,secondaryCta:f,...v})=>{let y=!(!c&&!f);return i.jsx(gu,{children:i.jsxs(yu,{id:e,className:t,$hasActions:y,children:[i.jsx(bu,{children:i.jsx(St.Header,{...v})}),i.jsx(St.Title,{title:o,subtitle:s,icon:a,iconVariant:u}),r?i.jsx(St.Body,{children:r}):null,y?i.jsx(vu,{children:i.jsxs(St.Actions,{children:[c?i.jsx(so,{cta:c,variant:"primary"}):null,f?i.jsx(so,{cta:f,variant:"secondary"}):null]})}):null]})})};let so=({cta:{label:e,...t},variant:r})=>i.jsx(Hs,{...t,variant:t.variant??r,style:{width:"100%",...t.style},children:e}),gu=h(Vs)`
  overflow: clip;
`,yu=h(qs)`
  padding-bottom: ${({$hasActions:e})=>e?"0":"var(--screen-space)"};

  > ${Gs} {
    gap: 1.5rem;
    /* The title sits right under the chrome, as in the shared header. */
    margin-top: calc(-1 * var(--screen-space-lg));
  }
`,bu=h.div`
  position: sticky;
  top: 0;
  z-index: 1;
  background: ${g("--privy-color-background")};
`,vu=h(St.Footer)`
  && {
    position: sticky;
    bottom: 0;
    z-index: 1;
    margin-top: 0;
    padding: 0.5rem 0 var(--screen-space);
    background: ${g("--privy-color-background")};
  }
`;const We=h.p`
  && {
    margin: 0;
    font-size: 0.75rem;
    font-weight: 400;
    line-height: 1.125rem;
    color: ${g("--privy-color-foreground-2")};
    text-align: ${({$align:e="left"})=>e};
  }
`,Se=h.div`
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  width: 100%;
`;let ao=ft("0");const Tu=({balance:e,fund:t,sevenDayYield:r,distributionSchedule:o,onBuy:s,onSell:a,onShowDividends:u,onCheckStatus:c,onRetry:f,onClose:v})=>{let y={primaryCta:{label:"Buy",onClick:s},secondaryCta:{label:"Sell",onClick:a}};switch(e.status){case"loading":return i.jsx(B,{showClose:!0,onClose:v,...y,children:i.jsxs(Se,{"aria-busy":"true","aria-label":"Loading your balance",children:[i.jsxs(Cu,{children:[i.jsx(ut,{style:{width:"6rem",height:"1rem",borderRadius:Nr}}),i.jsx(ut,{style:{width:"11.5rem",height:"2.5rem",borderRadius:xu}}),i.jsx(ut,{style:{width:"9.5rem",height:"1rem",borderRadius:Nr}}),i.jsx(Au,{children:i.jsx(ut,{style:{width:"5.5rem",height:"1.5rem",borderRadius:_u}})})]}),i.jsx(ut,{style:{width:"100%",height:"10.5rem",borderRadius:wu}}),i.jsx(ut,{style:{width:"8.75rem",height:"1rem",borderRadius:Nr,alignSelf:"center"}})]})});case"error":return i.jsx(B,{showClose:!0,onClose:v,icon:rr,iconVariant:"error",title:"Your balance did not load",subtitle:"Check your connection and try again. Your funds are safe in your wallet.",primaryCta:{label:"Try again",onClick:f}});case"ready":{let b=e.value,j=b?ec(b.pending_orders,t,b.nav_usd):null;if(!b||Number(b.shares)===0){let Z=b?R:ao;return i.jsx(B,{showClose:!0,onClose:v,primaryCta:{label:`Buy ${t}`,onClick:s},children:i.jsxs(Se,{children:[i.jsx(lo,{fund:t,valueUsd:"0",subline:`${pe("0")} ${t}`}),j?i.jsx(po,{status:j,onCheckStatus:c}):null,i.jsx(uo,{paidToDate:Z,toBePaid:b?co(b):ao,distributionSchedule:Ur(o),sevenDayYield:Pr(r)}),i.jsx(zr,{}),j?null:i.jsxs(We,{$align:"center",children:["Buy ",t," with USDC to start earning dividends."]})]})})}return i.jsx(B,{showClose:!0,onClose:v,...y,children:i.jsxs(Se,{children:[i.jsx(lo,{fund:t,valueUsd:b.share_value_usd,subline:`${pe(b.shares)} ${t} at ${ni(b.nav_usd,b.nav_date)}`}),j?i.jsx(po,{status:j,onCheckStatus:c}):null,i.jsx(uo,{paidToDate:R,toBePaid:co(b),distributionSchedule:Ur(o),sevenDayYield:Pr(r)}),i.jsx(zr,{}),j?null:i.jsx(Eu,{type:"button",onClick:u,children:"View dividends"})]})})}default:return null}};let lo=({fund:e,valueUsd:t,subline:r})=>{let[o,s]=Ia(t?ft(t):R);return i.jsxs(Su,{children:[i.jsxs(mo,{children:[e," balance"]}),i.jsxs(ku,{children:[o,s?i.jsx($u,{children:s}):null]}),i.jsx(mo,{children:r})]})},co=e=>e.pending_dividends_usd?ft(e.pending_dividends_usd):R,uo=({paidToDate:e,toBePaid:t,distributionSchedule:r,sevenDayYield:o})=>i.jsxs(gt,{children:[i.jsx(J,{label:"Dividends paid to date",value:e}),i.jsx(J,{label:"Dividends to be paid",value:t}),i.jsx(J,{label:"Distribution schedule",value:r}),i.jsx(J,{label:"7-Day Yield",value:o,tone:"positive"})]}),po=({status:e,onCheckStatus:t})=>{let{order:r}=e;return i.jsx(tc,{title:e.title,description:e.description,onClick:()=>t(r)})},Nr=g("--privy-border-radius-xs"),xu=g("--privy-border-radius-sm"),wu=g("--privy-border-radius-mdlg"),_u=g("--privy-border-radius-full"),ut=h(Aa)`
  flex-shrink: 0;
`,Cu=h.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding-top: 0.5rem;
`,Au=h.div`
  display: flex;
  padding-top: 0.5rem;
`,Su=h.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.25rem;
  padding-top: 0.5rem;
`,mo=h.span`
  font-size: 0.875rem;
  font-weight: 400;
  line-height: 1.375rem;
  color: ${g("--privy-color-foreground-2")};
`,ku=h.span`
  font-size: 2.25rem;
  font-weight: 600;
  line-height: 3rem;
  color: ${g("--privy-color-foreground")};
`,$u=h.span`
  color: ${g("--privy-color-foreground-2")};
`,Eu=h.button`
  && {
    align-self: center;
    padding: 0;
    border: none;
    background: none;
    font-size: 0.875rem;
    font-weight: 500;
    line-height: 1.375rem;
    color: ${g("--privy-color-foreground-interactive")};
    cursor: pointer;
  }
`;const Du=({position:e,fund:t,sevenDayYield:r,distributionSchedule:o,onDone:s,onBack:a,onClose:u})=>{let c=e?.nav_date??null,f=Pr(r);return i.jsx(B,{showBack:!0,onBack:a,showClose:!0,onClose:u,title:"Dividends",subtitle:`${t} pays dividends monthly. Amounts are in USD at ${ni(e?.nav_usd??null,c)}.`,primaryCta:{label:"Done",onClick:s},children:i.jsxs(Se,{children:[i.jsxs(gt,{children:[i.jsx(J,{label:"Dividends paid to date",value:R}),i.jsx(J,{label:"Dividends to be paid",value:e?.pending_dividends_usd?ft(e.pending_dividends_usd):R}),i.jsx(J,{label:"Distribution schedule",value:Ur(o)}),i.jsx(J,{label:"7-Day Yield",value:f,tone:"positive"})]}),i.jsxs(We,{$align:"center",children:["Past performance is no guarantee of future results. 7-Day Yield ",f,"."]}),i.jsx(zr,{})]})})},ju=({title:e,body:t,onClose:r})=>i.jsx(B,{showClose:!0,onClose:r,title:e,subtitle:t,primaryCta:{label:"Close",onClick:r}}),pi=E.createContext(null),mi=()=>{let[e,t]=E.useState(null),r=E.useCallback(u=>t(u),[]),o=E.useCallback(()=>t(null),[]),s=E.useContext(pi),a=e!==null;return E.useEffect(()=>{if(s&&a)return s(o),()=>s(null)},[s,a,o]),{content:e,show:r,close:o}},an=()=>{let{content:e,show:t,close:r}=mi();return{infoSheet:e?i.jsx(ju,{title:e.title,body:e.body,onClose:r}):null,showInfo:t}},fi=({onClose:e})=>i.jsx(B,{showClose:!0,onClose:e,icon:i.jsx(Nu,{children:i.jsx(rn,{})}),iconVariant:"logo"});let Nu=h.div`
  padding-bottom: 3.5rem;
`;const Iu=({onClose:e})=>i.jsx(B,{showClose:!0,onClose:e,icon:Br,iconVariant:"warning",title:"WisdomTree needs more information",subtitle:"Contact support to finish your review. Your other details are saved.",primaryCta:{label:"Contact support",onClick:on},secondaryCta:{label:"Close",onClick:e}}),Ru=({apy:e,onBuy:t,onClose:r})=>i.jsx(B,{showClose:!0,onClose:r,icon:Co,iconVariant:"success",title:"You are approved",subtitle:"Your WisdomTree account is ready. You can now buy WTGXX with USDC.",primaryCta:t?{label:"Buy WTGXX",onClick:t}:{label:"Done",onClick:r},secondaryCta:t?{label:"Not now",onClick:r}:void 0,children:i.jsxs(gt,{children:[i.jsx(J,{label:"Fund",value:"WTGXX"}),i.jsx(J,{label:"Current APY",value:e??R,tone:"positive"})]})}),Ou=({failed:e,error:t,onRetry:r,onEditDetails:o,onClose:s})=>{let a=e==="submit"?il(t):null,u={label:"Try again",onClick:r},c=o?{label:"Edit details",onClick:o}:null;return i.jsx(B,{showClose:!0,onClose:s,icon:rr,iconVariant:"error",title:e==="submit"?"We could not submit your details":"We could not reach WisdomTree",subtitle:a?hi(sl(a)):Lu(e),primaryCta:a&&c?c:u,secondaryCta:a&&c?u:c??{label:"Close",onClick:s},children:i.jsx(Se,{children:i.jsx(Mu,{type:"button",onClick:on,children:"Contact support"})})})};let hi=e=>`${e} Contact support if this keeps happening.`,Lu=e=>{switch(e){case"submit":return hi("Check your details and try again.");case"status":return"Try again, or contact support if this keeps happening.";default:return""}},Mu=h.button`
  && {
    align-self: center;
    padding: 0;
    border: none;
    background: none;
    font-size: 0.875rem;
    font-weight: 500;
    line-height: 1.375rem;
    color: ${g("--privy-color-foreground-interactive")};
    cursor: pointer;
  }
`;const ln=({items:e})=>i.jsx(Pu,{children:e.map(t=>i.jsxs(Uu,{"data-status":t.status,"aria-current":t.status==="in-progress"?"step":void 0,children:[i.jsx(Fu,{"aria-hidden":"true",children:i.jsx(zu,{$status:t.status,children:t.status==="in-progress"?i.jsx(Wu,{size:12,strokeWidth:3}):i.jsx(_o,{size:12,strokeWidth:3})})}),i.jsxs(Bu,{children:[i.jsx(Yu,{children:t.title}),t.description?i.jsx(Hu,{children:t.description}):null]})]},t.title))});let Pu=h.ul`
  && {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    width: 100%;
    margin: 0;
    padding: 0.25rem 0 0.5rem;
    list-style: none;
    text-align: left;
  }
`,Uu=h.li`
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
`,Fu=h.span`
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 2rem;
  height: 2rem;
`,zu=h.span`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: ${g("--privy-border-radius-full")};
  background: ${({$status:e})=>g(e==="complete"?"--privy-color-success-bg":"--privy-color-background-2")};
  color: ${({$status:e})=>g(e==="complete"?"--privy-color-icon-success":"--privy-color-icon-muted")};
`,Wu=h(Ta)`
  animation: tmmf-step-spin 1s linear infinite;

  @keyframes tmmf-step-spin {
    to {
      transform: rotate(360deg);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`,Bu=h.span`
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  min-width: 0;
`,Yu=h.span`
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.375rem;
  color: ${g("--privy-color-foreground")};
`,Hu=h.span`
  font-size: 0.75rem;
  font-weight: 400;
  line-height: 1.125rem;
  color: ${g("--privy-color-foreground-2")};
`;const Gu=({appName:e,progress:t,onDone:r})=>i.jsx(B,{showClose:!0,onClose:r,icon:Js,title:"WisdomTree is reviewing your details",subtitle:`Most reviews finish within 1 business day. ${e} will notify you when it is done.`,secondaryCta:{label:"Close",onClick:r},children:i.jsx(ln,{items:[{title:"Details submitted",description:t.documentsSubmittedAt?ja(t.documentsSubmittedAt):R,status:"complete"},{title:"WisdomTree review",description:"Usually within 1 business day.",status:"in-progress"},{title:"Account ready",description:"Buy WTGXX once you are approved.",status:"incomplete"}]})}),Vu=({apy:e,sevenDayApy:t,onContinue:r,onClose:o})=>{let s=e??R;return i.jsx(B,{showClose:!0,onClose:o,icon:wa,title:"Earn on your available cash",subtitle:i.jsxs(i.Fragment,{children:[`Put your USDC in WTGXX, a WisdomTree fund that holds US government securities to earn ${s} APY.`,i.jsxs(qu,{as:"span",$align:"center",children:["Fund shares are not bank deposits, are not FDIC insured, and can lose value."," ",s," current APY | ",t??R," prior 7-day APY."]})]}),primaryCta:{label:"Get started",onClick:r}})};let qu=h(We)`
  && {
    display: block;
    margin-top: 0.75rem;
  }
`;const Xu=({reasons:e=[],onClose:t})=>i.jsx(B,{showClose:!0,onClose:t,icon:rr,iconVariant:"error",title:"WisdomTree could not approve your account",subtitle:"This can happen when your details do not match your documents. Contact support to learn more or ask for another review.",primaryCta:{label:"Contact support",onClick:on},secondaryCta:{label:"Close",onClick:t},children:e.length>0?i.jsx(Ku,{"aria-label":"Reasons",children:e.map(r=>i.jsx("li",{children:r},r))}):null});let Ku=h.ul`
  margin: 0;
  padding-left: 1.25rem;
  color: ${g("--privy-color-foreground-2")};
  font-size: 0.875rem;
  line-height: 1.375rem;
  text-align: left;
`;const Zu=({agreement:e,readText:t,onClose:r})=>{let[o,s]=E.useState({status:"loading"}),[a,u]=E.useState(0);return E.useEffect(()=>{let c=new AbortController;return s({status:"loading"}),t(e.agreement_id,c.signal).then(({content_html:f})=>{c.signal.aborted||s({status:"ready",sanitizedHtml:pu(f)})},f=>{c.signal.aborted||(console.error("[tMMF] Unable to read an agreement",f),s({status:"error"}))}),()=>c.abort()},[e.agreement_id,t,a]),i.jsx(B,{showClose:!0,onClose:r,title:e.name,primaryCta:o.status==="error"?{label:"Try again",onClick:()=>u(c=>c+1)}:{label:"Close",onClick:r},secondaryCta:o.status==="error"?{label:"Close",onClick:r}:void 0,children:o.status==="loading"?i.jsx(Ju,{role:"status","aria-label":"Loading the agreement",children:i.jsx(wo,{size:"2rem"})}):o.status==="error"?i.jsx(We,{$align:"center",role:"alert",children:"This agreement could not load. Try again."}):i.jsx(Qu,{dangerouslySetInnerHTML:{__html:o.sanitizedHtml}})})};let Ju=h.div`
  display: flex;
  justify-content: center;
  width: 100%;
  padding: 1rem 0;
`,Qu=h.div`
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  width: 100%;
  text-align: left;
  font-size: 0.875rem;
  font-weight: 400;
  line-height: 1.375rem;
  color: ${g("--privy-color-foreground-2")};
  overflow-wrap: anywhere;

  && :is(p, ul, ol, table, div, section) {
    margin: 0;
  }

  && :is(h1, h2, h3, h4, h5, h6) {
    margin: 0;
    font-size: 0.875rem;
    font-weight: 600;
    line-height: 1.375rem;
    color: ${g("--privy-color-foreground")};
  }

  && :is(ul, ol) {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    padding-left: 1.25rem;
  }

  /* The modal's reset removes list markers, which the agreements' lists need. */
  && ul {
    list-style: disc;
  }

  && ol {
    list-style: decimal;
  }

  /* A link the sanitizer left without a target reads as text, not as a link that does nothing. */
  && a[href] {
    color: ${g("--privy-color-foreground-interactive")};
    text-decoration: underline;
  }

  && table {
    border-collapse: collapse;
    width: 100%;
  }

  && :is(td, th) {
    padding: 0.25rem 0.5rem;
    border: 1px solid ${g("--privy-color-border-default")};
    text-align: left;
    vertical-align: top;
  }
`,fo=["requirements","about-you","contact","address","identification","sourceOfFunds"];const cn=e=>({current:fo.indexOf(e)+1,total:fo.length+1});let ed=[{title:"Name, birth date, and contact details",description:"Your legal name as it appears on your ID, plus your email and phone."},{title:"US residential address",description:"PO boxes are not accepted."},{title:"Social Security number",description:"Used for tax reporting on your dividends."}];const td=({agreements:e,onRetryAgreements:t,readAgreementText:r,onContinue:o,onBack:s,onClose:a})=>{let u=mi();return u.content?i.jsx(Zu,{agreement:u.content,readText:r,onClose:u.close}):i.jsx(B,{showBack:!0,onBack:s,showClose:!0,onClose:a,step:cn("requirements"),icon:ga,title:"What you will need",subtitle:"As a US resident, have these ready. You will enter them in the next few steps.",primaryCta:{label:"Continue",onClick:o},children:i.jsxs(Se,{children:[i.jsx(ln,{items:ed.map(c=>({...c,status:"incomplete"}))}),i.jsxs(rd,{children:[i.jsx(We,{children:"Your details are encrypted and shared only with WisdomTree and Stripe."}),e.status==="ready"&&e.value.length>0?i.jsx(nd,{"aria-label":"WisdomTree agreements",children:e.value.map(c=>i.jsx("li",{children:i.jsx(ho,{type:"button",onClick:()=>u.show(c),children:c.name})},c.agreement_id))}):null,e.status==="loading"?i.jsx(We,{role:"status",children:"Loading WisdomTree's agreements…"}):null,e.status==="error"?i.jsxs(We,{role:"alert",children:["WisdomTree's agreements could not load."," ",i.jsx(ho,{type:"button",$inline:!0,onClick:t,children:"Try again"})]}):null]})]})})};let rd=h.div`
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  width: 100%;
`,nd=h.ul`
  && {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin: 0;
    padding: 0 0 0.25rem;
    list-style: none;
    /* The step centers its body. The design aligns the agreements with the notice, on the left. */
    text-align: left;
  }
`,ho=h.button`
  && {
    padding: 0;
    border: none;
    background: none;
    font-size: ${({$inline:e})=>e?"inherit":"0.875rem"};
    font-weight: 500;
    line-height: ${({$inline:e})=>e?"inherit":"1.375rem"};
    text-align: left;
    color: ${g("--privy-color-foreground-interactive")};
    cursor: pointer;
  }
`;const go=({reason:e,onClose:t})=>e==="loading"?i.jsx(fi,{onClose:t}):i.jsx(B,{showClose:!1,icon:i.jsx(rn,{}),iconVariant:"logo",title:"Submitting your details",subtitle:"WisdomTree reviews them next. Keep this window open."}),gi=async()=>{let{kyc:e,flowId:t,target:r,kycAgreements:o}=M();if(!o||o.status==="error"){k({kycAgreements:{status:"loading"}},t);try{let{agreements:s}=await e.getAgreements({environment:r.environment});k({kycAgreements:{status:"ready",value:s}},t)}catch(s){console.error("[tMMF] Unable to read the KYC agreements",s),k({kycAgreements:{status:"error",error:ht(s)}},t)}}},od=(e,t)=>{let{kyc:r,target:o}=M();return r.getAgreementText({agreementId:e,environment:o.environment,signal:t})},jt=({id:e,label:t,optional:r,hint:o,error:s,children:a})=>{let u=`${e}-hint`,c=`${e}-error`,f=[o?u:null,s?c:null].filter(Boolean).join(" ");return i.jsxs(id,{children:[i.jsxs(sd,{htmlFor:e,children:[t,r?i.jsx(ad,{children:"(optional)"}):null]}),o?i.jsx(ld,{id:u,children:o}):null,a(f||void 0),s?i.jsx(yi,{id:c,role:"alert",children:s}):null]})},yo=({id:e,value:t,options:r,onChange:o,placeholder:s,hasError:a,describedBy:u})=>i.jsxs(cd,{$hasError:a,children:[i.jsxs(ud,{id:e,value:t,onChange:c=>o(c.target.value),"aria-invalid":a,"aria-describedby":u,children:[s?i.jsx("option",{value:"",disabled:!0,children:s}):null,r.map(c=>i.jsx("option",{value:c.value,children:c.label},c.value))]}),i.jsx(Yr,{size:20,strokeWidth:2,"aria-hidden":"true"})]}),id=h.div`
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  width: 100%;
  text-align: left;
`,sd=h.label`
  && {
    font-size: 0.875rem;
    font-weight: 500;
    line-height: 1.375rem;
    color: ${g("--privy-color-foreground")};
  }
`;let ad=h.span`
  margin-left: 0.125rem;
  font-size: 0.75rem;
  font-weight: 400;
  line-height: 1.125rem;
  color: ${g("--privy-color-foreground-2")};
`;const ld=h.span`
  font-size: 0.875rem;
  font-weight: 400;
  line-height: 1.375rem;
  color: ${g("--privy-color-foreground-2")};
`,or=h.div`
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  box-sizing: border-box;
  height: 2.5rem;
  /* The Figma label block has 2px of bottom padding on top of the 4px field gap. */
  margin-top: 0.125rem;
  padding: 0 0.75rem;
  border: 1px solid
    ${({$hasError:e})=>g(e?"--privy-color-border-error":"--privy-color-border-default")};
  /* Figma draws tMMF inputs with a 4px radius. No theme token has this value. */
  border-radius: 4px;
  background: ${g("--privy-color-background")};

  &:focus-within {
    border-color: ${({$hasError:e})=>g(e?"--privy-color-border-error":"--privy-color-border-focus")};
  }

  > svg {
    flex-shrink: 0;
    color: ${g("--privy-color-icon-muted")};
    pointer-events: none;
  }
`;let cd=h(or)`
  border-radius: ${g("--privy-border-radius-sm")};
  box-shadow: 0 1px 3px ${g("--privy-color-shadow-elevation")};
`;const un=h.input`
  && {
    flex: 1;
    min-width: 0;
    padding: 0;
    border: none;
    outline: none;
    box-shadow: none;
    background: transparent;
    font-size: 1rem;
    font-weight: 400;
    line-height: 1.5rem;
    color: ${g("--privy-color-foreground")};
  }

  &&::placeholder {
    color: ${g("--privy-color-foreground-3")};
  }

  /* The box shows focus with its border, so the input drops the global focus ring. */
  &&:focus,
  &&:focus-visible {
    outline: none;
    box-shadow: none;
  }
`;let ud=h.select`
  && {
    flex: 1;
    min-width: 0;
    height: 100%;
    padding: 0;
    border: none;
    outline: none;
    box-shadow: none;
    background: transparent;
    font-size: 0.875rem;
    line-height: 1.375rem;
    color: ${g("--privy-color-foreground")};
    appearance: none;
    cursor: pointer;
  }

  &&:focus,
  &&:focus-visible {
    outline: none;
    box-shadow: none;
  }
`;const yi=h.span`
  font-size: 0.875rem;
  font-weight: 400;
  line-height: 1.375rem;
  color: ${g("--privy-color-error")};
`,dd=[{code:"AL",name:"Alabama"},{code:"AK",name:"Alaska"},{code:"AS",name:"American Samoa"},{code:"AZ",name:"Arizona"},{code:"AR",name:"Arkansas"},{code:"CA",name:"California"},{code:"CO",name:"Colorado"},{code:"CT",name:"Connecticut"},{code:"DE",name:"Delaware"},{code:"DC",name:"District of Columbia"},{code:"FL",name:"Florida"},{code:"GA",name:"Georgia"},{code:"GU",name:"Guam"},{code:"HI",name:"Hawaii"},{code:"ID",name:"Idaho"},{code:"IL",name:"Illinois"},{code:"IN",name:"Indiana"},{code:"IA",name:"Iowa"},{code:"KS",name:"Kansas"},{code:"KY",name:"Kentucky"},{code:"LA",name:"Louisiana"},{code:"ME",name:"Maine"},{code:"MD",name:"Maryland"},{code:"MA",name:"Massachusetts"},{code:"MI",name:"Michigan"},{code:"MN",name:"Minnesota"},{code:"MS",name:"Mississippi"},{code:"MO",name:"Missouri"},{code:"MT",name:"Montana"},{code:"NE",name:"Nebraska"},{code:"NV",name:"Nevada"},{code:"NH",name:"New Hampshire"},{code:"NJ",name:"New Jersey"},{code:"NM",name:"New Mexico"},{code:"NY",name:"New York"},{code:"NC",name:"North Carolina"},{code:"ND",name:"North Dakota"},{code:"MP",name:"Northern Mariana Islands"},{code:"OH",name:"Ohio"},{code:"OK",name:"Oklahoma"},{code:"OR",name:"Oregon"},{code:"PA",name:"Pennsylvania"},{code:"PR",name:"Puerto Rico"},{code:"RI",name:"Rhode Island"},{code:"SC",name:"South Carolina"},{code:"SD",name:"South Dakota"},{code:"TN",name:"Tennessee"},{code:"TX",name:"Texas"},{code:"UM",name:"United States Minor Outlying Islands"},{code:"UT",name:"Utah"},{code:"VT",name:"Vermont"},{code:"VI",name:"Virgin Islands, U.S."},{code:"VA",name:"Virginia"},{code:"WA",name:"Washington"},{code:"WV",name:"West Virginia"},{code:"WI",name:"Wisconsin"},{code:"WY",name:"Wyoming"}],pd=({page:e,draft:t,errors:r,onChange:o,onContinue:s,onBack:a,onClose:u})=>{let c=gd[e],f=A=>r[A],v=E.useRef(!1);E.useEffect(()=>{if(!v.current)return;v.current=!1;let A=Jt(e).find(I=>r[I]);A&&document.getElementById(Ie(A))?.focus()},[r,e]);let y=()=>{v.current=!0,s()},b=(A,I,O={})=>i.jsx(md,{field:A,label:I,value:String(t[A]),error:f(A),onChange:V=>o({[A]:V}),...O},A),j=(A,I,O)=>i.jsx(jt,{id:Ie(A),label:I,hint:O.hint,error:f(A),children:V=>i.jsx(yo,{id:Ie(A),value:String(t[A]),options:O.options,onChange:de=>o({[A]:de}),placeholder:O.placeholder??"Select",hasError:!!f(A),describedBy:V})},A),Z=(()=>{switch(e){case"about-you":return[b("firstName","First name",{autoComplete:"given-name"}),b("lastName","Last name",{autoComplete:"family-name"}),b("dateOfBirth","Date of birth",{hint:"MM/DD/YYYY. You must be 18 or older.",placeholder:"MM/DD/YYYY",inputMode:"numeric",format:hl})];case"contact":return[b("email","Email",{type:"email",autoComplete:"email",inputMode:"email"}),i.jsx(fd,{country:t.phoneCountry,number:t.phoneNumber,error:f("phoneNumber"),onChange:o},"phoneNumber")];case"address":return[i.jsx(jt,{id:Ie("country"),label:"Country",children:()=>i.jsx(yo,{id:Ie("country"),value:"US",options:[{value:"US",label:"United States"}],onChange:()=>{},hasError:!1})},"country"),b("streetLine1","Street address",{autoComplete:"address-line1"}),b("streetLine2","Street address line 2",{optional:!0,autoComplete:"address-line2"}),b("city","City",{autoComplete:"address-level2"}),j("subdivision","State or territory",{options:dd.map(A=>({value:A.code,label:A.name}))}),b("postalCode","Postal code",{autoComplete:"postal-code"})];case"identification":return[b("idNumber","Social Security number",{hint:"Encrypted and shared only with WisdomTree.",inputMode:"numeric",secret:!0,format:A=>A.replace(/\D/g,"").slice(0,9),display:bd})];default:return[]}})();return i.jsx(B,{showBack:!0,onBack:a,showClose:!0,onClose:u,step:cn(e),icon:c.icon,title:c.title,subtitle:c.subtitle,primaryCta:{label:"Continue",onClick:y},children:i.jsxs(vd,{noValidate:!0,onSubmit:A=>{A.preventDefault(),y()},children:[Z,i.jsx(Td,{type:"submit",tabIndex:-1,"aria-hidden":"true"})]})})};let md=({field:e,label:t,value:r,error:o,onChange:s,hint:a,optional:u,placeholder:c,type:f="text",inputMode:v="text",autoComplete:y="off",secret:b,format:j,display:Z})=>{let[A,I]=E.useState(!1),O=Z?Z(r):r;return i.jsx(jt,{id:Ie(e),label:t,optional:u,hint:a,error:o,children:V=>i.jsx(or,{$hasError:!!o,children:i.jsx(un,{id:Ie(e),type:f,inputMode:v,autoComplete:b?"off":y,placeholder:c,value:b&&!A?yd(O):O,onChange:de=>s(j?j(de.target.value):de.target.value),onFocus:()=>I(!0),onBlur:()=>I(!1),"aria-invalid":!!o,"aria-describedby":V})})})},fd=({country:e,number:t,error:r,onChange:o})=>i.jsx(jt,{id:Ie("phoneNumber"),label:"Phone number",error:r,children:s=>i.jsxs(or,{$hasError:!!r,children:[i.jsxs(xd,{children:[i.jsx(wd,{"aria-hidden":"true",children:e}),i.jsx(Yr,{size:20,strokeWidth:2,"aria-hidden":"true"}),i.jsx(Xs,{"aria-label":"Phone country code",value:e,onChange:a=>{let u=ks.find(({code:c})=>c===a.target.value);u&&o({phoneCountry:u.code})}})]}),i.jsxs(_d,{children:[i.jsx(Cd,{"aria-hidden":"true",children:`+${$s(e)} `}),i.jsx(un,{id:Ie("phoneNumber"),type:"tel",inputMode:"tel",autoComplete:"tel-national",value:t,onChange:a=>o({phoneNumber:hd({value:a.target.value,number:t,country:e})}),"aria-invalid":!!r,"aria-describedby":s})]})]})}),hd=({value:e,number:t,country:r})=>e.replace(/\D/g,"")===t.replace(/\D/g,"")?e:xo(r).input(e),gd={"about-you":{icon:Bs,title:"Tell us about yourself",subtitle:"Enter your name exactly as it appears on your government ID."},contact:{icon:ea,title:"How can WisdomTree reach you?",subtitle:"WisdomTree requires these to open your account and may use them to contact you about it."},address:{icon:ba,title:"What is your home address?",subtitle:"Use the address where you live. PO boxes are not accepted."},identification:{icon:Ca,title:"What is your Social Security number?",subtitle:"WisdomTree uses this to verify your identity and report your dividends to the IRS."}},Ie=e=>`tmmf-kyc-${e}`,yd=e=>e.replace(/\w(?=(?:\W*\w){4})/g,"•"),bd=e=>[e.slice(0,3),e.slice(3,5),e.slice(5,9)].filter(Boolean).join("-"),vd=h.form`
  display: flex;
  flex-direction: column;
  gap: 1rem;
  width: 100%;
`,Td=h.button`
  display: none;
`,xd=h.div`
  position: relative;
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 0.25rem;

  > svg {
    flex-shrink: 0;
    color: ${g("--privy-color-icon-muted")};
    pointer-events: none;
  }

  && > select {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    appearance: none;
    cursor: pointer;
  }
`,wd=h.span`
  font-size: 1rem;
  line-height: 1.5rem;
  color: ${g("--privy-color-foreground")};
`,_d=h.div`
  display: flex;
  flex: 1;
  align-items: center;
  min-width: 0;
`,Cd=h.span`
  flex-shrink: 0;
  /* Keeps the trailing space, which separates the calling code from the number. */
  white-space: pre;
  font-size: 1rem;
  line-height: 1.5rem;
  color: ${g("--privy-color-foreground")};
`;const Ad=({name:e,value:t,checked:r,onSelect:o,title:s})=>i.jsxs(Ed,{$state:r?"checked":"unchecked",children:[i.jsx(Dd,{type:"radio",name:e,value:t,checked:r,onChange:o}),i.jsx(jd,{children:s})]}),Sd=h.div.attrs({role:"radiogroup"})`
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  width: 100%;
`;let kd={checked:Pn`
    border-color: ${g("--privy-color-border-interactive")};
    background-color: ${g("--privy-color-info-bg")};
    color: ${g("--privy-color-foreground-interactive")};
  `,unchecked:Pn`
    border-color: ${g("--privy-color-border-default")};
    background-color: ${g("--privy-color-background")};
    color: ${g("--privy-color-foreground")};
  `},$d={checked:g("--privy-color-info-bg-hover"),unchecked:g("--privy-color-background-hover")},Ed=h.label`
  && {
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    width: 100%;
    min-height: 3.5rem;
    padding: 0 1rem;
    border: 1px solid;
    border-radius: ${g("--privy-border-radius-xs")};
    cursor: pointer;
    transition:
      background-color 200ms ease,
      border-color 200ms ease;
    ${({$state:e})=>kd[e]}
  }

  &:hover {
    background-color: ${({$state:e})=>$d[e]};
  }

  &:has(input:focus-visible) {
    box-shadow: ${g("--privy-shadow-focus-ring")};
  }
`,Dd=h.input`
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
`,jd=h.span`
  font-size: 1rem;
  font-weight: 500;
  line-height: 1.5rem;
  text-align: center;
`,bo="Where does your money come from?";const Nd=({sourceOfFunds:e,error:t,onSelect:r,onContinue:o,onBack:s,onClose:a})=>i.jsx(B,{showBack:!0,onBack:s,showClose:!0,onClose:a,step:cn("sourceOfFunds"),icon:Qs,title:bo,subtitle:"Choose the main source. WisdomTree uses this to meet anti-money laundering rules.",primaryCta:{label:"Continue",onClick:o},children:i.jsxs(Se,{children:[i.jsx(Sd,{"aria-label":bo,children:ul.map(u=>i.jsx(Ad,{name:"tmmf-source-of-funds",value:u.value,checked:e===u.value,onSelect:()=>r(u.value),title:u.label},u.value))}),t?i.jsx(yi,{role:"alert",children:t}):null]})}),Id=({id:e,label:t,hint:r,value:o,onChange:s,suffix:a,decimals:u,error:c,autoFocus:f})=>{let{inputRef:v,displayValue:y,handleChange:b}=Rd({value:o,onChange:s,decimals:u});return i.jsx(jt,{id:e,label:t,hint:r,error:c,children:j=>i.jsxs(Pd,{$hasError:!!c,children:[i.jsx(un,{ref:v,id:e,type:"text",inputMode:"decimal",autoComplete:"off",placeholder:"0.00",value:y,onChange:b,autoFocus:f,"aria-invalid":!!c,"aria-describedby":j}),i.jsx(Ud,{"aria-hidden":"true",children:a})]})})};let Rd=({value:e,onChange:t,decimals:r})=>{let o=E.useRef(null),s=E.useRef(null),a=Od(e);return E.useLayoutEffect(()=>{let u=o.current,c=s.current;if(s.current=null,!u||c===null||u.ownerDocument.activeElement!==u)return;let f=Md(a,c);u.setSelectionRange(f,f)}),{inputRef:o,displayValue:a,handleChange:u=>{let{value:c,selectionStart:f}=u.target;s.current=Ld(c.slice(0,f??c.length)),t(Zs(c,r))}}};const Od=e=>{let[t="",...r]=e.split("."),o=t.replace(/\B(?=(\d{3})+(?!\d))/g,",");return r.length>0?`${o}.${r.join("")}`:o};let Ld=e=>e.replace(/[^\d.]/g,"").length,Md=(e,t)=>{let r=0;for(let o=0;o<e.length;o++){if(r===t)return o;/[\d.]/.test(e.charAt(o))&&r++}return e.length},Pd=h(or)`
  gap: 1.5rem;
  padding-right: 0.5rem;
`,Ud=h.span`
  flex-shrink: 0;
  font-size: 1rem;
  font-weight: 400;
  line-height: 1.5rem;
  color: ${g("--privy-color-foreground")};
`;const bi=({fee:e,asset:t,estimate:r,onInfo:o})=>{let s=e.value??(r===null?R:`${pe(r)} ${t}`);return i.jsx(J,{label:e.label,value:e.positive?i.jsx(Fd,{children:s}):s,onInfo:o,infoLabel:`About ${e.info.title}`})};let Fd=h.span`
  color: ${g("--privy-color-success-dark")};
`;const vi=({paidTo:e,onInfo:t})=>i.jsxs(zd,{children:[i.jsx(Wd,{children:e.label}),i.jsx(Bd,{type:"button","aria-label":`About ${e.label}`,onClick:()=>t(e.info),children:i.jsx(Br,{size:16,strokeWidth:1.5,absoluteStrokeWidth:!0,"aria-hidden":"true"})})]});let zd=h.div`
  display: flex;
  align-items: center;
  gap: 0.375rem;
`,Wd=h.span`
  && {
    font-size: 0.875rem;
    font-weight: 500;
    line-height: 1.375rem;
    color: ${g("--privy-color-foreground-2")};
    text-align: left;
  }
`,Bd=h.button`
  && {
    display: flex;
    flex-shrink: 0;
    margin: 0;
    padding: 0;
    border: none;
    border-radius: ${g("--privy-border-radius-full")};
    background: none;
    color: ${g("--privy-color-icon-muted")};
    cursor: pointer;
  }

  &&:hover {
    color: ${g("--privy-color-icon-muted-hover")};
  }

  &&:focus-visible {
    box-shadow: ${g("--privy-shadow-focus-ring")};
  }
`;const Yd=({copy:e,side:t,orderType:r,amount:o,available:s,navUsd:a,tradeTerms:u,minimumAmount:c,onAmountChange:f,onOrderTypeChange:v,onReview:y,onRetryBalance:b,onBack:j,onClose:Z})=>{let{infoSheet:A,showInfo:I}=an();if(A)return A;let{fee:O}=e,V=Pa({amount:o,available:s,asset:e.sendAsset,minimum:c}),de=s.status==="ready"?Eo(s.value):R,ee=s.status==="error",te=Ro({tradeTerms:u,side:t,orderType:r}),Q=jo({side:t,orderType:r,amount:o,navUsd:a,terms:te});return i.jsx(B,{showBack:!0,onBack:j,showClose:!0,onClose:Z,icon:e.icon,title:e.amount.title,subtitle:e.amount.subtitle,primaryCta:ee?{label:"Try again",onClick:b}:{label:e.amount.cta,onClick:y,disabled:!Do({amount:o,available:s,minimum:c})},children:i.jsxs(Se,{children:[i.jsx(Id,{id:"tmmf-trade-amount",label:"Amount",hint:`Balance: ${de} ${e.sendAsset}`,value:o,onChange:f,suffix:e.sendAsset,decimals:Ma,error:V,autoFocus:!0}),ee?i.jsx(Ks,{role:"alert",children:"We could not read your balance. Try again."}):null,i.jsxs(gt,{children:[O?i.jsx(bi,{fee:O,asset:e.receiveAsset,estimate:No({side:t,orderType:r,amount:o,navUsd:a,terms:te}),onInfo:()=>I(O.info)}):null,i.jsx(J,{label:"You receive",value:Q===null?R:`${pe(Q)} ${e.receiveAsset}`,onInfo:()=>I(e.info.receive)})]}),i.jsxs(Hd,{children:[i.jsxs(Gd,{children:[i.jsx(Vd,{children:e.amount.instantLabel}),i.jsx(qd,{children:e.amount.instantDescription})]}),i.jsx(Sa,{checked:r==="secondary",onChange:ge=>v(ge?"secondary":"primary"),"aria-label":e.amount.instantLabel})]}),i.jsx(vi,{paidTo:e.paidTo,onInfo:I}),i.jsx(nn,{collapsible:e.collapsibleDisclosures})]})})};let Hd=h.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.25rem 0;
  text-align: left;
`,Gd=h.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 0.125rem;
  min-width: 0;
`,Vd=h.span`
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.375rem;
  color: ${g("--privy-color-foreground")};
`,qd=h.span`
  font-size: 0.75rem;
  font-weight: 400;
  line-height: 1.125rem;
  color: ${g("--privy-color-foreground-2")};
`;const Xd=({copy:e,side:t,orderType:r,amount:o,navUsd:s,tradeTerms:a,navDate:u,onConfirm:c,onBack:f,onClose:v})=>{let{infoSheet:y,showInfo:b}=an();if(y)return y;let{fee:j}=e,Z=pe(o),A=e.info.send,I=Ro({tradeTerms:a,side:t,orderType:r}),O=jo({side:t,orderType:r,amount:o,navUsd:s,terms:I});return i.jsx(B,{showBack:!0,onBack:f,showClose:!0,onClose:v,icon:_o,title:e.confirm.title,subtitle:e.confirm.subtitle,primaryCta:{label:e.confirm.cta,onClick:c},children:i.jsxs(Se,{children:[i.jsxs(gt,{children:[i.jsx(J,{label:e.confirm.sendLabel,value:`${Z} ${e.sendAsset}`,onInfo:A?()=>b(A(Z)):void 0}),i.jsx(J,{label:"NAV per share",value:s?ft(s):R,onInfo:()=>b(e.info.nav(u))}),j?i.jsx(bi,{fee:j,asset:e.receiveAsset,estimate:No({side:t,orderType:r,amount:o,navUsd:s,terms:I}),onInfo:()=>b(j.info)}):null,i.jsx(J,{label:"Settles",value:e.confirm.settles,onInfo:()=>b(e.info.settles)}),i.jsx(J,{label:"You receive",value:O===null?R:`${pe(O)} ${e.receiveAsset}`,onInfo:()=>b(e.info.receive)})]}),i.jsx(We,{$align:t==="buy"&&r==="primary"?"center":"left",children:e.confirm.disclosure}),e.confirm.showPaidTo?i.jsx(vi,{paidTo:e.paidTo,onInfo:b}):null,i.jsx(nn,{confirmButtonLabel:e.confirm.cta,collapsible:e.collapsibleDisclosures})]})})},Ti=({copy:e,orderFailed:t,onRetry:r,onClose:o})=>{let s=t?e.error.failed:e.error.notPlaced;return i.jsx(B,{showClose:!0,onClose:o,icon:rr,iconVariant:"error",title:s.title,subtitle:s.subtitle,primaryCta:{label:"Try again",onClick:r},secondaryCta:{label:"Close",onClick:o}})},xi=({copy:e,navUsd:t,amount:r,order:o,heading:s,onBack:a,onDone:u,onClose:c})=>{let f=nr(o,{navUsd:t}),v=f.received??f.expectedDelivery,y=v?pe(v):null;return i.jsx(B,{showBack:!!a,onBack:a,showClose:!0,onClose:c,icon:e.icon,title:s?.title??e.pending.title,subtitle:s?.subtitle??e.pending.subtitle,primaryCta:{label:"Done",onClick:u},children:i.jsx(ln,{items:[{title:e.pending.sentTitle,description:e.pending.sentDescription(r?pe(r):R),status:f.sent?"complete":"incomplete"},{title:e.pending.settleTitle,description:e.pending.settleDescription,status:f.settled?"complete":"incomplete"},{title:e.pending.deliveredTitle,description:e.pending.deliveredDescription(y),status:f.delivered?"complete":"incomplete"}]})})},Kd=({copy:e})=>i.jsx(B,{showClose:!1,icon:i.jsx(rn,{}),iconVariant:"logo",title:e.submitting.title,subtitle:e.submitting.subtitle}),wi=({copy:e,amount:t,order:r,apy:o,available:s,onViewBalance:a,onDone:u})=>{let{infoSheet:c,showInfo:f}=an();if(c)return c;let{received:v}=nr(r),y=v?pe(v):null;return i.jsx(B,{showClose:!0,onClose:u,icon:Co,iconVariant:"success",title:e.success.title,subtitle:e.success.subtitle({sent:pe(t),received:y}),primaryCta:a?{label:"View balance",onClick:a}:{label:"Done",onClick:u},secondaryCta:a?{label:"Done",onClick:u}:void 0,children:i.jsxs(Se,{children:[i.jsxs(gt,{children:[i.jsx(J,{label:e.success.sentLabel,value:`${pe(t)} ${e.sendAsset}`}),i.jsx(J,{label:e.success.receivedLabel,value:y?`${y} ${e.receiveAsset}`:R}),e.success.lastRow==="apy"?i.jsx(J,{label:"Current APY",value:o??R,onInfo:()=>f(e.info.apy)}):i.jsx(J,{label:"Remaining balance",value:s.status==="ready"?`${pe(za(s.value,t))} ${e.sendAsset}`:R})]}),i.jsx(nn,{collapsible:e.collapsibleDisclosures})]})})};let Zd=()=>{},Ir=0,Jd=e=>({email:e?.email?.address??e?.google?.email??e?.apple?.email,phone:e?.phone?.number}),tr=e=>Vr(e?.seven_day_effective_yield),Qd=({state:e,target:t,signUpProgress:r,trade:o,balance:s,fundDetails:a,kycDraft:u,kycAgreements:c,kycContact:f,appName:v,onClose:y})=>Kr(e)?i.jsx(tp,{state:e,fund:t.fund,trade:o,fundDetails:a,onBackToBalance:s?Zt:void 0,onClose:y}):np(e)?i.jsx(rp,{state:e,fund:t.fund,balance:s??{status:"loading"},fundDetails:a,onBackToBalance:s?Zt:void 0,onClose:y}):i.jsx(ep,{state:e,signUpProgress:r,fundDetails:a,kycDraft:u,kycAgreements:c,kycContact:f,appName:v,onClose:y}),ep=({state:e,signUpProgress:t,fundDetails:r,kycDraft:o,kycAgreements:s,kycContact:a,appName:u,onClose:c})=>{let f=i.jsx(td,{agreements:s,onRetryAgreements:()=>{gi()},readAgreementText:od,onContinue:()=>Tl(a),onBack:Tr,onClose:c});switch(e.step){case"sign-up-intro":return i.jsx(Vu,{apy:tr(r),sevenDayApy:Vr(r?.seven_day_yield),onContinue:bl,onClose:c});case"sign-up-requirements":return f;case"sign-up-form":return o?i.jsx(pd,{page:e.page,draft:o,errors:e.errors,onChange:zo,onContinue:()=>xl(),onBack:Tr,onClose:c}):f;case"sign-up-source-of-funds":return i.jsx(Nd,{sourceOfFunds:o?.sourceOfFunds??null,error:e.error,onSelect:wl,onContinue:()=>Al(),onBack:Tr,onClose:c});case"sign-up-in-review":return i.jsx(Gu,{appName:u,progress:t,onDone:c});case"sign-up-approved":return i.jsx(Ru,{apy:tr(r),onBuy:()=>qt("buy"),onClose:c});case"sign-up-not-approved":return i.jsx(Xu,{reasons:e.reasons,onClose:c});case"sign-up-action-required":return i.jsx(Iu,{onClose:c});case"sign-up-loading":return i.jsx(go,{reason:"loading",onClose:c});case"sign-up-submitting":return i.jsx(go,{reason:"submitting",onClose:c});case"sign-up-error":return i.jsx(Ou,{failed:e.retry,error:e.error,onRetry:$l,onEditDetails:e.retry==="submit"?Sl:void 0,onClose:c});default:return null}},tp=({state:e,fund:t,trade:r,fundDetails:o,onBackToBalance:s,onClose:a})=>{let u=Qo({side:e.side,orderType:e.orderType,fund:t,fundDetails:o,order:"order"in e?e.order:null});switch(e.step){case"trade-amount":return i.jsx(Yd,{copy:u,side:e.side,orderType:e.orderType,amount:e.amount,available:r.available,navUsd:o?.nav_usd??null,tradeTerms:o?.trade_terms??null,minimumAmount:$o({side:e.side,fundDetails:o}),onAmountChange:Ha,onOrderTypeChange:Ba,onReview:Ga,onRetryBalance:Ya,onBack:s??a,onClose:a});case"trade-confirm":return i.jsx(Xd,{copy:u,side:e.side,orderType:e.orderType,amount:e.amount,navUsd:o?.nav_usd??null,tradeTerms:o?.trade_terms??null,navDate:o?.nav_date??null,onConfirm:()=>{Va()},onBack:Ka,onClose:a});case"trade-submitting":return i.jsx(Kd,{copy:u});case"trade-pending":return i.jsx(xi,{copy:u,navUsd:o?.nav_usd??null,amount:e.amount,order:e.order,onDone:a,onClose:a});case"trade-success":return i.jsx(wi,{copy:u,amount:e.amount,order:e.order,apy:tr(o),available:r.available,onViewBalance:el,onDone:a});case"trade-error":return i.jsx(Ti,{copy:u,orderFailed:e.error instanceof Lo&&e.error.order.status==="failed",onRetry:Xa,onClose:a});default:return null}},rp=({state:e,fund:t,balance:r,fundDetails:o,onBackToBalance:s,onClose:a})=>{switch(e.step){case"balance":return i.jsx(Tu,{balance:r,fund:t,sevenDayYield:o?.seven_day_yield??null,distributionSchedule:o?.distribution_schedule??null,onBuy:()=>qt("buy"),onSell:()=>qt("sell"),onShowDividends:tl,onCheckStatus:u=>{rl(u)},onRetry:()=>{Mo()},onClose:a});case"balance-dividends":return i.jsx(Du,{position:r.status==="ready"?r.value:null,fund:t,sevenDayYield:o?.seven_day_yield??null,distributionSchedule:o?.distribution_schedule??null,onDone:Zt,onBack:Zt,onClose:a});case"order-status":{let{order:u}=e,c=oi(u,t),f=u.requested.amount;return u.status==="succeeded"?i.jsx(wi,{copy:c,amount:f,order:u,apy:tr(o),available:{status:"loading"},onViewBalance:s,onDone:s??a}):u.status==="rejected"||u.status==="failed"?i.jsx(Ti,{copy:c,orderFailed:u.status==="failed",onRetry:()=>qt(u.type==="tmmf_deposit"?"buy":"sell"),onClose:a}):i.jsx(xi,{copy:c,navUsd:o?.nav_usd??null,amount:f,order:u,heading:{title:c.status.title,subtitle:c.status.subtitle(Ss({unixSeconds:Date.parse(u.created_at)/1e3}))},onBack:s,onDone:s??a,onClose:a})}default:return null}},np=e=>e.step==="balance"||e.step==="balance-dividends"||e.step==="order-status";var _p={component:()=>{let{onUserCloseViaDialogOrKeybindRef:e}=_s(),t=ke(),r=Cs(),{user:o}=As(),s=t?.close,a=E.useRef(t?.flowId);a.current=t?.flowId;let u=!(t&&(v=t.state,v.step==="trade-submitting"||v.step==="sign-up-submitting")),c=E.useRef(null),f=E.useCallback(I=>{c.current=I},[]);var v;E.useEffect(()=>{e.current=s?u?()=>c.current?c.current():s?.():Zd:null},[e,s,u]),E.useEffect(()=>(Ir+=1,()=>{Ir-=1;let I=a.current;setTimeout(()=>{let O=ke.getState();Ir===0&&O&&O.flowId===I&&O.close()},0)}),[]);let y=t?.state.step,b=t?.state.step==="sign-up-form"?t.state.page:null;E.useEffect(()=>{let I=document.getElementById("privy-modal-content");I&&(I.scrollTop=0)},[t?.flowId,y,b]);let j=t?.flowId,Z=t?.state.step==="sign-up-in-review";E.useEffect(()=>{if(!Z)return;let I=new AbortController;return El(I.signal),()=>I.abort()},[j,Z]);let A=!!t&&Jr(t.state)&&Zr(t.state,t.kycDraft).step==="sign-up-requirements";return E.useEffect(()=>{A&&gi()},[j,A]),t?t.fundLoading||t.state.step==="trade-amount"&&t.trade.available.status==="loading"?i.jsx(fi,{onClose:t.close}):i.jsx(pi.Provider,{value:f,children:i.jsx(Qd,{state:t.state,target:t.target,signUpProgress:t.signUpProgress,trade:t.trade,balance:t.balance,fundDetails:t.fundDetails,kycDraft:t.kycDraft,kycAgreements:t.kycAgreements??{status:"loading"},kycContact:Jd(o),appName:r.name,onClose:t.close})}):null}};export{_p as default};
