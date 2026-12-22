import{d9 as U,da as A,d1 as O,d3 as r,e9 as $,dG as E,e_ as w,e$ as _,d6 as t,dy as I,dX as z,fJ as k,d7 as u,ci as q,cf as F,fK as P}from"./login-lqS3uW46.js";import{h as J}from"./CopyToClipboard-i_OQSBJr-B22EG63J.js";import{d as V}from"./Layouts-CaU-iybi-XV-1z2L5.js";import{a as G,i as H}from"./JsonTree-BHzNC-ic-7kUHrxAg.js";import{a as K}from"./ScreenLayout-KqUZAt8c-VNUh5uE8.js";import{c as Q}from"./createLucideIcon-BqPfpou8.js";import"./ModalHeader-DKqCtraU-DIk4kkB_.js";import"./Screen-BOFfbWHK-BlN7U9HT.js";import"./index-CWARkn2w-DrIm_foC.js";const W=[["path",{d:"M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7",key:"1m0v6g"}],["path",{d:"M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z",key:"ohrbg2"}]],X=Q("square-pen",W),B=u.img`
  && {
    height: ${e=>e.size==="sm"?"65px":"140px"};
    width: ${e=>e.size==="sm"?"65px":"140px"};
    border-radius: 16px;
    margin-bottom: 12px;
  }
`;let Y=e=>{if(!q(e))return e;try{let s=F(e);return s.includes("�")?e:s}catch{return e}},Z=e=>{try{let s=P.decode(e),i=new TextDecoder().decode(s);return i.includes("�")?e:i}catch{return e}},ee=e=>{let{types:s,primaryType:i,...l}=e.typedData;return t.jsxs(t.Fragment,{children:[t.jsx(ie,{data:l}),t.jsx(J,{text:(n=e.typedData,JSON.stringify(n,null,2)),itemName:"full payload to clipboard"})," "]});var n};const te=({method:e,messageData:s,copy:i,iconUrl:l,isLoading:n,success:p,walletProxyIsLoading:g,errorMessage:m,isCancellable:x,onSign:c,onCancel:y,onClose:d})=>t.jsx(K,{title:i.title,subtitle:i.description,showClose:!0,onClose:d,icon:X,iconVariant:"subtle",helpText:m?t.jsx(se,{children:m}):void 0,primaryCta:{label:i.buttonText,onClick:c,disabled:n||p||g,loading:n},secondaryCta:x?{label:"Not now",onClick:y,disabled:n||p||g}:void 0,watermark:!0,children:t.jsxs(V,{children:[l?t.jsx(B,{style:{alignSelf:"center"},size:"sm",src:l,alt:"app image"}):null,t.jsxs(ae,{children:[e==="personal_sign"&&t.jsx(T,{children:Y(s)}),e==="eth_signTypedData_v4"&&t.jsx(ee,{typedData:s}),e==="solana_signMessage"&&t.jsx(T,{children:Z(s)})]})]})}),me={component:()=>{let{authenticated:e}=U(),{initializeWalletProxy:s,closePrivyModal:i}=A(),{navigate:l,data:n,onUserCloseViaDialogOrKeybindRef:p}=O(),[g,m]=r.useState(!0),[x,c]=r.useState(""),[y,d]=r.useState(),[f,b]=r.useState(null),[R,S]=r.useState(!1);r.useEffect(()=>{e||l("LandingScreen")},[e]),r.useEffect(()=>{s($).then(a=>{m(!1),a||(c("An error has occurred, please try again."),d(new E(new w(x,_.E32603_DEFAULT_INTERNAL_ERROR.eipCode))))})},[]);let{method:j,data:v,confirmAndSign:D,onSuccess:L,onFailure:N,uiOptions:o}=n.signMessage,M={title:o?.title||"Sign message",description:o?.description||"Signing this message will not cost you any fees.",buttonText:o?.buttonText||"Sign and continue"},h=a=>{a?L(a):N(y||new E(new w("The user rejected the request.",_.E4001_USER_REJECTED_REQUEST.eipCode))),i({shouldCallAuthOnSuccess:!1}),setTimeout(()=>{b(null),c(""),d(void 0)},200)};return p.current=()=>{h(f)},t.jsx(te,{method:j,messageData:v,copy:M,iconUrl:o?.iconUrl&&typeof o.iconUrl=="string"?o.iconUrl:void 0,isLoading:R,success:f!==null,walletProxyIsLoading:g,errorMessage:x,isCancellable:o?.isCancellable,onSign:async()=>{S(!0),c("");try{let a=await D();b(a),S(!1),setTimeout(()=>{h(a)},I)}catch(a){console.error(a);let C=a instanceof z&&a.code===k.MISSING_MFA_ENROLLMENT?a.message:"An error has occurred, please try again.";c(C),d(new E(new w(C,_.E32603_DEFAULT_INTERNAL_ERROR.eipCode))),S(!1)}},onCancel:()=>h(null),onClose:()=>h(f)})}};let ae=u.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 16px;
`,se=u.p`
  && {
    margin: 0;
    width: 100%;
    text-align: center;
    color: var(--privy-color-error-dark);
    font-size: 14px;
    line-height: 22px;
  }
`,ie=u(G)`
  margin-top: 0;
`,T=u(H)`
  margin-top: 0;
`;export{me as SignRequestScreen,te as SignRequestView,me as default};
