import{d9 as V,d1 as $,d3 as m,fE as z,dT as U,d6 as t,dA as M,d7 as j}from"./login-lqS3uW46.js";import{h as H}from"./CopyableText-CQapvaMr-D3CaOwrB.js";import{H as R,e as O,M as Y,d as q}from"./SelectSourceAsset-0U2W8FmN-DmM5wz2d.js";import{a as C}from"./ScreenLayout-KqUZAt8c-VNUh5uE8.js";import{t as K}from"./InfoBanner-Cb3p1z12-BnesXZZg.js";import{c as N}from"./createLucideIcon-BqPfpou8.js";import{H as X}from"./hourglass-BMFX3tkA.js";import{C as Z}from"./check-D5A0kMv8.js";import{C as B}from"./circle-x-CKOLPZfb.js";import"./copy-ChasfiSY.js";import"./sanitize-amount-input-DE8xlD-I-BIlzqZA5.js";import"./chevron-down-D6gwooTQ.js";import"./ModalHeader-DKqCtraU-DIk4kkB_.js";import"./Screen-BOFfbWHK-BlN7U9HT.js";import"./index-CWARkn2w-DrIm_foC.js";const G=[["path",{d:"m16 11 2 2 4-4",key:"9rsbq5"}],["path",{d:"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",key:"1yyitq"}],["circle",{cx:"9",cy:"7",r:"4",key:"nufk8"}]],J=N("user-check",G),Q=e=>{try{return e.location.origin}catch{return}},ee=({data:e,onClose:a})=>t.jsx(C,{showClose:!0,onClose:a,title:"Initiate bank transfer",subtitle:"Use the details below to complete a bank transfer from your bank.",primaryCta:{label:"Done",onClick:a},watermark:!1,footerText:"Exchange rates and fees are set when you authorize and determine the amount you receive. You'll see the applicable rates and fees for your transaction separately",children:t.jsx(te,{children:(q[e.deposit_instructions.asset]||[]).map(([n,h],y)=>{let f=e.deposit_instructions[n];if(!f||Array.isArray(f))return null;let p=n==="asset"?f.toUpperCase():f,i=p.length>100?`${p.slice(0,9)}...${p.slice(-9)}`:p;return t.jsxs(se,{children:[t.jsx(re,{children:h}),t.jsx(H,{value:p,includeChildren:M,children:t.jsx(oe,{children:i})})]},y)})})});let te=j.ol`
  border-color: var(--privy-color-border-default);
  border-width: 1px;
  border-radius: var(--privy-border-radius-mdlg);
  border-style: solid;
  display: flex;
  flex-direction: column;

  && {
    padding: 0 1rem;
  }
`,se=j.li`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 0;

  &:not(:first-of-type) {
    border-top: 1px solid var(--privy-color-border-default);
  }

  & > {
    :nth-child(1) {
      flex-basis: 30%;
    }

    :nth-child(2) {
      flex-basis: 60%;
    }
  }
`,re=j.span`
  color: var(--privy-color-foreground);
  font-kerning: none;
  font-variant-numeric: lining-nums proportional-nums;
  font-feature-settings: 'calt' off;

  /* text-xs/font-regular */
  font-size: 0.75rem;
  font-style: normal;
  font-weight: 400;
  line-height: 1.125rem; /* 150% */

  text-align: left;
  flex-shrink: 0;
`,oe=j.span`
  color: var(--privy-color-foreground);
  font-kerning: none;
  font-feature-settings: 'calt' off;

  /* text-sm/font-medium */
  font-size: 0.875rem;
  font-style: normal;
  font-weight: 500;
  line-height: 1.375rem; /* 157.143% */

  text-align: right;
  word-break: break-all;
`;const ae=({onClose:e})=>t.jsx(C,{showClose:!0,onClose:e,icon:B,iconVariant:"error",title:"Something went wrong",subtitle:"We couldn't complete account setup. This isn't caused by anything you did.",primaryCta:{label:"Close",onClick:e},watermark:!0}),ne=({onClose:e,reason:a})=>{let n=a?a.charAt(0).toLowerCase()+a.slice(1):void 0;return t.jsx(C,{showClose:!0,onClose:e,icon:B,iconVariant:"error",title:"Identity verification failed",subtitle:n?`We can't complete identity verification because ${n}. Please try again or contact support for assistance.`:"We couldn't verify your identity. Please try again or contact support for assistance.",primaryCta:{label:"Close",onClick:e},watermark:!0})},ie=({onClose:e,email:a})=>t.jsx(C,{showClose:!0,onClose:e,icon:X,title:"Identity verification in progress",subtitle:"We're waiting for Persona to approve your identity verification. This usually takes a few minutes, but may take up to 24 hours.",primaryCta:{label:"Done",onClick:e},watermark:!0,children:t.jsxs(K,{theme:"light",children:["You'll receive an email at ",a," once approved with instructions for completing your deposit."]})}),le=({onClose:e,onAcceptTerms:a,isLoading:n})=>t.jsx(C,{showClose:!0,onClose:e,icon:J,title:"Verify your identity to continue",subtitle:"Finish verification with Persona — it takes just a few minutes and requires a government ID.",helpText:t.jsxs(t.Fragment,{children:[`This app uses Bridge to securely connect accounts and move funds. By clicking "Accept," you agree to Bridge's`," ",t.jsx("a",{href:"https://www.bridge.xyz/legal",target:"_blank",rel:"noopener noreferrer",children:"Terms of Service"})," ","and"," ",t.jsx("a",{href:"https://www.bridge.xyz/legal/row-privacy-policy/bridge-building-limited",target:"_blank",rel:"noopener noreferrer",children:"Privacy Policy"}),"."]}),primaryCta:{label:"Accept and continue",onClick:a,loading:n},watermark:!0}),ce=({onClose:e})=>t.jsx(C,{showClose:!0,onClose:e,icon:Z,iconVariant:"success",title:"Identity verified successfully",subtitle:"We've successfully verified your identity. Now initiate a bank transfer to view instructions.",primaryCta:{label:"Initiate bank transfer",onClick:()=>{},loading:!0},watermark:!0}),ue=({opts:e,onClose:a,onBack:n,onEditSourceAsset:h,onSelectAmount:y,isLoading:f})=>t.jsxs(C,{showClose:!0,onClose:a,showBack:!!n,onBack:n,headerTitle:`Buy ${e.destination.asset.toLocaleUpperCase()}`,primaryCta:{label:"Continue",onClick:y,loading:f},watermark:!0,children:[t.jsx(O,{currency:e.source.selectedAsset,inputMode:"decimal",autoFocus:!0}),t.jsx(Y,{selectedAsset:e.source.selectedAsset,onEditSourceAsset:h})]}),de=({onClose:e,onBack:a,onAcceptTerms:n,onSelectAmount:h,onSelectSource:y,onEditSourceAsset:f,opts:p,state:i,email:w,isLoading:k})=>i.status==="select-amount"?t.jsx(ue,{onClose:e,onBack:a,onSelectAmount:h,onEditSourceAsset:f,opts:p,isLoading:k}):i.status==="select-source-asset"?t.jsx(R,{onSelectSource:y,opts:p,isLoading:k}):i.status==="kyc-prompt"?t.jsx(le,{onClose:e,onAcceptTerms:n,opts:p,isLoading:k}):i.status==="kyc-incomplete"?t.jsx(ie,{onClose:e,email:w}):i.status==="kyc-success"?t.jsx(ce,{onClose:e}):i.status==="kyc-error"?t.jsx(ne,{onClose:e,reason:i.reason}):i.status==="account-details"?t.jsx(ee,{onClose:e,data:i.data}):i.status==="create-customer-error"||i.status==="get-customer-error"?t.jsx(ae,{onClose:e}):null;let pe=new Set(["select-amount","select-source-asset","kyc-prompt","kyc-success"]);const Ue={component:()=>{let{user:e}=V(),{data:a,onUserCloseViaDialogOrKeybindRef:n}=$();if(!a?.FundWithBankDepositScreen)throw Error("Missing data");let{onSuccess:h,onFailure:y,onBack:f,opts:p,createOrUpdateCustomer:i,getCustomer:w,getOrCreateVirtualAccount:k}=a.FundWithBankDepositScreen,[u,E]=m.useState(p),[b,r]=m.useState({status:"select-amount"}),[A,c]=m.useState(null),[_,o]=m.useState(!1),v=m.useRef(null),L=m.useCallback(async()=>{let s;o(!0),c(null);try{s=await w({kycRedirectUrl:window.location.origin})}catch(l){if(!l||typeof l!="object"||!("status"in l)||l.status!==404)return r({status:"get-customer-error"}),c(l),void o(!1)}if(!s)try{s=await i({hasAcceptedTerms:!1,kycRedirectUrl:window.location.origin})}catch(l){return r({status:"create-customer-error"}),c(l),void o(!1)}if(!s)return r({status:"create-customer-error"}),c(Error("Unable to create customer")),void o(!1);if(s.status==="not_started"&&s.kyc_url)return r({status:"kyc-prompt",kycUrl:s.kyc_url}),void o(!1);if(s.status==="not_started")return r({status:"get-customer-error"}),c(Error("Unexpected user state")),void o(!1);if(s.status==="rejected")return r({status:"kyc-error",reason:s.rejection_reasons?.[0]?.reason}),c(Error("User KYC rejected.")),void o(!1);if(s.status==="incomplete")return r({status:"kyc-incomplete"}),void o(!1);if(s.status!=="active")return r({status:"get-customer-error"}),c(Error("Unexpected user state")),void o(!1);s.status;try{let l=await k({destination:u.destination,provider:u.provider,source:{asset:u.source.selectedAsset}});r({status:"account-details",data:l})}catch(l){return r({status:"create-customer-error"}),c(l),void o(!1)}},[u]),T=m.useCallback(async()=>{if(c(null),o(!0),b.status!=="kyc-prompt")return c(Error("Unexpected state")),void o(!1);let s=z({location:b.kycUrl});try{await i({hasAcceptedTerms:!0})}catch(d){return s&&!s.closed&&s.close(),r({status:"create-customer-error"}),c(d),void o(!1)}if(!s)return c(Error("Unable to begin kyc flow.")),o(!1),void r({status:"create-customer-error"});v.current=new AbortController;let l=await(async(d,D)=>{let S=await U({operation:async()=>({done:Q(d)===window.location.origin,closed:d.closed}),until:({done:F,closed:P})=>F||P,delay:0,interval:500,attempts:360,signal:D});return S.status==="aborted"?(d.close(),{status:"aborted"}):S.status==="max_attempts"?{status:"timeout"}:S.result.done?(d.close(),{status:"redirected"}):{status:"closed"}})(s,v.current.signal);if(l.status==="aborted")return;if(l.status==="closed")return void o(!1);l.status;let g=await U({operation:()=>w({}),until:d=>d.status==="active"||d.status==="rejected",delay:0,interval:2e3,attempts:60,signal:v.current.signal});if(g.status!=="aborted"){if(g.status==="max_attempts")return r({status:"kyc-incomplete"}),void o(!1);if(g.status,g.result.status==="rejected")return r({status:"kyc-error",reason:g.result.rejection_reasons?.[0]?.reason}),c(Error("User KYC rejected.")),void o(!1);if(g.result.status!=="active")return r({status:"kyc-incomplete"}),void o(!1);s.closed||s.close(),g.result.status;try{r({status:"kyc-success"});let d=await k({destination:u.destination,provider:u.provider,source:{asset:u.source.selectedAsset}});r({status:"account-details",data:d})}catch(d){r({status:"create-customer-error"}),c(d)}finally{o(!1)}}},[r,c,o,i,k,b,u,v]),I=m.useCallback(s=>{r({status:"select-amount"}),E({...u,source:{...u.source,selectedAsset:s}})},[r,E]),W=m.useCallback(()=>{r({status:"select-source-asset"})},[r]),x=m.useCallback(async()=>{v.current?.abort(),(({opts:s,status:l})=>!(!s.rejectOnEarlyExit&&!s.showBackButton)&&pe.has(l))({opts:u,status:b.status})?y(Error("User cancelled funding")):A?y(A):await h()},[A,v,y,h,u,b.status]);return m.useEffect(()=>(n.current=x,()=>{n.current===x&&(n.current=null)}),[x,n]),t.jsx(de,{onClose:x,onBack:f,opts:u,state:b,isLoading:_,email:e.email.address,onAcceptTerms:T,onSelectAmount:L,onSelectSource:I,onEditSourceAsset:W})}};export{Ue as FundWithBankDepositScreen,Ue as default};
