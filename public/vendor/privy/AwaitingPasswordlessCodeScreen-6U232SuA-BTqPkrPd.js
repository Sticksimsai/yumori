import{d3 as t,d1 as K,d2 as O,da as z,d9 as X,dy as F,d6 as r,dM as x,dd as g,dJ as Y,dA as H,d7 as b}from"./login-lqS3uW46.js";import{F as J}from"./EnvelopeIcon-BkOJVaTE.js";import{F as Q}from"./PhoneIcon-N6Q6GwV4.js";import{o as Z}from"./Layouts-CaU-iybi-XV-1z2L5.js";import{i as G}from"./Link-BdDilT2T-CwoIQ3X1.js";import{a as ee}from"./shouldProceedtoEmbeddedWalletCreationFlow-B49sk_WC-BSHQ6Z_r.js";import{a as re}from"./ScreenLayout-KqUZAt8c-VNUh5uE8.js";import"./ModalHeader-DKqCtraU-DIk4kkB_.js";import"./Screen-BOFfbWHK-BlN7U9HT.js";import"./index-CWARkn2w-DrIm_foC.js";function ae({title:a,titleId:d,...S},u){return t.createElement("svg",Object.assign({xmlns:"http://www.w3.org/2000/svg",viewBox:"0 0 20 20",fill:"currentColor","aria-hidden":"true","data-slot":"icon",ref:u,"aria-labelledby":d},S),a?t.createElement("title",{id:d},a):null,t.createElement("path",{fillRule:"evenodd",d:"M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z",clipRule:"evenodd"}))}const oe=t.forwardRef(ae),te=({contactMethod:a,authFlow:d,emailDomain:S,appName:u="Privy",whatsAppEnabled:T=!1,onBack:y,onCodeSubmit:R,onResend:k,errorMessage:E,success:h=!1,resendCountdown:j=0,onInvalidInput:I,onClearError:A,resetCodeSignal:_})=>{let[p,m]=t.useState(P);t.useEffect(()=>{m(P)},[_]);let M=async l=>{l.preventDefault();let i=l.currentTarget.value.replace(" ","");if(i==="")return;if(isNaN(Number(i)))return void I?.("Code should be numeric");A?.();let s=Number(l.currentTarget.name?.charAt(5)),o=[...i||[""]].slice(0,U-s),f=[...p.slice(0,s),...o,...p.slice(s+o.length)];m(f);let v=Math.min(Math.max(s+o.length,0),U-1);isNaN(Number(l.currentTarget.value))||document.querySelector(`input[name=code-${v}]`)?.focus(),f.every(c=>c&&!isNaN(+c))&&(document.querySelector(`input[name=code-${v}]`)?.blur(),await R?.(f.join("")))};return r.jsx(re,{title:"Enter confirmation code",subtitle:r.jsxs("span",d==="email"?{children:["Please check ",r.jsx(W,{children:a})," for an email from"," ",S??"privy.io"," and enter your code below."]}:{children:["Please check ",r.jsx(W,{children:a})," for a",T?" WhatsApp":""," message from ",u," and enter your code below."]}),icon:d==="email"?J:Q,onBack:y,showBack:!0,helpText:r.jsxs(de,{children:[r.jsxs("span",{children:["Didn't get ",d==="email"?"an email":"a message","?"]}),j?r.jsxs(ue,{children:[r.jsx(oe,{color:"var(--privy-color-foreground)",strokeWidth:1.33,height:"12px",width:"12px"}),r.jsx("span",{children:"Code sent"})]}):r.jsx(G,{as:"button",size:"sm",onClick:k,children:"Resend code"})]}),children:r.jsx(se,{children:r.jsx(Z,{children:r.jsxs(le,{children:[r.jsx("div",{children:p.map((l,i)=>r.jsx("input",{name:`code-${i}`,type:"text",value:p[i],onChange:M,onKeyUp:s=>{s.key==="Backspace"&&(o=>{A?.(),m([...p.slice(0,o),"",...p.slice(o+1)]),o>0&&document.querySelector(`input[name=code-${o-1}]`)?.focus()})(i)},inputMode:"numeric",autoFocus:i===0,pattern:"[0-9]",className:`${h?"success":""} ${E?"fail":""}`,autoComplete:H?"one-time-code":"off"},i))}),r.jsx(ce,{$fail:!!E,$success:h,children:r.jsx("span",{children:E==="Invalid or expired verification code"?"Incorrect code":E||(h?"Success!":"")})})]})})})})};let U=6,P=Array(6).fill("");var w,C,ne=((w=ne||{})[w.RESET_AFTER_DELAY=0]="RESET_AFTER_DELAY",w[w.CLEAR_ON_NEXT_VALID_INPUT=1]="CLEAR_ON_NEXT_VALID_INPUT",w),ie=((C=ie||{})[C.EMAIL=0]="EMAIL",C[C.SMS=1]="SMS",C);const Se={component:()=>{let{navigate:a,lastScreen:d,navigateBack:S,setModalData:u,onUserCloseViaDialogOrKeybindRef:T}=K(),y=O(),{closePrivyModal:R,resendEmailCode:k,resendSmsCode:E,getAuthMeta:h,loginWithCode:j,updateWallets:I,createAnalyticsEvent:A}=z(),{authenticated:_,logout:p,user:m}=X(),{whatsAppEnabled:M}=O(),[l,i]=t.useState(!1),[s,o]=t.useState(null),[f,v]=t.useState(null),[c,D]=t.useState(0),[B,q]=t.useState(0);T.current=()=>null;let N=h()?.email?0:1,L=N===0?h()?.email||"":h()?.phoneNumber||"",$=F-500;return t.useEffect(()=>{if(c){let n=setTimeout(()=>{D(c-1)},1e3);return()=>clearTimeout(n)}},[c]),t.useEffect(()=>{if(_&&l&&m){if(y?.legal.requireUsersAcceptTerms&&!m.hasAcceptedTerms){let n=setTimeout(()=>{a("AffirmativeConsentScreen")},$);return()=>clearTimeout(n)}if(ee(m,y.embeddedWallets)){let n=setTimeout(()=>{u({createWallet:{onSuccess:()=>{},onFailure:e=>{console.error(e),A({eventName:"embedded_wallet_creation_failure_logout",payload:{error:e,screen:"AwaitingPasswordlessCodeScreen"}}),p()},callAuthOnSuccessOnClose:!0}}),a("EmbeddedWalletOnAccountCreateScreen")},$);return()=>clearTimeout(n)}{I();let n=setTimeout(()=>R({shouldCallAuthOnSuccess:!0,isSuccess:!0}),F);return()=>clearTimeout(n)}}},[_,l,m]),t.useEffect(()=>{if(s&&f===0){let n=setTimeout(()=>{o(null),v(null),q(V=>V+1),document.querySelector("input[name=code-0]")?.focus()},1400);return()=>clearTimeout(n)}},[s,f]),r.jsx(te,{contactMethod:L,authFlow:N===0?"email":"sms",emailDomain:y?.appearance.emailDomain,appName:y?.name,whatsAppEnabled:M,onBack:()=>S(),onCodeSubmit:async n=>{try{await j(n),i(!0)}catch(e){if(e instanceof x&&e.privyErrorCode===g.INVALID_CREDENTIALS)o("Invalid or expired verification code"),v(0);else if(e instanceof x&&e.privyErrorCode===g.CANNOT_LINK_MORE_OF_TYPE)o(e.message);else{if(e instanceof x&&e.privyErrorCode===g.USER_LIMIT_REACHED)return console.error(new Y(e).toString()),void a("UserLimitReachedScreen");if(e instanceof x&&e.privyErrorCode===g.USER_DOES_NOT_EXIST)return void a("AccountNotFoundScreen");if(e instanceof x&&e.privyErrorCode===g.LINKED_TO_ANOTHER_USER)return u({errorModalData:{error:e,previousScreen:d??"AwaitingPasswordlessCodeScreen"}}),void a("ErrorScreen",!1);if(e instanceof x&&e.privyErrorCode===g.DISALLOWED_PLUS_EMAIL)return u({inlineError:{error:e}}),void a("ConnectOrCreateScreen",!1);if(e instanceof x&&e.privyErrorCode===g.ACCOUNT_TRANSFER_REQUIRED&&e.data?.data?.nonce)return u({accountTransfer:{nonce:e.data?.data?.nonce,account:L,displayName:e.data?.data?.account?.displayName,linkMethod:N===0?"email":"sms",embeddedWalletAddress:e.data?.data?.otherUser?.embeddedWalletAddress}}),void a("LinkConflictScreen");o("Issue verifying code"),v(0)}}},onResend:async()=>{D(30),N===0?await k():await E()},errorMessage:s||void 0,success:l,resendCountdown:c,onInvalidInput:n=>{o(n),v(1)},onClearError:()=>{f===1&&(o(null),v(null))},resetCodeSignal:B})}};let se=b.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  margin: auto;
  gap: 16px;
  flex-grow: 1;
  width: 100%;
