import{d3 as p,d7 as x,da as Ve,dX as ze,fJ as ce,d6 as e,d2 as xe,eG as Y,ev as he,cg as qe}from"./login-lqS3uW46.js";import{p as Z,i as He,n as ee,h as me,a as Ue}from"./ModalHeader-DKqCtraU-DIk4kkB_.js";import{e as n,t as H,s,i,a as Je}from"./Value-D-JAYuj8-DtU280q_.js";import{e as z}from"./ErrorMessage-D8VaAP5m-D2Or_Hhd.js";import{r as S}from"./LabelXs-oqZNqbm_-BYC0nZ-2.js";import{r as je}from"./Subtitle-CV-2yKE4-DAnoSlEm.js";import{e as ue}from"./Title-BnzYV3Is-B_T2rugi.js";import{p as d}from"./Address-TaaqlHC--AuNkCiPg.js";import{j as We}from"./WalletInfoCard-CniT8lDU-D25vqFgB.js";import{i as pe}from"./LoadingSkeleton-BMsgO5PV-ChVDi4X0.js";import{d as Xe}from"./shared-FM0rljBt-DLkoQA2n.js";import{o as _e,F as Ge}from"./Checkbox-D1EDeo41-B5YX5vR4.js";import{i as Ke}from"./ErrorBanner-BcpGRt0h-gT-jCc9R.js";import{t as ne}from"./WarningBanner-ZZqCEtZK-B6X2fKQo.js";import{i as fe}from"./JsonTree-BHzNC-ic-7kUHrxAg.js";import{F as Qe}from"./ExclamationCircleIcon-B43UPW2Q.js";import{F as ge}from"./ChevronDownIcon-VAsZYW9v.js";import{a as Ye}from"./index.browser-BC7OKOU7.js";function Ze({title:o,titleId:l,...t},m){return p.createElement("svg",Object.assign({xmlns:"http://www.w3.org/2000/svg",fill:"none",viewBox:"0 0 24 24",strokeWidth:1.5,stroke:"currentColor","aria-hidden":"true","data-slot":"icon",ref:m,"aria-labelledby":l},t),o?p.createElement("title",{id:l},o):null,p.createElement("path",{strokeLinecap:"round",strokeLinejoin:"round",d:"M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3"}))}const er=p.forwardRef(Ze);function rr({title:o,titleId:l,...t},m){return p.createElement("svg",Object.assign({xmlns:"http://www.w3.org/2000/svg",fill:"none",viewBox:"0 0 24 24",strokeWidth:1.5,stroke:"currentColor","aria-hidden":"true","data-slot":"icon",ref:m,"aria-labelledby":l},t),o?p.createElement("title",{id:l},o):null,p.createElement("path",{strokeLinecap:"round",strokeLinejoin:"round",d:"m3.75 13.5 10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75Z"}))}const ye=p.forwardRef(rr);function sr({title:o,titleId:l,...t},m){return p.createElement("svg",Object.assign({xmlns:"http://www.w3.org/2000/svg",fill:"none",viewBox:"0 0 24 24",strokeWidth:1.5,stroke:"currentColor","aria-hidden":"true","data-slot":"icon",ref:m,"aria-labelledby":l},t),o?p.createElement("title",{id:l},o):null,p.createElement("path",{strokeLinecap:"round",strokeLinejoin:"round",d:"M8.25 7.5V6.108c0-1.135.845-2.098 1.976-2.192.373-.03.748-.057 1.123-.08M15.75 18H18a2.25 2.25 0 0 0 2.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 0 0-1.123-.08M15.75 18.75v-1.875a3.375 3.375 0 0 0-3.375-3.375h-1.5a1.125 1.125 0 0 1-1.125-1.125v-1.5A3.375 3.375 0 0 0 6.375 7.5H5.25m11.9-3.664A2.251 2.251 0 0 0 15 2.25h-1.5a2.251 2.251 0 0 0-2.15 1.586m5.8 0c.065.21.1.433.1.664v.75h-6V4.5c0-.231.035-.454.1-.664M6.75 7.5H4.875c-.621 0-1.125.504-1.125 1.125v12c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V16.5a9 9 0 0 0-9-9Z"}))}const nr=p.forwardRef(sr),q=x(n)`
  cursor: pointer;
  display: inline-flex;
  gap: 8px;
  align-items: center;
  color: var(--privy-color-accent);
  svg {
    fill: var(--privy-color-accent);
  }
`;var ie=({iconUrl:o,value:l,symbol:t,usdValue:m,nftName:k,nftCount:g,decimals:c,$isLoading:a})=>{if(a)return e.jsx(te,{$isLoading:a});let v=l&&m&&c?function(w,T,M){let I=parseFloat(w),j=parseFloat(M);if(I===0||j===0||Number.isNaN(I)||Number.isNaN(j))return w;let y=Math.ceil(-Math.log10(.01/(j/I))),A=Math.pow(10,y=Math.max(y=Math.min(y,T),1)),C=+(Math.floor(I*A)/A).toFixed(y).replace(/\.?0+$/,"");return Intl.NumberFormat(void 0,{maximumFractionDigits:T}).format(C)}(l,c,m):l;return e.jsxs("div",{children:[e.jsxs(te,{$isLoading:a,children:[o&&e.jsx(tr,{src:o,alt:"Token icon"}),g&&g>1?g+"x":void 0," ",k,v," ",t]}),m&&e.jsxs(ir,{$isLoading:a,children:["$",m]})]})};let te=x.span`
  color: var(--privy-color-foreground);
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.375rem;
  word-break: break-all;
  text-align: right;
  display: flex;
  justify-content: flex-end;

  /**
   * @NOTE This is a code smell anti-pattern for styling components.
   * We are mixing JSX definitions with styled-components CSS definitions.
   * This is not ideal and should be refactored in the future to separate concerns.
   * This is also hard to read, as it makes it difficult to understand the structure
   * of the component and its styles by viewing the JSX.
   */

  ${pe}
`;const ir=x.span`
  color: var(--privy-color-foreground-2);
  font-size: 12px;
  font-weight: 400;
  line-height: 18px;
  word-break: break-all;
  text-align: right;
  display: flex;
  justify-content: flex-end;

  ${pe}
`;let tr=x.img`
  height: 14px;
  width: 14px;
  margin-right: 4px;
  object-fit: contain;
`;const or=o=>{let{chain:l,transactionDetails:t,isTokenContractInfoLoading:m,symbol:k}=o,{action:g,functionName:c}=t;return e.jsx(Xe,{children:e.jsxs(H,{children:[g!=="transaction"&&e.jsxs(s,{children:[e.jsx(n,{children:"Action"}),e.jsx(i,{children:c})]}),c==="mint"&&"args"in t&&t.args.filter(a=>a).map((a,v)=>e.jsxs(s,{children:[e.jsx(n,{children:`Param ${v}`}),e.jsx(i,{children:typeof a=="string"&&qe(a)?e.jsx(d,{address:a,url:l?.blockExplorers?.default?.url,showCopyIcon:!1}):a?.toString()})]},v)),c==="setApprovalForAll"&&t.operator&&e.jsxs(s,{children:[e.jsx(n,{children:"Operator"}),e.jsx(i,{children:e.jsx(d,{address:t.operator,url:l?.blockExplorers?.default?.url,showCopyIcon:!1})})]}),c==="setApprovalForAll"&&t.approved!==void 0&&e.jsxs(s,{children:[e.jsx(n,{children:"Set approval to"}),e.jsx(i,{children:t.approved?"true":"false"})]}),c==="transfer"||c==="transferWithMemo"||c==="transferFrom"||c==="safeTransferFrom"||c==="approve"?e.jsxs(e.Fragment,{children:["formattedAmount"in t&&t.formattedAmount&&e.jsxs(s,{children:[e.jsx(n,{children:"Amount"}),e.jsxs(i,{$isLoading:m,children:[t.formattedAmount," ",k]})]}),"tokenId"in t&&t.tokenId&&e.jsxs(s,{children:[e.jsx(n,{children:"Token ID"}),e.jsx(i,{children:t.tokenId.toString()})]})]}):null,c==="safeBatchTransferFrom"&&e.jsxs(e.Fragment,{children:["amounts"in t&&t.amounts&&e.jsxs(s,{children:[e.jsx(n,{children:"Amounts"}),e.jsx(i,{children:t.amounts.join(", ")})]}),"tokenIds"in t&&t.tokenIds&&e.jsxs(s,{children:[e.jsx(n,{children:"Token IDs"}),e.jsx(i,{children:t.tokenIds.join(", ")})]})]}),c==="approve"&&t.spender&&e.jsxs(s,{children:[e.jsx(n,{children:"Spender"}),e.jsx(i,{children:e.jsx(d,{address:t.spender,url:l?.blockExplorers?.default?.url,showCopyIcon:!1})})]}),(c==="transferFrom"||c==="safeTransferFrom"||c==="safeBatchTransferFrom")&&t.transferFrom&&e.jsxs(s,{children:[e.jsx(n,{children:"Transferring from"}),e.jsx(i,{children:e.jsx(d,{address:t.transferFrom,url:l?.blockExplorers?.default?.url,showCopyIcon:!1})})]}),(c==="transferFrom"||c==="safeTransferFrom"||c==="safeBatchTransferFrom")&&t.transferTo&&e.jsxs(s,{children:[e.jsx(n,{children:"Transferring to"}),e.jsx(i,{children:e.jsx(d,{address:t.transferTo,url:l?.blockExplorers?.default?.url,showCopyIcon:!1})})]})]})})},ar=({variant:o,setPreventMaliciousTransaction:l,colorScheme:t="light",preventMaliciousTransaction:m})=>o==="warn"?e.jsx(Q,{children:e.jsxs(ne,{theme:t,children:[e.jsx("span",{style:{fontWeight:"500"},children:"Warning: Suspicious transaction"}),e.jsx("br",{}),"This has been flagged as a potentially deceptive request. Approving could put your assets or funds at risk."]})}):o==="error"?e.jsx(e.Fragment,{children:e.jsxs(Q,{children:[e.jsx(Ke,{theme:t,children:e.jsxs("div",{children:[e.jsx("strong",{children:"This is a malicious transaction"}),e.jsx("br",{}),"This transaction transfers tokens to a known malicious address. Proceeding may result in the loss of valuable assets."]})}),e.jsxs(lr,{children:[e.jsx(_e,{color:"var(--privy-color-error)",checked:!m,readOnly:!0,onClick:()=>l(!m)}),e.jsx("span",{children:"I understand and want to proceed anyways."})]})]})}):o==="unavailable"?e.jsx(Q,{children:e.jsxs(ne,{theme:t,children:[e.jsx("span",{style:{fontWeight:"500"},children:"Transaction could not be verified"}),e.jsx("br",{}),"Security scanning is unavailable for this transaction. Review the details carefully before approving."]})}):null;let Q=x.div`
  margin-top: 1.5rem;
`,lr=x.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.75rem;
`;const dr=({transaction:o})=>e.jsx(cr,{as:"pre","aria-label":"Raw transaction data",tabIndex:0,children:Ye().decode(o)});let cr=x(fe)`
  && {
    margin-top: 1rem;
  }

  min-width: 0;
  max-width: 100%;
  overflow: auto;
  overflow-wrap: anywhere;
