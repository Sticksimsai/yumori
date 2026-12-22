import{d3 as i,d2 as V,el as z,eo as d,ep as E,eq as T,er as U,es as q,d6 as n,et as u,d7 as m}from"./login-lqS3uW46.js";import{a as L,n as R}from"./ModalHeader-DKqCtraU-DIk4kkB_.js";import{r as B}from"./PhoneCountryDropdown-ByTf_otu-WyUP_okc.js";import{n as D}from"./Chip-CZKIKt9K-BS_Nl2xo.js";const G=i.forwardRef((e,v)=>{let w=V(),[y,C]=i.useState(!1),{accountType:k}=z(),[a,p]=i.useState(""),[r,$]=i.useState(e.defaultCountry??w?.intl.defaultCountry??"US"),S=d(a,r),s=E(r),j=T(r),N=U(r),h=!S,[g,x]=i.useState(!1),P=N.length,b=o=>{let t=o.target.value;$(t),p(""),e.onChange&&e.onChange({rawPhoneNumber:a,qualifiedPhoneNumber:u(a,t),countryCode:t,isValid:d(a,r)})},f=(o,t)=>{try{let l=o.replace(/\D/g,"")===a.replace(/\D/g,"")?o:s.input(o);p(l),e.onChange&&e.onChange({rawPhoneNumber:l,qualifiedPhoneNumber:u(o,t),countryCode:t,isValid:d(o,t)})}catch(l){console.error("Error processing phone number:",l)}},c=()=>{x(!0);let o=u(a,r);e.onSubmit({rawPhoneNumber:a,qualifiedPhoneNumber:o,countryCode:r,isValid:d(a,r)}).finally(()=>x(!1))};return i.useEffect(()=>{if(e.defaultValue){let o=q(e.defaultValue);s.reset(),b({target:{value:o.countryCode}}),f(o.phone,o.countryCode)}},[e.defaultValue]),n.jsxs(n.Fragment,{children:[n.jsx(I,{children:n.jsxs(F,{$callingCodeLength:P,$stacked:e.stacked,children:[n.jsx(B,{value:r,onChange:b}),n.jsx("input",{ref:v,id:"phone-number-input",className:"login-method-button",type:"tel",placeholder:j,onFocus:()=>C(!0),onChange:o=>{f(o.target.value,r)},onKeyUp:o=>{o.key==="Enter"&&c()},value:a,autoComplete:"tel"}),k!=="phone"||y||e.hideRecent?e.stacked||e.noIncludeSubmitButton?n.jsx("span",{}):n.jsx(L,{isSubmitting:g,onClick:c,disabled:h,children:"Submit"}):n.jsx(D,{color:"gray",children:"Recent"})]})}),e.stacked&&!e.noIncludeSubmitButton?n.jsx(R,{loading:g,loadingText:null,onClick:c,disabled:h,children:"Submit"}):null]})});let I=m.div`
  width: 100%;
`,F=m.label`
  --country-code-dropdown-width: calc(54px + calc(12 * ${e=>e.$callingCodeLength}px));
  --phone-input-extra-padding-left: calc(12px + calc(3 * ${e=>e.$callingCodeLength}px));
  display: block;
  position: relative;
  width: 100%;

  /* Tablet and Up */
  @media (min-width: 441px) {
    --country-code-dropdown-width: calc(52px + calc(10 * ${e=>e.$callingCodeLength}px));
  }

  && > select {
    font-size: 16px;
    height: 24px;
    position: absolute;
    margin: 13px calc(var(--country-code-dropdown-width) / 4);
    line-height: 24px;
    width: var(--country-code-dropdown-width);
    background-color: var(--privy-color-background);
    background-size: auto;
    background-position-x: right;
    cursor: pointer;

    /* Tablet and Up */
    @media (min-width: 441px) {
      font-size: 14px;
      width: var(--country-code-dropdown-width);
    }

    :focus {
      outline: none;
      box-shadow: none;
    }
  }

  && > input {
    font-size: 16px;
    line-height: 24px;
    color: var(--privy-color-foreground);

    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;

    padding: 12px 88px 12px
      calc(var(--country-code-dropdown-width) + var(--phone-input-extra-padding-left));
    padding-right: ${e=>e.$stacked?"16px":"88px"};
    flex-grow: 1;
    background: var(--privy-color-background);
    border: 1px solid var(--privy-color-foreground-4);
    border-radius: var(--privy-border-radius-md);
    width: 100%;

    :focus {
      outline: none;
      border-color: var(--privy-color-accent);
    }

    :autofill,
    :-webkit-autofill {
      background: var(--privy-color-background);
    }

    /* Tablet and Up */
    @media (min-width: 441px) {
      font-size: 14px;
      padding-right: 78px;
    }
  }

  && > :last-child {
    right: 16px;
    position: absolute;
    top: 50%;
    transform: translate(0, -50%);
  }

  && > button:last-child {
    right: 0;
    line-height: 24px;
    padding: 13px 17px;

    :focus {
      outline: none;
      border-color: var(--privy-color-accent);
    }
  }

  && > input::placeholder {
    color: var(--privy-color-foreground-3);
  }
`;export{G as v};