`,le=b.div`
  display: flex;
  flex-direction: column;
  width: 100%;
  gap: 12px;

  > div:first-child {
    display: flex;
    justify-content: center;
    gap: 0.5rem;
    width: 100%;
    border-radius: var(--privy-border-radius-sm);

    > input {
      border: 1px solid var(--privy-color-foreground-4);
      background: var(--privy-color-background);
      border-radius: var(--privy-border-radius-sm);
      padding: 8px 10px;
      height: 48px;
      width: 40px;
      text-align: center;
      font-size: 18px;
      font-weight: 600;
      color: var(--privy-color-foreground);
      transition: all 0.2s ease;
    }

    > input:focus {
      border: 1px solid var(--privy-color-foreground);
      box-shadow: 0 0 0 1px var(--privy-color-foreground);
    }

    > input:invalid {
      border: 1px solid var(--privy-color-error);
    }

    > input.success {
      border: 1px solid var(--privy-color-border-success);
      background: var(--privy-color-success-bg);
    }

    > input.fail {
      border: 1px solid var(--privy-color-border-error);
      background: var(--privy-color-error-bg);
      animation: shake 180ms;
      animation-iteration-count: 2;
    }
  }

  @keyframes shake {
    0% {
      transform: translate(1px, 0);
    }
    33% {
      transform: translate(-1px, 0);
    }
    67% {
      transform: translate(-1px, 0);
    }
    100% {
      transform: translate(1px, 0);
    }
  }
`,ce=b.div`
  line-height: 20px;
  min-height: 20px;
  font-size: 14px;
  font-weight: 400;
  color: ${a=>a.$success?"var(--privy-color-success-dark)":a.$fail?"var(--privy-color-error-dark)":"transparent"};
  display: flex;
  justify-content: center;
  width: 100%;
  text-align: center;
`,de=b.div`
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: center;
  width: 100%;
  color: var(--privy-color-foreground-2);
`,ue=b.div`
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--privy-border-radius-sm);
  padding: 2px 8px;
  gap: 4px;
  background: var(--privy-color-background-2);
  color: var(--privy-color-foreground-2);
`,W=b.span`
  font-weight: 500;
  word-break: break-all;
  color: var(--privy-color-foreground);
`;export{Se as AwaitingPasswordlessCodeScreen,te as AwaitingPasswordlessCodeScreenView,Se as default};