`;const xr=({transactionRequest:o})=>e.jsx(hr,{as:"pre","aria-label":"Raw transaction data",tabIndex:0,children:JSON.stringify(o,(l,t)=>typeof t=="bigint"?t.toString():t,2)});let hr=x(fe)`
  && {
    margin-top: 1rem;
  }

  min-width: 0;
  max-width: 100%;
  overflow: auto;
  overflow-wrap: anywhere;
`;const mr=({transactionIndex:o,maxIndex:l})=>typeof o!="number"||l===0?"":` (${o+1} / ${l+1})`,Ur=({img:o,submitError:l,prepareError:t,onClose:m,action:k,title:g,subtitle:c,txValue:a,rawTransaction:v,to:w,tokenAddress:T,network:M,missingFunds:I,fee:j,from:y,cta:A,disabled:C,chain:f,isSubmitting:$,isPreparing:N,isTokenPriceLoading:L,isTokenContractInfoLoading:R,isSponsored:B,symbol:P,balance:O,onClick:V,transactionDetails:F,transactionIndex:E,maxIndex:U,onBack:J,chainName:r,validation:u,hasScanDetails:re,setIsScanDetailsOpen:Ie,preventMaliciousTransaction:Se,setPreventMaliciousTransaction:Ae,tokensSent:W,tokensReceived:X,isScanning:Ce,isCancellable:Me,functionName:$e})=>{let[_,Fe]=p.useState(!1),{showTransactionDetails:G,setShowTransactionDetails:Ee,hasMoreDetails:Oe,isErc20Ish:Ne}=(h=>{let[D,Re]=p.useState(!1),K=!0,se=!1;return(!h||h.isErc20Ish||h.action==="transaction")&&(K=!1),K&&(se=Object.entries(h||{}).some(([Be,Pe])=>Pe&&!["action","isErc20Ish","isNFTIsh"].includes(Be))),{showTransactionDetails:D,setShowTransactionDetails:Re,hasMoreDetails:K&&se,isErc20Ish:h?.isErc20Ish}})(F),De=xe(),Le=Ne&&R||N||L||Ce;return e.jsxs(e.Fragment,{children:[e.jsx(Z,{onClose:m,backFn:J}),o&&e.jsx(be,{children:o}),e.jsxs(ue,{style:{marginTop:o?"1.5rem":0},children:[g,e.jsx(mr,{maxIndex:U,transactionIndex:E})]}),e.jsx(je,{children:c}),_&&v&&e.jsx(xr,{transactionRequest:v}),e.jsxs(H,{style:{marginTop:"1rem",display:_?"none":void 0},children:[a!==void 0&&BigInt(a)!==0n&&e.jsxs(s,{children:[e.jsx(n,{children:"Value"}),e.jsxs(i,{children:[Y({amount:BigInt(a),decimals:f?.nativeCurrency.decimals??18})," ",f?.nativeCurrency.symbol??"ETH"]})]}),(!!W[0]||Le)&&e.jsxs(s,{children:[X.length>0?e.jsx(n,{children:"Send"}):e.jsx(n,{children:k==="approve"?"Approval amount":"Amount"}),e.jsxs("div",{className:"flex flex-col",children:[W.length===0&&e.jsx(i,{children:"--"}),W.map((h,D)=>e.jsx(ie,{iconUrl:h.iconUrl,value:$e==="setApprovalForAll"?"All":h.value,usdValue:h.usdValue,symbol:h.symbol,nftName:h.nftName,nftCount:h.nftCount,decimals:h.decimals},D))]})]}),X.length>0&&e.jsxs(s,{children:[e.jsx(n,{children:"Receive"}),e.jsx("div",{className:"flex flex-col",children:X.map((h,D)=>e.jsx(ie,{iconUrl:h.iconUrl,value:h.value,usdValue:h.usdValue,symbol:h.symbol,nftName:h.nftName,nftCount:h.nftCount,decimals:h.decimals},D))})]}),F&&"spender"in F&&F?.spender?e.jsxs(s,{children:[e.jsx(n,{children:"Spender"}),e.jsx(i,{children:e.jsx(d,{address:F.spender,url:f?.blockExplorers?.default?.url})})]}):null,w&&e.jsxs(s,{children:[e.jsx(n,{children:"To"}),e.jsx(i,{children:e.jsx(d,{address:w,url:f?.blockExplorers?.default?.url,showCopyIcon:!0})})]}),T&&e.jsxs(s,{children:[e.jsx(n,{children:"Token address"}),e.jsx(i,{children:e.jsx(d,{address:T,url:f?.blockExplorers?.default?.url})})]}),e.jsxs(s,{children:[e.jsx(n,{children:"Network"}),e.jsx(i,{children:M})]}),e.jsxs(s,{children:[e.jsx(n,{children:"Estimated fee"}),e.jsx(i,{$isLoading:N||L||B===void 0,children:B?e.jsxs(ke,{children:[e.jsxs(Te,{children:["Sponsored by ",De.name]}),e.jsx(ye,{height:16,width:16})]}):j})]}),Oe&&!re&&e.jsxs(e.Fragment,{children:[e.jsx(s,{className:"cursor-pointer",onClick:()=>Ee(!G),children:e.jsxs(Je,{className:"flex items-center gap-x-1",children:["Details"," ",e.jsx(ge,{style:{width:"0.75rem",marginLeft:"0.25rem",transform:G?"rotate(180deg)":void 0}})]})}),G&&F&&e.jsx(or,{action:k,chain:f,transactionDetails:F,isTokenContractInfoLoading:R,symbol:P})]}),re&&e.jsx(s,{children:e.jsxs(q,{onClick:()=>Ie(!0),children:[e.jsx("span",{className:"text-color-primary",children:"Details"}),e.jsx(er,{height:"14px",width:"14px",strokeWidth:"2"})]})})]}),v&&e.jsx(s,{style:{marginTop:"0.5rem"},children:e.jsx(q,{as:"button",type:"button",onClick:()=>Fe(h=>!h),children:_?"View formatted":"View raw"})}),e.jsx(he,{}),l?e.jsx(z,{style:{marginTop:"2rem"},children:l.message}):t&&E===0?e.jsx(z,{style:{marginTop:"2rem"},children:t.shortMessage??we}):null,e.jsx(ar,{variant:u,preventMaliciousTransaction:Se,setPreventMaliciousTransaction:Ae}),e.jsx(ve,{$useSmallMargins:!(!t&&!l&&u!=="warn"&&u!=="error"&&u!=="unavailable"),address:y,balance:O,errMsg:N||t||l||!I?void 0:`Add funds on ${f?.name??r} to complete transaction.`}),e.jsx(ee,{style:{marginTop:"1rem"},loading:$,disabled:C||N,onClick:V,children:A}),Me&&e.jsx(Ue,{style:{marginTop:"1rem"},onClick:m,isSubmitting:!1,children:"Not now"}),e.jsx(me,{})]})},Jr=({rawTransaction:o,img:l,title:t,subtitle:m,cta:k,instructions:g,network:c,blockExplorerUrl:a,isMissingFunds:v,submitError:w,parseError:T,total:M,swap:I,transactingWalletAddress:j,fee:y,balance:A,disabled:C,isSubmitting:f,isPreparing:$,isTokenPriceLoading:N,onClick:L,onClose:R,onBack:B,isSponsored:P})=>{let O=$||N,[V,F]=p.useState(!1),[E,U]=p.useState(!1),J=xe();return e.jsxs(e.Fragment,{children:[e.jsx(Z,{onClose:R,backFn:B}),l&&e.jsx(be,{children:l}),e.jsx(ue,{style:{marginTop:l?"1.5rem":0},children:t}),e.jsx(je,{children:m}),E&&e.jsx(dr,{transaction:o}),e.jsxs(H,{style:{marginTop:"1rem",marginBottom:".5rem",display:E?"none":void 0},children:[(M||O)&&e.jsxs(s,{children:[e.jsx(n,{children:"Amount"}),e.jsx(i,{$isLoading:O,children:M})]}),I&&e.jsxs(s,{children:[e.jsx(n,{children:"Swap"}),e.jsx(i,{children:I})]}),c&&e.jsxs(s,{children:[e.jsx(n,{children:"Network"}),e.jsx(i,{children:c})]}),(y||O||P!==void 0)&&e.jsxs(s,{children:[e.jsx(n,{children:"Estimated fee"}),e.jsx(i,{$isLoading:O,children:P&&!O?e.jsxs(ke,{children:[e.jsxs(Te,{children:["Sponsored by ",J.name]}),e.jsx(ye,{height:16,width:16})]}):y})]})]}),e.jsx(s,{style:{display:E?"none":void 0},children:e.jsxs(q,{onClick:()=>F(r=>!r),children:[e.jsx("span",{children:"Advanced"}),e.jsx(ge,{height:"16px",width:"16px",strokeWidth:"2",style:{transition:"all 300ms",transform:V?"rotate(180deg)":void 0}})]})}),!E&&V&&e.jsx(e.Fragment,{children:g.map((r,u)=>r.type==="sol-transfer"?e.jsxs(b,{children:[e.jsx(s,{children:e.jsxs(S,{children:["Transfer ",r.withSeed?"with seed":""]})}),e.jsxs(s,{children:[e.jsx(n,{children:"Amount"}),e.jsxs(i,{children:[Y({amount:r.value,decimals:r.token.decimals})," ",r.token.symbol]})]}),!!r.toAccount&&e.jsxs(s,{children:[e.jsx(n,{children:"Destination"}),e.jsx(i,{children:e.jsx(d,{address:r.toAccount,url:a})})]})]},u):r.type==="spl-transfer"?e.jsxs(b,{children:[e.jsx(s,{children:e.jsxs(S,{children:["Transfer ",r.token.symbol]})}),e.jsxs(s,{children:[e.jsx(n,{children:"Amount"}),e.jsx(i,{children:r.value.toString()})]}),!!r.fromAta&&e.jsxs(s,{children:[e.jsx(n,{children:"Source"}),e.jsx(i,{children:e.jsx(d,{address:r.fromAta,url:a})})]}),!!r.toAta&&e.jsxs(s,{children:[e.jsx(n,{children:"Destination"}),e.jsx(i,{children:e.jsx(d,{address:r.toAta,url:a})})]}),!!r.token.address&&e.jsxs(s,{children:[e.jsx(n,{children:"Token"}),e.jsx(i,{children:e.jsx(d,{address:r.token.address,url:a})})]})]},u):r.type==="ata-creation"?e.jsxs(b,{children:[e.jsx(s,{children:e.jsx(S,{children:"Create token account"})}),e.jsxs(s,{children:[e.jsx(n,{children:"Program ID"}),e.jsx(i,{children:e.jsx(d,{address:r.program,url:a})})]}),!!r.owner&&e.jsxs(s,{children:[e.jsx(n,{children:"Owner"}),e.jsx(i,{children:e.jsx(d,{address:r.owner,url:a})})]})]},u):r.type==="create-account"?e.jsxs(b,{children:[e.jsx(s,{children:e.jsxs(S,{children:["Create account ",r.withSeed?"with seed":""]})}),!!r.account&&e.jsxs(s,{children:[e.jsx(n,{children:"Account"}),e.jsx(i,{children:e.jsx(d,{address:r.account,url:a})})]}),e.jsxs(s,{children:[e.jsx(n,{children:"Amount"}),e.jsxs(i,{children:[Y({amount:r.value,decimals:9})," SOL"]})]})]},u):r.type==="spl-init-account"?e.jsxs(b,{children:[e.jsx(s,{children:e.jsx(S,{children:"Initialize token account"})}),!!r.account&&e.jsxs(s,{children:[e.jsx(n,{children:"Account"}),e.jsx(i,{children:e.jsx(d,{address:r.account,url:a})})]}),!!r.mint&&e.jsxs(s,{children:[e.jsx(n,{children:"Mint"}),e.jsx(i,{children:e.jsx(d,{address:r.mint,url:a})})]}),!!r.owner&&e.jsxs(s,{children:[e.jsx(n,{children:"Owner"}),e.jsx(i,{children:e.jsx(d,{address:r.owner,url:a})})]})]},u):r.type==="spl-close-account"?e.jsxs(b,{children:[e.jsx(s,{children:e.jsx(S,{children:"Close token account"})}),!!r.source&&e.jsxs(s,{children:[e.jsx(n,{children:"Source"}),e.jsx(i,{children:e.jsx(d,{address:r.source,url:a})})]}),!!r.destination&&e.jsxs(s,{children:[e.jsx(n,{children:"Destination"}),e.jsx(i,{children:e.jsx(d,{address:r.destination,url:a})})]}),!!r.owner&&e.jsxs(s,{children:[e.jsx(n,{children:"Owner"}),e.jsx(i,{children:e.jsx(d,{address:r.owner,url:a})})]})]},u):r.type==="spl-sync-native"?e.jsxs(b,{children:[e.jsx(s,{children:e.jsx(S,{children:"Sync native"})}),e.jsxs(s,{children:[e.jsx(n,{children:"Program ID"}),e.jsx(i,{children:e.jsx(d,{address:r.program,url:a})})]})]},u):r.type==="raydium-swap-base-input"?e.jsxs(b,{children:[e.jsx(s,{children:e.jsxs(S,{children:["Raydium swap"," ",r.tokenIn&&r.tokenOut?`${r.tokenIn.symbol} → ${r.tokenOut.symbol}`:""]})}),e.jsxs(s,{children:[e.jsx(n,{children:"Amount in"}),e.jsx(i,{children:r.amountIn.toString()})]}),e.jsxs(s,{children:[e.jsx(n,{children:"Minimum amount out"}),e.jsx(i,{children:r.minimumAmountOut.toString()})]}),r.mintIn&&e.jsxs(s,{children:[e.jsx(n,{children:"Token in"}),e.jsx(i,{children:e.jsx(d,{address:r.mintIn,url:a})})]}),r.mintOut&&e.jsxs(s,{children:[e.jsx(n,{children:"Token out"}),e.jsx(i,{children:e.jsx(d,{address:r.mintOut,url:a})})]})]},u):r.type==="raydium-swap-base-output"?e.jsxs(b,{children:[e.jsx(s,{children:e.jsxs(S,{children:["Raydium swap"," ",r.tokenIn&&r.tokenOut?`${r.tokenIn.symbol} → ${r.tokenOut.symbol}`:""]})}),e.jsxs(s,{children:[e.jsx(n,{children:"Max amount in"}),e.jsx(i,{children:r.maxAmountIn.toString()})]}),e.jsxs(s,{children:[e.jsx(n,{children:"Amount out"}),e.jsx(i,{children:r.amountOut.toString()})]}),r.mintIn&&e.jsxs(s,{children:[e.jsx(n,{children:"Token in"}),e.jsx(i,{children:e.jsx(d,{address:r.mintIn,url:a})})]}),r.mintOut&&e.jsxs(s,{children:[e.jsx(n,{children:"Token out"}),e.jsx(i,{children:e.jsx(d,{address:r.mintOut,url:a})})]})]},u):r.type==="jupiter-swap-shared-accounts-route"?e.jsxs(b,{children:[e.jsx(s,{children:e.jsxs(S,{children:["Jupiter swap"," ",r.tokenIn&&r.tokenOut?`${r.tokenIn.symbol} → ${r.tokenOut.symbol}`:""]})}),e.jsxs(s,{children:[e.jsx(n,{children:"In amount"}),e.jsx(i,{children:r.inAmount.toString()})]}),e.jsxs(s,{children:[e.jsx(n,{children:"Quoted out amount"}),e.jsx(i,{children:r.quotedOutAmount.toString()})]}),r.mintIn&&e.jsxs(s,{children:[e.jsx(n,{children:"Token in"}),e.jsx(i,{children:e.jsx(d,{address:r.mintIn,url:a})})]}),r.mintOut&&e.jsxs(s,{children:[e.jsx(n,{children:"Token out"}),e.jsx(i,{children:e.jsx(d,{address:r.mintOut,url:a})})]})]},u):r.type==="jupiter-swap-exact-out-route"?e.jsxs(b,{children:[e.jsx(s,{children:e.jsxs(S,{children:["Jupiter swap"," ",r.tokenIn&&r.tokenOut?`${r.tokenIn.symbol} → ${r.tokenOut.symbol}`:""]})}),e.jsxs(s,{children:[e.jsx(n,{children:"Quoted in amount"}),e.jsx(i,{children:r.quotedInAmount.toString()})]}),e.jsxs(s,{children:[e.jsx(n,{children:"Amount out"}),e.jsx(i,{children:r.outAmount.toString()})]}),r.mintIn&&e.jsxs(s,{children:[e.jsx(n,{children:"Token in"}),e.jsx(i,{children:e.jsx(d,{address:r.mintIn,url:a})})]}),r.mintOut&&e.jsxs(s,{children:[e.jsx(n,{children:"Token out"}),e.jsx(i,{children:e.jsx(d,{address:r.mintOut,url:a})})]})]},u):e.jsxs(b,{children:[e.jsxs(s,{children:[e.jsx(n,{children:"Program ID"}),e.jsx(i,{children:e.jsx(d,{address:r.program,url:a})})]}),e.jsxs(s,{children:[e.jsx(n,{children:"Data"}),e.jsx(i,{children:r.discriminator})]})]},u))}),e.jsx(s,{style:{marginTop:"0.5rem"},children:e.jsx(q,{as:"button",type:"button",onClick:()=>U(r=>!r),children:E?"View formatted":"View raw"})}),e.jsx(he,{}),w?e.jsx(z,{style:{marginTop:"2rem"},children:w.message}):T?e.jsx(z,{style:{marginTop:"2rem"},children:we}):null,e.jsx(ve,{$useSmallMargins:!(!T&&!w),title:"",address:j,balance:A,errMsg:$||T||w||!v?void 0:"Add funds on Solana to complete transaction."}),e.jsx(ee,{style:{marginTop:"1rem"},loading:f,disabled:C||$,onClick:L,children:k}),e.jsx(me,{})]})};let ve=x(We)`
  ${o=>o.$useSmallMargins?"margin-top: 0.5rem;":"margin-top: 2rem;"}
