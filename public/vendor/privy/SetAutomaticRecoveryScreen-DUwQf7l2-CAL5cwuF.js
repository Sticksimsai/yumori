import{d9 as F,da as R,d1 as U,d3 as y,d6 as e,ev as v,eL as w,dy as k,d7 as I}from"./login-lqS3uW46.js";import{F as P}from"./ExclamationTriangleIcon-MCENHp2N.js";import{F as W}from"./LockClosedIcon-dTWwQF0O.js";import{p as x,v as g,h as j}from"./ModalHeader-DKqCtraU-DIk4kkB_.js";import{r as A}from"./Subtitle-CV-2yKE4-DAnoSlEm.js";import{e as S}from"./Title-BnzYV3Is-B_T2rugi.js";const M=I.div`
  && {
    border-width: 4px;
  }

  display: flex;
  justify-content: center;
  align-items: center;
  padding: 1rem;
  aspect-ratio: 1;
  border-style: solid;
  border-color: ${t=>t.$color??"var(--privy-color-accent)"};
  border-radius: 50%;
`,O={component:()=>{let{user:t}=F(),{client:b,walletProxy:u,refreshSessionAndUser:E,closePrivyModal:s}=R(),r=U(),{entropyId:m,entropyIdVerifier:T}=r.data?.recoverWallet??{},[a,f]=y.useState(!1),[l,$]=y.useState(null),[i,h]=y.useState(null);function n(){if(!a){if(i)return r.data?.setWalletPassword?.onFailure(i),void s();if(!l)return r.data?.setWalletPassword?.onFailure(Error("User exited set recovery flow")),void s()}}r.onUserCloseViaDialogOrKeybindRef.current=n;let C=!(!a&&!l);return e.jsxs(e.Fragment,i?{children:[e.jsx(x,{onClose:n},"header"),e.jsx(M,{$color:"var(--privy-color-error)",style:{alignSelf:"center"},children:e.jsx(P,{height:38,width:38,stroke:"var(--privy-color-error)"})}),e.jsx(S,{style:{marginTop:"0.5rem"},children:"Something went wrong"}),e.jsx(v,{style:{minHeight:"2rem"}}),e.jsx(g,{onClick:()=>h(null),children:"Try again"}),e.jsx(j,{})]}:{children:[e.jsx(x,{onClose:n},"header"),e.jsx(W,{style:{width:"3rem",height:"3rem",alignSelf:"center"}}),e.jsx(S,{style:{marginTop:"0.5rem"},children:"Automatically secure your account"}),e.jsx(A,{style:{marginTop:"1rem"},children:"When you log into a new device, you’ll only need to authenticate to access your account. Never get logged out if you forget your password."}),e.jsx(v,{style:{minHeight:"2rem"}}),e.jsx(g,{loading:a,disabled:C,onClick:()=>async function(){f(!0);try{let o=await b.getAccessToken(),c=w(t,m);if(!o||!u||!c)return;if(!(await u.setRecovery({accessToken:o,entropyId:m,entropyIdVerifier:T,existingRecoveryMethod:c.recoveryMethod,recoveryMethod:"privy"})).entropyId)throw Error("Unable to set recovery on wallet");let d=await E();if(!d)throw Error("Unable to set recovery on wallet");let p=w(d,c.address);if(!p)throw Error("Unabled to set recovery on wallet");$(!!d),setTimeout(()=>{r.data?.setWalletPassword?.onSuccess(p),s()},k)}catch(o){h(o)}finally{f(!1)}}(),children:l?"Success":"Confirm"}),e.jsx(j,{})]})}};export{O as SetAutomaticRecoveryScreen,O as default};