`,b=x(H)`
  margin-top: 0.5rem;
  border: 1px solid var(--privy-color-foreground-4);
  border-radius: var(--privy-border-radius-sm);
  padding: 0.5rem;
`,we="There was an error preparing your transaction. Your transaction request will likely fail.",be=x.div`
  display: flex;
  width: 100%;
  justify-content: center;
  max-height: 40px;

  > img {
    object-fit: contain;
    border-radius: var(--privy-border-radius-sm);
  }
`,ke=x.span`
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
`,Te=x.span`
  font-size: 14px;
  font-weight: 500;
  color: var(--privy-color-foreground);
`,oe=o=>o?.code===ce.COMPLIANCE_BLOCKED,jr=()=>e.jsxs(gr,{children:[e.jsx(vr,{}),e.jsx(yr,{})]});const Wr=({transactionError:o,chainId:l,onClose:t,onRetry:m,chainType:k,transactionHash:g})=>{let{chains:c}=Ve(),[a,v]=p.useState(!1),{errorCode:w,errorMessage:T}=((j,y)=>{if(j instanceof ze&&j.code===ce.MISSING_MFA_ENROLLMENT)return{errorCode:"MFA enrollment required",errorMessage:j.message};if(y==="ethereum")return oe(j)?{errorCode:"Transaction blocked",errorMessage:j.message}:{errorCode:j.details??j.message,errorMessage:j.shortMessage};let A=j.txSignature,C=j?.transactionMessage||"Something went wrong.";if(Array.isArray(j.logs)){let f=j.logs.find($=>/insufficient (lamports|funds)/gi.test($));f&&(C=f)}return{transactionHash:A,errorMessage:C}})(o,k),M=oe(o),I=(({chains:j,chainId:y,chainType:A,transactionHash:C})=>A==="ethereum"?j.find(f=>f.id===y)?.blockExplorers?.default.url??"https://etherscan.io":function(f,$){return`https://explorer.solana.com/tx/${f}?chain=${$}`}(C||"",y))({chains:c,chainId:l,chainType:k,transactionHash:g});return e.jsxs(e.Fragment,{children:[e.jsx(Z,{onClose:t}),e.jsxs(ur,{children:[e.jsx(jr,{}),e.jsx(pr,{children:w}),e.jsx(fr,{children:M?"This transaction cannot be completed.":"Please try again."}),e.jsxs(le,{children:[e.jsx(ae,{children:"Error message"}),e.jsx(de,{$clickable:!1,children:T})]}),g&&e.jsxs(le,{children:[e.jsx(ae,{children:"Transaction hash"}),e.jsxs(br,{children:["Copy this hash to view details about the transaction on a"," ",e.jsx("u",{children:e.jsx("a",{href:I,children:"block explorer"})}),"."]}),e.jsxs(de,{$clickable:!0,onClick:async()=>{await navigator.clipboard.writeText(g),v(!0)},children:[g,e.jsx(Ir,{clicked:a})]})]}),!M&&e.jsx(wr,{onClick:()=>m({resetNonce:!!g}),children:"Retry transaction"})]}),e.jsx(He,{})]})};let ur=x.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
`,pr=x.span`
  color: var(--privy-color-foreground);
  font-size: 1.125rem;
  font-weight: 500;
  line-height: 1.25rem; /* 111.111% */
  text-align: center;
  margin: 10px;
`,fr=x.span`
  margin-top: 4px;
  margin-bottom: 10px;
  color: var(--privy-color-foreground-3);
  text-align: center;

  font-size: 0.875rem;
  font-style: normal;
  font-weight: 400;
  line-height: 20px; /* 142.857% */
  letter-spacing: -0.008px;
`,gr=x.div`
  position: relative;
  width: 60px;
  height: 60px;
  margin: 10px;
  display: flex;
  justify-content: center;
  align-items: center;
`,yr=x(Qe)`
  position: absolute;
  width: 35px;
  height: 35px;
  color: var(--privy-color-error);
`,vr=x.div`
  position: absolute;
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background-color: var(--privy-color-error);
  opacity: 0.1;
`,wr=x(ee)`
  && {
    margin-top: 24px;
  }
  transition:
    color 350ms ease,
    background-color 350ms ease;
`,ae=x.span`
  width: 100%;
  text-align: left;
  font-size: 0.825rem;
  color: var(--privy-color-foreground);
  padding: 4px;
`,le=x.div`
  width: 100%;
  margin: 5px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
`,br=x.text`
  position: relative;
  width: 100%;
  padding: 5px;
  font-size: 0.8rem;
  color: var(--privy-color-foreground-3);
  text-align: left;
  overflow-wrap: break-word;
`,de=x.span`
  position: relative;
  width: 100%;
  background-color: var(--privy-color-background-2);
  padding: 8px 12px;
  border-radius: 10px;
  margin-top: 5px;
  font-size: 14px;
  color: var(--privy-color-foreground-3);
  text-align: left;
  overflow-wrap: break-word;
  ${o=>o.$clickable&&`cursor: pointer;
  transition: background-color 0.3s;
  padding-right: 45px;

  &:hover {
    background-color: var(--privy-color-foreground-4);
  }`}
`,kr=x(nr)`
  position: absolute;
  top: 13px;
  right: 13px;
  width: 24px;
  height: 24px;
`,Tr=x(Ge)`
  position: absolute;
  top: 13px;
  right: 13px;
  width: 24px;
  height: 24px;
`,Ir=({clicked:o})=>e.jsx(o?Tr:kr,{});export{Wr as h,Jr as n,Ur as r};
