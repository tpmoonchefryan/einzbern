var xb=Object.create;var xc=Object.defineProperty;var wb=Object.getOwnPropertyDescriptor;var kb=Object.getOwnPropertyNames;var _b=Object.getPrototypeOf,Sb=Object.prototype.hasOwnProperty;var en=(e,t)=>()=>{try{return t||e((t={exports:{}}).exports,t),t.exports}catch(n){throw t=0,n}},ap=(e,t)=>{for(var n in t)xc(e,n,{get:t[n],enumerable:!0})},Tb=(e,t,n,r)=>{if(t&&typeof t=="object"||typeof t=="function")for(let a of kb(t))!Sb.call(e,a)&&a!==n&&xc(e,a,{get:()=>t[a],enumerable:!(r=wb(t,a))||r.enumerable});return e};var V=(e,t,n)=>(n=e!=null?xb(_b(e)):{},Tb(t||!e||!e.__esModule?xc(n,"default",{value:e,enumerable:!0}):n,e));var gp=en(K=>{"use strict";var kc=Symbol.for("react.transitional.element"),Nb=Symbol.for("react.portal"),Mb=Symbol.for("react.fragment"),Lb=Symbol.for("react.strict_mode"),zb=Symbol.for("react.profiler"),Eb=Symbol.for("react.consumer"),Cb=Symbol.for("react.context"),Rb=Symbol.for("react.forward_ref"),Ab=Symbol.for("react.suspense"),Db=Symbol.for("react.memo"),up=Symbol.for("react.lazy"),lp=Symbol.iterator;function Ob(e){return e===null||typeof e!="object"?null:(e=lp&&e[lp]||e["@@iterator"],typeof e=="function"?e:null)}var dp={isMounted:function(){return!1},enqueueForceUpdate:function(){},enqueueReplaceState:function(){},enqueueSetState:function(){}},pp=Object.assign,fp={};function Ir(e,t,n){this.props=e,this.context=t,this.refs=fp,this.updater=n||dp}Ir.prototype.isReactComponent={};Ir.prototype.setState=function(e,t){if(typeof e!="object"&&typeof e!="function"&&e!=null)throw Error("takes an object of state variables to update or a function which returns an object of state variables.");this.updater.enqueueSetState(this,e,t,"setState")};Ir.prototype.forceUpdate=function(e){this.updater.enqueueForceUpdate(this,e,"forceUpdate")};function hp(){}hp.prototype=Ir.prototype;function _c(e,t,n){this.props=e,this.context=t,this.refs=fp,this.updater=n||dp}var Sc=_c.prototype=new hp;Sc.constructor=_c;pp(Sc,Ir.prototype);Sc.isPureReactComponent=!0;var ip=Array.isArray,Te={H:null,A:null,T:null,S:null,V:null},mp=Object.prototype.hasOwnProperty;function Tc(e,t,n,r,a,l){return n=l.ref,{$$typeof:kc,type:e,key:t,ref:n!==void 0?n:null,props:l}}function Hb(e,t){return Tc(e.type,t,void 0,void 0,void 0,e.props)}function Nc(e){return typeof e=="object"&&e!==null&&e.$$typeof===kc}function Pb(e){var t={"=":"=0",":":"=2"};return"$"+e.replace(/[=:]/g,function(n){return t[n]})}var op=/\/+/g;function wc(e,t){return typeof e=="object"&&e!==null&&e.key!=null?Pb(""+e.key):t.toString(36)}function cp(){}function Bb(e){switch(e.status){case"fulfilled":return e.value;case"rejected":throw e.reason;default:switch(typeof e.status=="string"?e.then(cp,cp):(e.status="pending",e.then(function(t){e.status==="pending"&&(e.status="fulfilled",e.value=t)},function(t){e.status==="pending"&&(e.status="rejected",e.reason=t)})),e.status){case"fulfilled":return e.value;case"rejected":throw e.reason}}throw e}function Gr(e,t,n,r,a){var l=typeof e;(l==="undefined"||l==="boolean")&&(e=null);var i=!1;if(e===null)i=!0;else switch(l){case"bigint":case"string":case"number":i=!0;break;case"object":switch(e.$$typeof){case kc:case Nb:i=!0;break;case up:return i=e._init,Gr(i(e._payload),t,n,r,a)}}if(i)return a=a(e),i=r===""?"."+wc(e,0):r,ip(a)?(n="",i!=null&&(n=i.replace(op,"$&/")+"/"),Gr(a,t,n,"",function(s){return s})):a!=null&&(Nc(a)&&(a=Hb(a,n+(a.key==null||e&&e.key===a.key?"":(""+a.key).replace(op,"$&/")+"/")+i)),t.push(a)),1;i=0;var o=r===""?".":r+":";if(ip(e))for(var c=0;c<e.length;c++)r=e[c],l=o+wc(r,c),i+=Gr(r,t,n,l,a);else if(c=Ob(e),typeof c=="function")for(e=c.call(e),c=0;!(r=e.next()).done;)r=r.value,l=o+wc(r,c++),i+=Gr(r,t,n,l,a);else if(l==="object"){if(typeof e.then=="function")return Gr(Bb(e),t,n,r,a);throw t=String(e),Error("Objects are not valid as a React child (found: "+(t==="[object Object]"?"object with keys {"+Object.keys(e).join(", ")+"}":t)+"). If you meant to render a collection of children, use an array instead.")}return i}function Li(e,t,n){if(e==null)return e;var r=[],a=0;return Gr(e,r,"","",function(l){return t.call(n,l,a++)}),r}function Vb(e){if(e._status===-1){var t=e._result;t=t(),t.then(function(n){(e._status===0||e._status===-1)&&(e._status=1,e._result=n)},function(n){(e._status===0||e._status===-1)&&(e._status=2,e._result=n)}),e._status===-1&&(e._status=0,e._result=t)}if(e._status===1)return e._result.default;throw e._result}var sp=typeof reportError=="function"?reportError:function(e){if(typeof window=="object"&&typeof window.ErrorEvent=="function"){var t=new window.ErrorEvent("error",{bubbles:!0,cancelable:!0,message:typeof e=="object"&&e!==null&&typeof e.message=="string"?String(e.message):String(e),error:e});if(!window.dispatchEvent(t))return}else if(typeof process=="object"&&typeof process.emit=="function"){process.emit("uncaughtException",e);return}console.error(e)};function qb(){}K.Children={map:Li,forEach:function(e,t,n){Li(e,function(){t.apply(this,arguments)},n)},count:function(e){var t=0;return Li(e,function(){t++}),t},toArray:function(e){return Li(e,function(t){return t})||[]},only:function(e){if(!Nc(e))throw Error("React.Children.only expected to receive a single React element child.");return e}};K.Component=Ir;K.Fragment=Mb;K.Profiler=zb;K.PureComponent=_c;K.StrictMode=Lb;K.Suspense=Ab;K.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE=Te;K.__COMPILER_RUNTIME={__proto__:null,c:function(e){return Te.H.useMemoCache(e)}};K.cache=function(e){return function(){return e.apply(null,arguments)}};K.cloneElement=function(e,t,n){if(e==null)throw Error("The argument must be a React element, but you passed "+e+".");var r=pp({},e.props),a=e.key,l=void 0;if(t!=null)for(i in t.ref!==void 0&&(l=void 0),t.key!==void 0&&(a=""+t.key),t)!mp.call(t,i)||i==="key"||i==="__self"||i==="__source"||i==="ref"&&t.ref===void 0||(r[i]=t[i]);var i=arguments.length-2;if(i===1)r.children=n;else if(1<i){for(var o=Array(i),c=0;c<i;c++)o[c]=arguments[c+2];r.children=o}return Tc(e.type,a,void 0,void 0,l,r)};K.createContext=function(e){return e={$$typeof:Cb,_currentValue:e,_currentValue2:e,_threadCount:0,Provider:null,Consumer:null},e.Provider=e,e.Consumer={$$typeof:Eb,_context:e},e};K.createElement=function(e,t,n){var r,a={},l=null;if(t!=null)for(r in t.key!==void 0&&(l=""+t.key),t)mp.call(t,r)&&r!=="key"&&r!=="__self"&&r!=="__source"&&(a[r]=t[r]);var i=arguments.length-2;if(i===1)a.children=n;else if(1<i){for(var o=Array(i),c=0;c<i;c++)o[c]=arguments[c+2];a.children=o}if(e&&e.defaultProps)for(r in i=e.defaultProps,i)a[r]===void 0&&(a[r]=i[r]);return Tc(e,l,void 0,void 0,null,a)};K.createRef=function(){return{current:null}};K.forwardRef=function(e){return{$$typeof:Rb,render:e}};K.isValidElement=Nc;K.lazy=function(e){return{$$typeof:up,_payload:{_status:-1,_result:e},_init:Vb}};K.memo=function(e,t){return{$$typeof:Db,type:e,compare:t===void 0?null:t}};K.startTransition=function(e){var t=Te.T,n={};Te.T=n;try{var r=e(),a=Te.S;a!==null&&a(n,r),typeof r=="object"&&r!==null&&typeof r.then=="function"&&r.then(qb,sp)}catch(l){sp(l)}finally{Te.T=t}};K.unstable_useCacheRefresh=function(){return Te.H.useCacheRefresh()};K.use=function(e){return Te.H.use(e)};K.useActionState=function(e,t,n){return Te.H.useActionState(e,t,n)};K.useCallback=function(e,t){return Te.H.useCallback(e,t)};K.useContext=function(e){return Te.H.useContext(e)};K.useDebugValue=function(){};K.useDeferredValue=function(e,t){return Te.H.useDeferredValue(e,t)};K.useEffect=function(e,t,n){var r=Te.H;if(typeof n=="function")throw Error("useEffect CRUD overload is not enabled in this build of React.");return r.useEffect(e,t)};K.useId=function(){return Te.H.useId()};K.useImperativeHandle=function(e,t,n){return Te.H.useImperativeHandle(e,t,n)};K.useInsertionEffect=function(e,t){return Te.H.useInsertionEffect(e,t)};K.useLayoutEffect=function(e,t){return Te.H.useLayoutEffect(e,t)};K.useMemo=function(e,t){return Te.H.useMemo(e,t)};K.useOptimistic=function(e,t){return Te.H.useOptimistic(e,t)};K.useReducer=function(e,t,n){return Te.H.useReducer(e,t,n)};K.useRef=function(e){return Te.H.useRef(e)};K.useState=function(e){return Te.H.useState(e)};K.useSyncExternalStore=function(e,t,n){return Te.H.useSyncExternalStore(e,t,n)};K.useTransition=function(){return Te.H.useTransition()};K.version="19.1.0"});var Ae=en((J1,vp)=>{"use strict";vp.exports=gp()});var Mp=en(Ne=>{"use strict";function Ec(e,t){var n=e.length;e.push(t);e:for(;0<n;){var r=n-1>>>1,a=e[r];if(0<zi(a,t))e[r]=t,e[n]=a,n=r;else break e}}function tn(e){return e.length===0?null:e[0]}function Ci(e){if(e.length===0)return null;var t=e[0],n=e.pop();if(n!==t){e[0]=n;e:for(var r=0,a=e.length,l=a>>>1;r<l;){var i=2*(r+1)-1,o=e[i],c=i+1,s=e[c];if(0>zi(o,n))c<a&&0>zi(s,o)?(e[r]=s,e[c]=n,r=c):(e[r]=o,e[i]=n,r=i);else if(c<a&&0>zi(s,n))e[r]=s,e[c]=n,r=c;else break e}}return t}function zi(e,t){var n=e.sortIndex-t.sortIndex;return n!==0?n:e.id-t.id}Ne.unstable_now=void 0;typeof performance=="object"&&typeof performance.now=="function"?(bp=performance,Ne.unstable_now=function(){return bp.now()}):(Mc=Date,yp=Mc.now(),Ne.unstable_now=function(){return Mc.now()-yp});var bp,Mc,yp,vn=[],Pn=[],Ub=1,At=null,nt=3,Cc=!1,al=!1,ll=!1,Rc=!1,kp=typeof setTimeout=="function"?setTimeout:null,_p=typeof clearTimeout=="function"?clearTimeout:null,xp=typeof setImmediate<"u"?setImmediate:null;function Ei(e){for(var t=tn(Pn);t!==null;){if(t.callback===null)Ci(Pn);else if(t.startTime<=e)Ci(Pn),t.sortIndex=t.expirationTime,Ec(vn,t);else break;t=tn(Pn)}}function Ac(e){if(ll=!1,Ei(e),!al)if(tn(vn)!==null)al=!0,Yr||(Yr=!0,jr());else{var t=tn(Pn);t!==null&&Dc(Ac,t.startTime-e)}}var Yr=!1,il=-1,Sp=5,Tp=-1;function Np(){return Rc?!0:!(Ne.unstable_now()-Tp<Sp)}function Lc(){if(Rc=!1,Yr){var e=Ne.unstable_now();Tp=e;var t=!0;try{e:{al=!1,ll&&(ll=!1,_p(il),il=-1),Cc=!0;var n=nt;try{t:{for(Ei(e),At=tn(vn);At!==null&&!(At.expirationTime>e&&Np());){var r=At.callback;if(typeof r=="function"){At.callback=null,nt=At.priorityLevel;var a=r(At.expirationTime<=e);if(e=Ne.unstable_now(),typeof a=="function"){At.callback=a,Ei(e),t=!0;break t}At===tn(vn)&&Ci(vn),Ei(e)}else Ci(vn);At=tn(vn)}if(At!==null)t=!0;else{var l=tn(Pn);l!==null&&Dc(Ac,l.startTime-e),t=!1}}break e}finally{At=null,nt=n,Cc=!1}t=void 0}}finally{t?jr():Yr=!1}}}var jr;typeof xp=="function"?jr=function(){xp(Lc)}:typeof MessageChannel<"u"?(zc=new MessageChannel,wp=zc.port2,zc.port1.onmessage=Lc,jr=function(){wp.postMessage(null)}):jr=function(){kp(Lc,0)};var zc,wp;function Dc(e,t){il=kp(function(){e(Ne.unstable_now())},t)}Ne.unstable_IdlePriority=5;Ne.unstable_ImmediatePriority=1;Ne.unstable_LowPriority=4;Ne.unstable_NormalPriority=3;Ne.unstable_Profiling=null;Ne.unstable_UserBlockingPriority=2;Ne.unstable_cancelCallback=function(e){e.callback=null};Ne.unstable_forceFrameRate=function(e){0>e||125<e?console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported"):Sp=0<e?Math.floor(1e3/e):5};Ne.unstable_getCurrentPriorityLevel=function(){return nt};Ne.unstable_next=function(e){switch(nt){case 1:case 2:case 3:var t=3;break;default:t=nt}var n=nt;nt=t;try{return e()}finally{nt=n}};Ne.unstable_requestPaint=function(){Rc=!0};Ne.unstable_runWithPriority=function(e,t){switch(e){case 1:case 2:case 3:case 4:case 5:break;default:e=3}var n=nt;nt=e;try{return t()}finally{nt=n}};Ne.unstable_scheduleCallback=function(e,t,n){var r=Ne.unstable_now();switch(typeof n=="object"&&n!==null?(n=n.delay,n=typeof n=="number"&&0<n?r+n:r):n=r,e){case 1:var a=-1;break;case 2:a=250;break;case 5:a=1073741823;break;case 4:a=1e4;break;default:a=5e3}return a=n+a,e={id:Ub++,callback:t,priorityLevel:e,startTime:n,expirationTime:a,sortIndex:-1},n>r?(e.sortIndex=n,Ec(Pn,e),tn(vn)===null&&e===tn(Pn)&&(ll?(_p(il),il=-1):ll=!0,Dc(Ac,n-r))):(e.sortIndex=a,Ec(vn,e),al||Cc||(al=!0,Yr||(Yr=!0,jr()))),e};Ne.unstable_shouldYield=Np;Ne.unstable_wrapCallback=function(e){var t=nt;return function(){var n=nt;nt=t;try{return e.apply(this,arguments)}finally{nt=n}}}});var zp=en((ew,Lp)=>{"use strict";Lp.exports=Mp()});var Cp=en(ct=>{"use strict";var Gb=Ae();function Ep(e){var t="https://react.dev/errors/"+e;if(1<arguments.length){t+="?args[]="+encodeURIComponent(arguments[1]);for(var n=2;n<arguments.length;n++)t+="&args[]="+encodeURIComponent(arguments[n])}return"Minified React error #"+e+"; visit "+t+" for the full message or use the non-minified dev environment for full errors and additional helpful warnings."}function Bn(){}var ot={d:{f:Bn,r:function(){throw Error(Ep(522))},D:Bn,C:Bn,L:Bn,m:Bn,X:Bn,S:Bn,M:Bn},p:0,findDOMNode:null},Ib=Symbol.for("react.portal");function jb(e,t,n){var r=3<arguments.length&&arguments[3]!==void 0?arguments[3]:null;return{$$typeof:Ib,key:r==null?null:""+r,children:e,containerInfo:t,implementation:n}}var ol=Gb.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;function Ri(e,t){if(e==="font")return"";if(typeof t=="string")return t==="use-credentials"?t:""}ct.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE=ot;ct.createPortal=function(e,t){var n=2<arguments.length&&arguments[2]!==void 0?arguments[2]:null;if(!t||t.nodeType!==1&&t.nodeType!==9&&t.nodeType!==11)throw Error(Ep(299));return jb(e,t,null,n)};ct.flushSync=function(e){var t=ol.T,n=ot.p;try{if(ol.T=null,ot.p=2,e)return e()}finally{ol.T=t,ot.p=n,ot.d.f()}};ct.preconnect=function(e,t){typeof e=="string"&&(t?(t=t.crossOrigin,t=typeof t=="string"?t==="use-credentials"?t:"":void 0):t=null,ot.d.C(e,t))};ct.prefetchDNS=function(e){typeof e=="string"&&ot.d.D(e)};ct.preinit=function(e,t){if(typeof e=="string"&&t&&typeof t.as=="string"){var n=t.as,r=Ri(n,t.crossOrigin),a=typeof t.integrity=="string"?t.integrity:void 0,l=typeof t.fetchPriority=="string"?t.fetchPriority:void 0;n==="style"?ot.d.S(e,typeof t.precedence=="string"?t.precedence:void 0,{crossOrigin:r,integrity:a,fetchPriority:l}):n==="script"&&ot.d.X(e,{crossOrigin:r,integrity:a,fetchPriority:l,nonce:typeof t.nonce=="string"?t.nonce:void 0})}};ct.preinitModule=function(e,t){if(typeof e=="string")if(typeof t=="object"&&t!==null){if(t.as==null||t.as==="script"){var n=Ri(t.as,t.crossOrigin);ot.d.M(e,{crossOrigin:n,integrity:typeof t.integrity=="string"?t.integrity:void 0,nonce:typeof t.nonce=="string"?t.nonce:void 0})}}else t==null&&ot.d.M(e)};ct.preload=function(e,t){if(typeof e=="string"&&typeof t=="object"&&t!==null&&typeof t.as=="string"){var n=t.as,r=Ri(n,t.crossOrigin);ot.d.L(e,n,{crossOrigin:r,integrity:typeof t.integrity=="string"?t.integrity:void 0,nonce:typeof t.nonce=="string"?t.nonce:void 0,type:typeof t.type=="string"?t.type:void 0,fetchPriority:typeof t.fetchPriority=="string"?t.fetchPriority:void 0,referrerPolicy:typeof t.referrerPolicy=="string"?t.referrerPolicy:void 0,imageSrcSet:typeof t.imageSrcSet=="string"?t.imageSrcSet:void 0,imageSizes:typeof t.imageSizes=="string"?t.imageSizes:void 0,media:typeof t.media=="string"?t.media:void 0})}};ct.preloadModule=function(e,t){if(typeof e=="string")if(t){var n=Ri(t.as,t.crossOrigin);ot.d.m(e,{as:typeof t.as=="string"&&t.as!=="script"?t.as:void 0,crossOrigin:n,integrity:typeof t.integrity=="string"?t.integrity:void 0})}else ot.d.m(e)};ct.requestFormReset=function(e){ot.d.r(e)};ct.unstable_batchedUpdates=function(e,t){return e(t)};ct.useFormState=function(e,t,n){return ol.H.useFormState(e,t,n)};ct.useFormStatus=function(){return ol.H.useHostTransitionStatus()};ct.version="19.1.0"});var Ai=en((nw,Ap)=>{"use strict";function Rp(){if(!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__>"u"||typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE!="function"))try{__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(Rp)}catch(e){console.error(e)}}Rp(),Ap.exports=Cp()});var Hg=en(nc=>{"use strict";var Qe=zp(),nh=Ae(),Yb=Ai();function T(e){var t="https://react.dev/errors/"+e;if(1<arguments.length){t+="?args[]="+encodeURIComponent(arguments[1]);for(var n=2;n<arguments.length;n++)t+="&args[]="+encodeURIComponent(arguments[n])}return"Minified React error #"+e+"; visit "+t+" for the full message or use the non-minified dev environment for full errors and additional helpful warnings."}function rh(e){return!(!e||e.nodeType!==1&&e.nodeType!==9&&e.nodeType!==11)}function $l(e){var t=e,n=e;if(e.alternate)for(;t.return;)t=t.return;else{e=t;do t=e,(t.flags&4098)!==0&&(n=t.return),e=t.return;while(e)}return t.tag===3?n:null}function ah(e){if(e.tag===13){var t=e.memoizedState;if(t===null&&(e=e.alternate,e!==null&&(t=e.memoizedState)),t!==null)return t.dehydrated}return null}function Dp(e){if($l(e)!==e)throw Error(T(188))}function Kb(e){var t=e.alternate;if(!t){if(t=$l(e),t===null)throw Error(T(188));return t!==e?null:e}for(var n=e,r=t;;){var a=n.return;if(a===null)break;var l=a.alternate;if(l===null){if(r=a.return,r!==null){n=r;continue}break}if(a.child===l.child){for(l=a.child;l;){if(l===n)return Dp(a),e;if(l===r)return Dp(a),t;l=l.sibling}throw Error(T(188))}if(n.return!==r.return)n=a,r=l;else{for(var i=!1,o=a.child;o;){if(o===n){i=!0,n=a,r=l;break}if(o===r){i=!0,r=a,n=l;break}o=o.sibling}if(!i){for(o=l.child;o;){if(o===n){i=!0,n=l,r=a;break}if(o===r){i=!0,r=l,n=a;break}o=o.sibling}if(!i)throw Error(T(189))}}if(n.alternate!==r)throw Error(T(190))}if(n.tag!==3)throw Error(T(188));return n.stateNode.current===n?e:t}function lh(e){var t=e.tag;if(t===5||t===26||t===27||t===6)return e;for(e=e.child;e!==null;){if(t=lh(e),t!==null)return t;e=e.sibling}return null}var _e=Object.assign,Qb=Symbol.for("react.element"),Di=Symbol.for("react.transitional.element"),gl=Symbol.for("react.portal"),Jr=Symbol.for("react.fragment"),ih=Symbol.for("react.strict_mode"),ps=Symbol.for("react.profiler"),$b=Symbol.for("react.provider"),oh=Symbol.for("react.consumer"),kn=Symbol.for("react.context"),ou=Symbol.for("react.forward_ref"),fs=Symbol.for("react.suspense"),hs=Symbol.for("react.suspense_list"),cu=Symbol.for("react.memo"),Un=Symbol.for("react.lazy"),ms=Symbol.for("react.activity"),Xb=Symbol.for("react.memo_cache_sentinel"),Op=Symbol.iterator;function cl(e){return e===null||typeof e!="object"?null:(e=Op&&e[Op]||e["@@iterator"],typeof e=="function"?e:null)}var Zb=Symbol.for("react.client.reference");function gs(e){if(e==null)return null;if(typeof e=="function")return e.$$typeof===Zb?null:e.displayName||e.name||null;if(typeof e=="string")return e;switch(e){case Jr:return"Fragment";case ps:return"Profiler";case ih:return"StrictMode";case fs:return"Suspense";case hs:return"SuspenseList";case ms:return"Activity"}if(typeof e=="object")switch(e.$$typeof){case gl:return"Portal";case kn:return(e.displayName||"Context")+".Provider";case oh:return(e._context.displayName||"Context")+".Consumer";case ou:var t=e.render;return e=e.displayName,e||(e=t.displayName||t.name||"",e=e!==""?"ForwardRef("+e+")":"ForwardRef"),e;case cu:return t=e.displayName||null,t!==null?t:gs(e.type)||"Memo";case Un:t=e._payload,e=e._init;try{return gs(e(t))}catch{}}return null}var vl=Array.isArray,G=nh.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE,se=Yb.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE,yr={pending:!1,data:null,method:null,action:null},vs=[],Wr=-1;function sn(e){return{current:e}}function Je(e){0>Wr||(e.current=vs[Wr],vs[Wr]=null,Wr--)}function Le(e,t){Wr++,vs[Wr]=e.current,e.current=t}var ln=sn(null),Dl=sn(null),Fn=sn(null),uo=sn(null);function po(e,t){switch(Le(Fn,t),Le(Dl,e),Le(ln,null),t.nodeType){case 9:case 11:e=(e=t.documentElement)&&(e=e.namespaceURI)?Gf(e):0;break;default:if(e=t.tagName,t=t.namespaceURI)t=Gf(t),e=Sg(t,e);else switch(e){case"svg":e=1;break;case"math":e=2;break;default:e=0}}Je(ln),Le(ln,e)}function ba(){Je(ln),Je(Dl),Je(Fn)}function bs(e){e.memoizedState!==null&&Le(uo,e);var t=ln.current,n=Sg(t,e.type);t!==n&&(Le(Dl,e),Le(ln,n))}function fo(e){Dl.current===e&&(Je(ln),Je(Dl)),uo.current===e&&(Je(uo),jl._currentValue=yr)}var ys=Object.prototype.hasOwnProperty,su=Qe.unstable_scheduleCallback,Oc=Qe.unstable_cancelCallback,Fb=Qe.unstable_shouldYield,Jb=Qe.unstable_requestPaint,on=Qe.unstable_now,Wb=Qe.unstable_getCurrentPriorityLevel,ch=Qe.unstable_ImmediatePriority,sh=Qe.unstable_UserBlockingPriority,ho=Qe.unstable_NormalPriority,ey=Qe.unstable_LowPriority,uh=Qe.unstable_IdlePriority,ty=Qe.log,ny=Qe.unstable_setDisableYieldValue,Xl=null,Tt=null;function Qn(e){if(typeof ty=="function"&&ny(e),Tt&&typeof Tt.setStrictMode=="function")try{Tt.setStrictMode(Xl,e)}catch{}}var Nt=Math.clz32?Math.clz32:ly,ry=Math.log,ay=Math.LN2;function ly(e){return e>>>=0,e===0?32:31-(ry(e)/ay|0)|0}var Oi=256,Hi=4194304;function gr(e){var t=e&42;if(t!==0)return t;switch(e&-e){case 1:return 1;case 2:return 2;case 4:return 4;case 8:return 8;case 16:return 16;case 32:return 32;case 64:return 64;case 128:return 128;case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:return e&4194048;case 4194304:case 8388608:case 16777216:case 33554432:return e&62914560;case 67108864:return 67108864;case 134217728:return 134217728;case 268435456:return 268435456;case 536870912:return 536870912;case 1073741824:return 0;default:return e}}function Uo(e,t,n){var r=e.pendingLanes;if(r===0)return 0;var a=0,l=e.suspendedLanes,i=e.pingedLanes;e=e.warmLanes;var o=r&134217727;return o!==0?(r=o&~l,r!==0?a=gr(r):(i&=o,i!==0?a=gr(i):n||(n=o&~e,n!==0&&(a=gr(n))))):(o=r&~l,o!==0?a=gr(o):i!==0?a=gr(i):n||(n=r&~e,n!==0&&(a=gr(n)))),a===0?0:t!==0&&t!==a&&(t&l)===0&&(l=a&-a,n=t&-t,l>=n||l===32&&(n&4194048)!==0)?t:a}function Zl(e,t){return(e.pendingLanes&~(e.suspendedLanes&~e.pingedLanes)&t)===0}function iy(e,t){switch(e){case 1:case 2:case 4:case 8:case 64:return t+250;case 16:case 32:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:return t+5e3;case 4194304:case 8388608:case 16777216:case 33554432:return-1;case 67108864:case 134217728:case 268435456:case 536870912:case 1073741824:return-1;default:return-1}}function dh(){var e=Oi;return Oi<<=1,(Oi&4194048)===0&&(Oi=256),e}function ph(){var e=Hi;return Hi<<=1,(Hi&62914560)===0&&(Hi=4194304),e}function Hc(e){for(var t=[],n=0;31>n;n++)t.push(e);return t}function Fl(e,t){e.pendingLanes|=t,t!==268435456&&(e.suspendedLanes=0,e.pingedLanes=0,e.warmLanes=0)}function oy(e,t,n,r,a,l){var i=e.pendingLanes;e.pendingLanes=n,e.suspendedLanes=0,e.pingedLanes=0,e.warmLanes=0,e.expiredLanes&=n,e.entangledLanes&=n,e.errorRecoveryDisabledLanes&=n,e.shellSuspendCounter=0;var o=e.entanglements,c=e.expirationTimes,s=e.hiddenUpdates;for(n=i&~n;0<n;){var f=31-Nt(n),h=1<<f;o[f]=0,c[f]=-1;var u=s[f];if(u!==null)for(s[f]=null,f=0;f<u.length;f++){var p=u[f];p!==null&&(p.lane&=-536870913)}n&=~h}r!==0&&fh(e,r,0),l!==0&&a===0&&e.tag!==0&&(e.suspendedLanes|=l&~(i&~t))}function fh(e,t,n){e.pendingLanes|=t,e.suspendedLanes&=~t;var r=31-Nt(t);e.entangledLanes|=t,e.entanglements[r]=e.entanglements[r]|1073741824|n&4194090}function hh(e,t){var n=e.entangledLanes|=t;for(e=e.entanglements;n;){var r=31-Nt(n),a=1<<r;a&t|e[r]&t&&(e[r]|=t),n&=~a}}function uu(e){switch(e){case 2:e=1;break;case 8:e=4;break;case 32:e=16;break;case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:case 4194304:case 8388608:case 16777216:case 33554432:e=128;break;case 268435456:e=134217728;break;default:e=0}return e}function du(e){return e&=-e,2<e?8<e?(e&134217727)!==0?32:268435456:8:2}function mh(){var e=se.p;return e!==0?e:(e=window.event,e===void 0?32:Dg(e.type))}function cy(e,t){var n=se.p;try{return se.p=e,t()}finally{se.p=n}}var cr=Math.random().toString(36).slice(2),rt="__reactFiber$"+cr,mt="__reactProps$"+cr,za="__reactContainer$"+cr,xs="__reactEvents$"+cr,sy="__reactListeners$"+cr,uy="__reactHandles$"+cr,Hp="__reactResources$"+cr,Jl="__reactMarker$"+cr;function pu(e){delete e[rt],delete e[mt],delete e[xs],delete e[sy],delete e[uy]}function ea(e){var t=e[rt];if(t)return t;for(var n=e.parentNode;n;){if(t=n[za]||n[rt]){if(n=t.alternate,t.child!==null||n!==null&&n.child!==null)for(e=Yf(e);e!==null;){if(n=e[rt])return n;e=Yf(e)}return t}e=n,n=e.parentNode}return null}function Ea(e){if(e=e[rt]||e[za]){var t=e.tag;if(t===5||t===6||t===13||t===26||t===27||t===3)return e}return null}function bl(e){var t=e.tag;if(t===5||t===26||t===27||t===6)return e.stateNode;throw Error(T(33))}function ua(e){var t=e[Hp];return t||(t=e[Hp]={hoistableStyles:new Map,hoistableScripts:new Map}),t}function Ze(e){e[Jl]=!0}var gh=new Set,vh={};function Er(e,t){ya(e,t),ya(e+"Capture",t)}function ya(e,t){for(vh[e]=t,e=0;e<t.length;e++)gh.add(t[e])}var dy=RegExp("^[:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD][:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\-.0-9\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*$"),Pp={},Bp={};function py(e){return ys.call(Bp,e)?!0:ys.call(Pp,e)?!1:dy.test(e)?Bp[e]=!0:(Pp[e]=!0,!1)}function Fi(e,t,n){if(py(t))if(n===null)e.removeAttribute(t);else{switch(typeof n){case"undefined":case"function":case"symbol":e.removeAttribute(t);return;case"boolean":var r=t.toLowerCase().slice(0,5);if(r!=="data-"&&r!=="aria-"){e.removeAttribute(t);return}}e.setAttribute(t,""+n)}}function Pi(e,t,n){if(n===null)e.removeAttribute(t);else{switch(typeof n){case"undefined":case"function":case"symbol":case"boolean":e.removeAttribute(t);return}e.setAttribute(t,""+n)}}function bn(e,t,n,r){if(r===null)e.removeAttribute(n);else{switch(typeof r){case"undefined":case"function":case"symbol":case"boolean":e.removeAttribute(n);return}e.setAttributeNS(t,n,""+r)}}var Pc,Vp;function Xr(e){if(Pc===void 0)try{throw Error()}catch(n){var t=n.stack.trim().match(/\n( *(at )?)/);Pc=t&&t[1]||"",Vp=-1<n.stack.indexOf(`
    at`)?" (<anonymous>)":-1<n.stack.indexOf("@")?"@unknown:0:0":""}return`
`+Pc+e+Vp}var Bc=!1;function Vc(e,t){if(!e||Bc)return"";Bc=!0;var n=Error.prepareStackTrace;Error.prepareStackTrace=void 0;try{var r={DetermineComponentFrameRoot:function(){try{if(t){var h=function(){throw Error()};if(Object.defineProperty(h.prototype,"props",{set:function(){throw Error()}}),typeof Reflect=="object"&&Reflect.construct){try{Reflect.construct(h,[])}catch(p){var u=p}Reflect.construct(e,[],h)}else{try{h.call()}catch(p){u=p}e.call(h.prototype)}}else{try{throw Error()}catch(p){u=p}(h=e())&&typeof h.catch=="function"&&h.catch(function(){})}}catch(p){if(p&&u&&typeof p.stack=="string")return[p.stack,u.stack]}return[null,null]}};r.DetermineComponentFrameRoot.displayName="DetermineComponentFrameRoot";var a=Object.getOwnPropertyDescriptor(r.DetermineComponentFrameRoot,"name");a&&a.configurable&&Object.defineProperty(r.DetermineComponentFrameRoot,"name",{value:"DetermineComponentFrameRoot"});var l=r.DetermineComponentFrameRoot(),i=l[0],o=l[1];if(i&&o){var c=i.split(`
`),s=o.split(`
`);for(a=r=0;r<c.length&&!c[r].includes("DetermineComponentFrameRoot");)r++;for(;a<s.length&&!s[a].includes("DetermineComponentFrameRoot");)a++;if(r===c.length||a===s.length)for(r=c.length-1,a=s.length-1;1<=r&&0<=a&&c[r]!==s[a];)a--;for(;1<=r&&0<=a;r--,a--)if(c[r]!==s[a]){if(r!==1||a!==1)do if(r--,a--,0>a||c[r]!==s[a]){var f=`
`+c[r].replace(" at new "," at ");return e.displayName&&f.includes("<anonymous>")&&(f=f.replace("<anonymous>",e.displayName)),f}while(1<=r&&0<=a);break}}}finally{Bc=!1,Error.prepareStackTrace=n}return(n=e?e.displayName||e.name:"")?Xr(n):""}function fy(e){switch(e.tag){case 26:case 27:case 5:return Xr(e.type);case 16:return Xr("Lazy");case 13:return Xr("Suspense");case 19:return Xr("SuspenseList");case 0:case 15:return Vc(e.type,!1);case 11:return Vc(e.type.render,!1);case 1:return Vc(e.type,!0);case 31:return Xr("Activity");default:return""}}function qp(e){try{var t="";do t+=fy(e),e=e.return;while(e);return t}catch(n){return`
Error generating stack: `+n.message+`
`+n.stack}}function Ot(e){switch(typeof e){case"bigint":case"boolean":case"number":case"string":case"undefined":return e;case"object":return e;default:return""}}function bh(e){var t=e.type;return(e=e.nodeName)&&e.toLowerCase()==="input"&&(t==="checkbox"||t==="radio")}function hy(e){var t=bh(e)?"checked":"value",n=Object.getOwnPropertyDescriptor(e.constructor.prototype,t),r=""+e[t];if(!e.hasOwnProperty(t)&&typeof n<"u"&&typeof n.get=="function"&&typeof n.set=="function"){var a=n.get,l=n.set;return Object.defineProperty(e,t,{configurable:!0,get:function(){return a.call(this)},set:function(i){r=""+i,l.call(this,i)}}),Object.defineProperty(e,t,{enumerable:n.enumerable}),{getValue:function(){return r},setValue:function(i){r=""+i},stopTracking:function(){e._valueTracker=null,delete e[t]}}}}function mo(e){e._valueTracker||(e._valueTracker=hy(e))}function yh(e){if(!e)return!1;var t=e._valueTracker;if(!t)return!0;var n=t.getValue(),r="";return e&&(r=bh(e)?e.checked?"true":"false":e.value),e=r,e!==n?(t.setValue(e),!0):!1}function go(e){if(e=e||(typeof document<"u"?document:void 0),typeof e>"u")return null;try{return e.activeElement||e.body}catch{return e.body}}var my=/[\n"\\]/g;function Bt(e){return e.replace(my,function(t){return"\\"+t.charCodeAt(0).toString(16)+" "})}function ws(e,t,n,r,a,l,i,o){e.name="",i!=null&&typeof i!="function"&&typeof i!="symbol"&&typeof i!="boolean"?e.type=i:e.removeAttribute("type"),t!=null?i==="number"?(t===0&&e.value===""||e.value!=t)&&(e.value=""+Ot(t)):e.value!==""+Ot(t)&&(e.value=""+Ot(t)):i!=="submit"&&i!=="reset"||e.removeAttribute("value"),t!=null?ks(e,i,Ot(t)):n!=null?ks(e,i,Ot(n)):r!=null&&e.removeAttribute("value"),a==null&&l!=null&&(e.defaultChecked=!!l),a!=null&&(e.checked=a&&typeof a!="function"&&typeof a!="symbol"),o!=null&&typeof o!="function"&&typeof o!="symbol"&&typeof o!="boolean"?e.name=""+Ot(o):e.removeAttribute("name")}function xh(e,t,n,r,a,l,i,o){if(l!=null&&typeof l!="function"&&typeof l!="symbol"&&typeof l!="boolean"&&(e.type=l),t!=null||n!=null){if(!(l!=="submit"&&l!=="reset"||t!=null))return;n=n!=null?""+Ot(n):"",t=t!=null?""+Ot(t):n,o||t===e.value||(e.value=t),e.defaultValue=t}r=r??a,r=typeof r!="function"&&typeof r!="symbol"&&!!r,e.checked=o?e.checked:!!r,e.defaultChecked=!!r,i!=null&&typeof i!="function"&&typeof i!="symbol"&&typeof i!="boolean"&&(e.name=i)}function ks(e,t,n){t==="number"&&go(e.ownerDocument)===e||e.defaultValue===""+n||(e.defaultValue=""+n)}function da(e,t,n,r){if(e=e.options,t){t={};for(var a=0;a<n.length;a++)t["$"+n[a]]=!0;for(n=0;n<e.length;n++)a=t.hasOwnProperty("$"+e[n].value),e[n].selected!==a&&(e[n].selected=a),a&&r&&(e[n].defaultSelected=!0)}else{for(n=""+Ot(n),t=null,a=0;a<e.length;a++){if(e[a].value===n){e[a].selected=!0,r&&(e[a].defaultSelected=!0);return}t!==null||e[a].disabled||(t=e[a])}t!==null&&(t.selected=!0)}}function wh(e,t,n){if(t!=null&&(t=""+Ot(t),t!==e.value&&(e.value=t),n==null)){e.defaultValue!==t&&(e.defaultValue=t);return}e.defaultValue=n!=null?""+Ot(n):""}function kh(e,t,n,r){if(t==null){if(r!=null){if(n!=null)throw Error(T(92));if(vl(r)){if(1<r.length)throw Error(T(93));r=r[0]}n=r}n==null&&(n=""),t=n}n=Ot(t),e.defaultValue=n,r=e.textContent,r===n&&r!==""&&r!==null&&(e.value=r)}function xa(e,t){if(t){var n=e.firstChild;if(n&&n===e.lastChild&&n.nodeType===3){n.nodeValue=t;return}}e.textContent=t}var gy=new Set("animationIterationCount aspectRatio borderImageOutset borderImageSlice borderImageWidth boxFlex boxFlexGroup boxOrdinalGroup columnCount columns flex flexGrow flexPositive flexShrink flexNegative flexOrder gridArea gridRow gridRowEnd gridRowSpan gridRowStart gridColumn gridColumnEnd gridColumnSpan gridColumnStart fontWeight lineClamp lineHeight opacity order orphans scale tabSize widows zIndex zoom fillOpacity floodOpacity stopOpacity strokeDasharray strokeDashoffset strokeMiterlimit strokeOpacity strokeWidth MozAnimationIterationCount MozBoxFlex MozBoxFlexGroup MozLineClamp msAnimationIterationCount msFlex msZoom msFlexGrow msFlexNegative msFlexOrder msFlexPositive msFlexShrink msGridColumn msGridColumnSpan msGridRow msGridRowSpan WebkitAnimationIterationCount WebkitBoxFlex WebKitBoxFlexGroup WebkitBoxOrdinalGroup WebkitColumnCount WebkitColumns WebkitFlex WebkitFlexGrow WebkitFlexPositive WebkitFlexShrink WebkitLineClamp".split(" "));function Up(e,t,n){var r=t.indexOf("--")===0;n==null||typeof n=="boolean"||n===""?r?e.setProperty(t,""):t==="float"?e.cssFloat="":e[t]="":r?e.setProperty(t,n):typeof n!="number"||n===0||gy.has(t)?t==="float"?e.cssFloat=n:e[t]=(""+n).trim():e[t]=n+"px"}function _h(e,t,n){if(t!=null&&typeof t!="object")throw Error(T(62));if(e=e.style,n!=null){for(var r in n)!n.hasOwnProperty(r)||t!=null&&t.hasOwnProperty(r)||(r.indexOf("--")===0?e.setProperty(r,""):r==="float"?e.cssFloat="":e[r]="");for(var a in t)r=t[a],t.hasOwnProperty(a)&&n[a]!==r&&Up(e,a,r)}else for(var l in t)t.hasOwnProperty(l)&&Up(e,l,t[l])}function fu(e){if(e.indexOf("-")===-1)return!1;switch(e){case"annotation-xml":case"color-profile":case"font-face":case"font-face-src":case"font-face-uri":case"font-face-format":case"font-face-name":case"missing-glyph":return!1;default:return!0}}var vy=new Map([["acceptCharset","accept-charset"],["htmlFor","for"],["httpEquiv","http-equiv"],["crossOrigin","crossorigin"],["accentHeight","accent-height"],["alignmentBaseline","alignment-baseline"],["arabicForm","arabic-form"],["baselineShift","baseline-shift"],["capHeight","cap-height"],["clipPath","clip-path"],["clipRule","clip-rule"],["colorInterpolation","color-interpolation"],["colorInterpolationFilters","color-interpolation-filters"],["colorProfile","color-profile"],["colorRendering","color-rendering"],["dominantBaseline","dominant-baseline"],["enableBackground","enable-background"],["fillOpacity","fill-opacity"],["fillRule","fill-rule"],["floodColor","flood-color"],["floodOpacity","flood-opacity"],["fontFamily","font-family"],["fontSize","font-size"],["fontSizeAdjust","font-size-adjust"],["fontStretch","font-stretch"],["fontStyle","font-style"],["fontVariant","font-variant"],["fontWeight","font-weight"],["glyphName","glyph-name"],["glyphOrientationHorizontal","glyph-orientation-horizontal"],["glyphOrientationVertical","glyph-orientation-vertical"],["horizAdvX","horiz-adv-x"],["horizOriginX","horiz-origin-x"],["imageRendering","image-rendering"],["letterSpacing","letter-spacing"],["lightingColor","lighting-color"],["markerEnd","marker-end"],["markerMid","marker-mid"],["markerStart","marker-start"],["overlinePosition","overline-position"],["overlineThickness","overline-thickness"],["paintOrder","paint-order"],["panose-1","panose-1"],["pointerEvents","pointer-events"],["renderingIntent","rendering-intent"],["shapeRendering","shape-rendering"],["stopColor","stop-color"],["stopOpacity","stop-opacity"],["strikethroughPosition","strikethrough-position"],["strikethroughThickness","strikethrough-thickness"],["strokeDasharray","stroke-dasharray"],["strokeDashoffset","stroke-dashoffset"],["strokeLinecap","stroke-linecap"],["strokeLinejoin","stroke-linejoin"],["strokeMiterlimit","stroke-miterlimit"],["strokeOpacity","stroke-opacity"],["strokeWidth","stroke-width"],["textAnchor","text-anchor"],["textDecoration","text-decoration"],["textRendering","text-rendering"],["transformOrigin","transform-origin"],["underlinePosition","underline-position"],["underlineThickness","underline-thickness"],["unicodeBidi","unicode-bidi"],["unicodeRange","unicode-range"],["unitsPerEm","units-per-em"],["vAlphabetic","v-alphabetic"],["vHanging","v-hanging"],["vIdeographic","v-ideographic"],["vMathematical","v-mathematical"],["vectorEffect","vector-effect"],["vertAdvY","vert-adv-y"],["vertOriginX","vert-origin-x"],["vertOriginY","vert-origin-y"],["wordSpacing","word-spacing"],["writingMode","writing-mode"],["xmlnsXlink","xmlns:xlink"],["xHeight","x-height"]]),by=/^[\u0000-\u001F ]*j[\r\n\t]*a[\r\n\t]*v[\r\n\t]*a[\r\n\t]*s[\r\n\t]*c[\r\n\t]*r[\r\n\t]*i[\r\n\t]*p[\r\n\t]*t[\r\n\t]*:/i;function Ji(e){return by.test(""+e)?"javascript:throw new Error('React has blocked a javascript: URL as a security precaution.')":e}var _s=null;function hu(e){return e=e.target||e.srcElement||window,e.correspondingUseElement&&(e=e.correspondingUseElement),e.nodeType===3?e.parentNode:e}var ta=null,pa=null;function Gp(e){var t=Ea(e);if(t&&(e=t.stateNode)){var n=e[mt]||null;e:switch(e=t.stateNode,t.type){case"input":if(ws(e,n.value,n.defaultValue,n.defaultValue,n.checked,n.defaultChecked,n.type,n.name),t=n.name,n.type==="radio"&&t!=null){for(n=e;n.parentNode;)n=n.parentNode;for(n=n.querySelectorAll('input[name="'+Bt(""+t)+'"][type="radio"]'),t=0;t<n.length;t++){var r=n[t];if(r!==e&&r.form===e.form){var a=r[mt]||null;if(!a)throw Error(T(90));ws(r,a.value,a.defaultValue,a.defaultValue,a.checked,a.defaultChecked,a.type,a.name)}}for(t=0;t<n.length;t++)r=n[t],r.form===e.form&&yh(r)}break e;case"textarea":wh(e,n.value,n.defaultValue);break e;case"select":t=n.value,t!=null&&da(e,!!n.multiple,t,!1)}}}var qc=!1;function Sh(e,t,n){if(qc)return e(t,n);qc=!0;try{var r=e(t);return r}finally{if(qc=!1,(ta!==null||pa!==null)&&(Fo(),ta&&(t=ta,e=pa,pa=ta=null,Gp(t),e)))for(t=0;t<e.length;t++)Gp(e[t])}}function Ol(e,t){var n=e.stateNode;if(n===null)return null;var r=n[mt]||null;if(r===null)return null;n=r[t];e:switch(t){case"onClick":case"onClickCapture":case"onDoubleClick":case"onDoubleClickCapture":case"onMouseDown":case"onMouseDownCapture":case"onMouseMove":case"onMouseMoveCapture":case"onMouseUp":case"onMouseUpCapture":case"onMouseEnter":(r=!r.disabled)||(e=e.type,r=!(e==="button"||e==="input"||e==="select"||e==="textarea")),e=!r;break e;default:e=!1}if(e)return null;if(n&&typeof n!="function")throw Error(T(231,t,typeof n));return n}var zn=!(typeof window>"u"||typeof window.document>"u"||typeof window.document.createElement>"u"),Ss=!1;if(zn)try{Kr={},Object.defineProperty(Kr,"passive",{get:function(){Ss=!0}}),window.addEventListener("test",Kr,Kr),window.removeEventListener("test",Kr,Kr)}catch{Ss=!1}var Kr,$n=null,mu=null,Wi=null;function Th(){if(Wi)return Wi;var e,t=mu,n=t.length,r,a="value"in $n?$n.value:$n.textContent,l=a.length;for(e=0;e<n&&t[e]===a[e];e++);var i=n-e;for(r=1;r<=i&&t[n-r]===a[l-r];r++);return Wi=a.slice(e,1<r?1-r:void 0)}function eo(e){var t=e.keyCode;return"charCode"in e?(e=e.charCode,e===0&&t===13&&(e=13)):e=t,e===10&&(e=13),32<=e||e===13?e:0}function Bi(){return!0}function Ip(){return!1}function gt(e){function t(n,r,a,l,i){this._reactName=n,this._targetInst=a,this.type=r,this.nativeEvent=l,this.target=i,this.currentTarget=null;for(var o in e)e.hasOwnProperty(o)&&(n=e[o],this[o]=n?n(l):l[o]);return this.isDefaultPrevented=(l.defaultPrevented!=null?l.defaultPrevented:l.returnValue===!1)?Bi:Ip,this.isPropagationStopped=Ip,this}return _e(t.prototype,{preventDefault:function(){this.defaultPrevented=!0;var n=this.nativeEvent;n&&(n.preventDefault?n.preventDefault():typeof n.returnValue!="unknown"&&(n.returnValue=!1),this.isDefaultPrevented=Bi)},stopPropagation:function(){var n=this.nativeEvent;n&&(n.stopPropagation?n.stopPropagation():typeof n.cancelBubble!="unknown"&&(n.cancelBubble=!0),this.isPropagationStopped=Bi)},persist:function(){},isPersistent:Bi}),t}var Cr={eventPhase:0,bubbles:0,cancelable:0,timeStamp:function(e){return e.timeStamp||Date.now()},defaultPrevented:0,isTrusted:0},Go=gt(Cr),Wl=_e({},Cr,{view:0,detail:0}),yy=gt(Wl),Uc,Gc,sl,Io=_e({},Wl,{screenX:0,screenY:0,clientX:0,clientY:0,pageX:0,pageY:0,ctrlKey:0,shiftKey:0,altKey:0,metaKey:0,getModifierState:gu,button:0,buttons:0,relatedTarget:function(e){return e.relatedTarget===void 0?e.fromElement===e.srcElement?e.toElement:e.fromElement:e.relatedTarget},movementX:function(e){return"movementX"in e?e.movementX:(e!==sl&&(sl&&e.type==="mousemove"?(Uc=e.screenX-sl.screenX,Gc=e.screenY-sl.screenY):Gc=Uc=0,sl=e),Uc)},movementY:function(e){return"movementY"in e?e.movementY:Gc}}),jp=gt(Io),xy=_e({},Io,{dataTransfer:0}),wy=gt(xy),ky=_e({},Wl,{relatedTarget:0}),Ic=gt(ky),_y=_e({},Cr,{animationName:0,elapsedTime:0,pseudoElement:0}),Sy=gt(_y),Ty=_e({},Cr,{clipboardData:function(e){return"clipboardData"in e?e.clipboardData:window.clipboardData}}),Ny=gt(Ty),My=_e({},Cr,{data:0}),Yp=gt(My),Ly={Esc:"Escape",Spacebar:" ",Left:"ArrowLeft",Up:"ArrowUp",Right:"ArrowRight",Down:"ArrowDown",Del:"Delete",Win:"OS",Menu:"ContextMenu",Apps:"ContextMenu",Scroll:"ScrollLock",MozPrintableKey:"Unidentified"},zy={8:"Backspace",9:"Tab",12:"Clear",13:"Enter",16:"Shift",17:"Control",18:"Alt",19:"Pause",20:"CapsLock",27:"Escape",32:" ",33:"PageUp",34:"PageDown",35:"End",36:"Home",37:"ArrowLeft",38:"ArrowUp",39:"ArrowRight",40:"ArrowDown",45:"Insert",46:"Delete",112:"F1",113:"F2",114:"F3",115:"F4",116:"F5",117:"F6",118:"F7",119:"F8",120:"F9",121:"F10",122:"F11",123:"F12",144:"NumLock",145:"ScrollLock",224:"Meta"},Ey={Alt:"altKey",Control:"ctrlKey",Meta:"metaKey",Shift:"shiftKey"};function Cy(e){var t=this.nativeEvent;return t.getModifierState?t.getModifierState(e):(e=Ey[e])?!!t[e]:!1}function gu(){return Cy}var Ry=_e({},Wl,{key:function(e){if(e.key){var t=Ly[e.key]||e.key;if(t!=="Unidentified")return t}return e.type==="keypress"?(e=eo(e),e===13?"Enter":String.fromCharCode(e)):e.type==="keydown"||e.type==="keyup"?zy[e.keyCode]||"Unidentified":""},code:0,location:0,ctrlKey:0,shiftKey:0,altKey:0,metaKey:0,repeat:0,locale:0,getModifierState:gu,charCode:function(e){return e.type==="keypress"?eo(e):0},keyCode:function(e){return e.type==="keydown"||e.type==="keyup"?e.keyCode:0},which:function(e){return e.type==="keypress"?eo(e):e.type==="keydown"||e.type==="keyup"?e.keyCode:0}}),Ay=gt(Ry),Dy=_e({},Io,{pointerId:0,width:0,height:0,pressure:0,tangentialPressure:0,tiltX:0,tiltY:0,twist:0,pointerType:0,isPrimary:0}),Kp=gt(Dy),Oy=_e({},Wl,{touches:0,targetTouches:0,changedTouches:0,altKey:0,metaKey:0,ctrlKey:0,shiftKey:0,getModifierState:gu}),Hy=gt(Oy),Py=_e({},Cr,{propertyName:0,elapsedTime:0,pseudoElement:0}),By=gt(Py),Vy=_e({},Io,{deltaX:function(e){return"deltaX"in e?e.deltaX:"wheelDeltaX"in e?-e.wheelDeltaX:0},deltaY:function(e){return"deltaY"in e?e.deltaY:"wheelDeltaY"in e?-e.wheelDeltaY:"wheelDelta"in e?-e.wheelDelta:0},deltaZ:0,deltaMode:0}),qy=gt(Vy),Uy=_e({},Cr,{newState:0,oldState:0}),Gy=gt(Uy),Iy=[9,13,27,32],vu=zn&&"CompositionEvent"in window,xl=null;zn&&"documentMode"in document&&(xl=document.documentMode);var jy=zn&&"TextEvent"in window&&!xl,Nh=zn&&(!vu||xl&&8<xl&&11>=xl),Qp=" ",$p=!1;function Mh(e,t){switch(e){case"keyup":return Iy.indexOf(t.keyCode)!==-1;case"keydown":return t.keyCode!==229;case"keypress":case"mousedown":case"focusout":return!0;default:return!1}}function Lh(e){return e=e.detail,typeof e=="object"&&"data"in e?e.data:null}var na=!1;function Yy(e,t){switch(e){case"compositionend":return Lh(t);case"keypress":return t.which!==32?null:($p=!0,Qp);case"textInput":return e=t.data,e===Qp&&$p?null:e;default:return null}}function Ky(e,t){if(na)return e==="compositionend"||!vu&&Mh(e,t)?(e=Th(),Wi=mu=$n=null,na=!1,e):null;switch(e){case"paste":return null;case"keypress":if(!(t.ctrlKey||t.altKey||t.metaKey)||t.ctrlKey&&t.altKey){if(t.char&&1<t.char.length)return t.char;if(t.which)return String.fromCharCode(t.which)}return null;case"compositionend":return Nh&&t.locale!=="ko"?null:t.data;default:return null}}var Qy={color:!0,date:!0,datetime:!0,"datetime-local":!0,email:!0,month:!0,number:!0,password:!0,range:!0,search:!0,tel:!0,text:!0,time:!0,url:!0,week:!0};function Xp(e){var t=e&&e.nodeName&&e.nodeName.toLowerCase();return t==="input"?!!Qy[e.type]:t==="textarea"}function zh(e,t,n,r){ta?pa?pa.push(r):pa=[r]:ta=r,t=Do(t,"onChange"),0<t.length&&(n=new Go("onChange","change",null,n,r),e.push({event:n,listeners:t}))}var wl=null,Hl=null;function $y(e){wg(e,0)}function jo(e){var t=bl(e);if(yh(t))return e}function Zp(e,t){if(e==="change")return t}var Eh=!1;zn&&(zn?(qi="oninput"in document,qi||(jc=document.createElement("div"),jc.setAttribute("oninput","return;"),qi=typeof jc.oninput=="function"),Vi=qi):Vi=!1,Eh=Vi&&(!document.documentMode||9<document.documentMode));var Vi,qi,jc;function Fp(){wl&&(wl.detachEvent("onpropertychange",Ch),Hl=wl=null)}function Ch(e){if(e.propertyName==="value"&&jo(Hl)){var t=[];zh(t,Hl,e,hu(e)),Sh($y,t)}}function Xy(e,t,n){e==="focusin"?(Fp(),wl=t,Hl=n,wl.attachEvent("onpropertychange",Ch)):e==="focusout"&&Fp()}function Zy(e){if(e==="selectionchange"||e==="keyup"||e==="keydown")return jo(Hl)}function Fy(e,t){if(e==="click")return jo(t)}function Jy(e,t){if(e==="input"||e==="change")return jo(t)}function Wy(e,t){return e===t&&(e!==0||1/e===1/t)||e!==e&&t!==t}var zt=typeof Object.is=="function"?Object.is:Wy;function Pl(e,t){if(zt(e,t))return!0;if(typeof e!="object"||e===null||typeof t!="object"||t===null)return!1;var n=Object.keys(e),r=Object.keys(t);if(n.length!==r.length)return!1;for(r=0;r<n.length;r++){var a=n[r];if(!ys.call(t,a)||!zt(e[a],t[a]))return!1}return!0}function Jp(e){for(;e&&e.firstChild;)e=e.firstChild;return e}function Wp(e,t){var n=Jp(e);e=0;for(var r;n;){if(n.nodeType===3){if(r=e+n.textContent.length,e<=t&&r>=t)return{node:n,offset:t-e};e=r}e:{for(;n;){if(n.nextSibling){n=n.nextSibling;break e}n=n.parentNode}n=void 0}n=Jp(n)}}function Rh(e,t){return e&&t?e===t?!0:e&&e.nodeType===3?!1:t&&t.nodeType===3?Rh(e,t.parentNode):"contains"in e?e.contains(t):e.compareDocumentPosition?!!(e.compareDocumentPosition(t)&16):!1:!1}function Ah(e){e=e!=null&&e.ownerDocument!=null&&e.ownerDocument.defaultView!=null?e.ownerDocument.defaultView:window;for(var t=go(e.document);t instanceof e.HTMLIFrameElement;){try{var n=typeof t.contentWindow.location.href=="string"}catch{n=!1}if(n)e=t.contentWindow;else break;t=go(e.document)}return t}function bu(e){var t=e&&e.nodeName&&e.nodeName.toLowerCase();return t&&(t==="input"&&(e.type==="text"||e.type==="search"||e.type==="tel"||e.type==="url"||e.type==="password")||t==="textarea"||e.contentEditable==="true")}var e0=zn&&"documentMode"in document&&11>=document.documentMode,ra=null,Ts=null,kl=null,Ns=!1;function ef(e,t,n){var r=n.window===n?n.document:n.nodeType===9?n:n.ownerDocument;Ns||ra==null||ra!==go(r)||(r=ra,"selectionStart"in r&&bu(r)?r={start:r.selectionStart,end:r.selectionEnd}:(r=(r.ownerDocument&&r.ownerDocument.defaultView||window).getSelection(),r={anchorNode:r.anchorNode,anchorOffset:r.anchorOffset,focusNode:r.focusNode,focusOffset:r.focusOffset}),kl&&Pl(kl,r)||(kl=r,r=Do(Ts,"onSelect"),0<r.length&&(t=new Go("onSelect","select",null,t,n),e.push({event:t,listeners:r}),t.target=ra)))}function mr(e,t){var n={};return n[e.toLowerCase()]=t.toLowerCase(),n["Webkit"+e]="webkit"+t,n["Moz"+e]="moz"+t,n}var aa={animationend:mr("Animation","AnimationEnd"),animationiteration:mr("Animation","AnimationIteration"),animationstart:mr("Animation","AnimationStart"),transitionrun:mr("Transition","TransitionRun"),transitionstart:mr("Transition","TransitionStart"),transitioncancel:mr("Transition","TransitionCancel"),transitionend:mr("Transition","TransitionEnd")},Yc={},Dh={};zn&&(Dh=document.createElement("div").style,"AnimationEvent"in window||(delete aa.animationend.animation,delete aa.animationiteration.animation,delete aa.animationstart.animation),"TransitionEvent"in window||delete aa.transitionend.transition);function Rr(e){if(Yc[e])return Yc[e];if(!aa[e])return e;var t=aa[e],n;for(n in t)if(t.hasOwnProperty(n)&&n in Dh)return Yc[e]=t[n];return e}var Oh=Rr("animationend"),Hh=Rr("animationiteration"),Ph=Rr("animationstart"),t0=Rr("transitionrun"),n0=Rr("transitionstart"),r0=Rr("transitioncancel"),Bh=Rr("transitionend"),Vh=new Map,Ms="abort auxClick beforeToggle cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");Ms.push("scrollEnd");function Xt(e,t){Vh.set(e,t),Er(t,[e])}var tf=new WeakMap;function Vt(e,t){if(typeof e=="object"&&e!==null){var n=tf.get(e);return n!==void 0?n:(t={value:e,source:t,stack:qp(t)},tf.set(e,t),t)}return{value:e,source:t,stack:qp(t)}}var Dt=[],la=0,yu=0;function Yo(){for(var e=la,t=yu=la=0;t<e;){var n=Dt[t];Dt[t++]=null;var r=Dt[t];Dt[t++]=null;var a=Dt[t];Dt[t++]=null;var l=Dt[t];if(Dt[t++]=null,r!==null&&a!==null){var i=r.pending;i===null?a.next=a:(a.next=i.next,i.next=a),r.pending=a}l!==0&&qh(n,a,l)}}function Ko(e,t,n,r){Dt[la++]=e,Dt[la++]=t,Dt[la++]=n,Dt[la++]=r,yu|=r,e.lanes|=r,e=e.alternate,e!==null&&(e.lanes|=r)}function xu(e,t,n,r){return Ko(e,t,n,r),vo(e)}function Ca(e,t){return Ko(e,null,null,t),vo(e)}function qh(e,t,n){e.lanes|=n;var r=e.alternate;r!==null&&(r.lanes|=n);for(var a=!1,l=e.return;l!==null;)l.childLanes|=n,r=l.alternate,r!==null&&(r.childLanes|=n),l.tag===22&&(e=l.stateNode,e===null||e._visibility&1||(a=!0)),e=l,l=l.return;return e.tag===3?(l=e.stateNode,a&&t!==null&&(a=31-Nt(n),e=l.hiddenUpdates,r=e[a],r===null?e[a]=[t]:r.push(t),t.lane=n|536870912),l):null}function vo(e){if(50<Rl)throw Rl=0,$s=null,Error(T(185));for(var t=e.return;t!==null;)e=t,t=e.return;return e.tag===3?e.stateNode:null}var ia={};function a0(e,t,n,r){this.tag=e,this.key=n,this.sibling=this.child=this.return=this.stateNode=this.type=this.elementType=null,this.index=0,this.refCleanup=this.ref=null,this.pendingProps=t,this.dependencies=this.memoizedState=this.updateQueue=this.memoizedProps=null,this.mode=r,this.subtreeFlags=this.flags=0,this.deletions=null,this.childLanes=this.lanes=0,this.alternate=null}function St(e,t,n,r){return new a0(e,t,n,r)}function wu(e){return e=e.prototype,!(!e||!e.isReactComponent)}function Mn(e,t){var n=e.alternate;return n===null?(n=St(e.tag,t,e.key,e.mode),n.elementType=e.elementType,n.type=e.type,n.stateNode=e.stateNode,n.alternate=e,e.alternate=n):(n.pendingProps=t,n.type=e.type,n.flags=0,n.subtreeFlags=0,n.deletions=null),n.flags=e.flags&65011712,n.childLanes=e.childLanes,n.lanes=e.lanes,n.child=e.child,n.memoizedProps=e.memoizedProps,n.memoizedState=e.memoizedState,n.updateQueue=e.updateQueue,t=e.dependencies,n.dependencies=t===null?null:{lanes:t.lanes,firstContext:t.firstContext},n.sibling=e.sibling,n.index=e.index,n.ref=e.ref,n.refCleanup=e.refCleanup,n}function Uh(e,t){e.flags&=65011714;var n=e.alternate;return n===null?(e.childLanes=0,e.lanes=t,e.child=null,e.subtreeFlags=0,e.memoizedProps=null,e.memoizedState=null,e.updateQueue=null,e.dependencies=null,e.stateNode=null):(e.childLanes=n.childLanes,e.lanes=n.lanes,e.child=n.child,e.subtreeFlags=0,e.deletions=null,e.memoizedProps=n.memoizedProps,e.memoizedState=n.memoizedState,e.updateQueue=n.updateQueue,e.type=n.type,t=n.dependencies,e.dependencies=t===null?null:{lanes:t.lanes,firstContext:t.firstContext}),e}function to(e,t,n,r,a,l){var i=0;if(r=e,typeof e=="function")wu(e)&&(i=1);else if(typeof e=="string")i=ax(e,n,ln.current)?26:e==="html"||e==="head"||e==="body"?27:5;else e:switch(e){case ms:return e=St(31,n,t,a),e.elementType=ms,e.lanes=l,e;case Jr:return xr(n.children,a,l,t);case ih:i=8,a|=24;break;case ps:return e=St(12,n,t,a|2),e.elementType=ps,e.lanes=l,e;case fs:return e=St(13,n,t,a),e.elementType=fs,e.lanes=l,e;case hs:return e=St(19,n,t,a),e.elementType=hs,e.lanes=l,e;default:if(typeof e=="object"&&e!==null)switch(e.$$typeof){case $b:case kn:i=10;break e;case oh:i=9;break e;case ou:i=11;break e;case cu:i=14;break e;case Un:i=16,r=null;break e}i=29,n=Error(T(130,e===null?"null":typeof e,"")),r=null}return t=St(i,n,t,a),t.elementType=e,t.type=r,t.lanes=l,t}function xr(e,t,n,r){return e=St(7,e,r,t),e.lanes=n,e}function Kc(e,t,n){return e=St(6,e,null,t),e.lanes=n,e}function Qc(e,t,n){return t=St(4,e.children!==null?e.children:[],e.key,t),t.lanes=n,t.stateNode={containerInfo:e.containerInfo,pendingChildren:null,implementation:e.implementation},t}var oa=[],ca=0,bo=null,yo=0,Ht=[],Pt=0,wr=null,_n=1,Sn="";function vr(e,t){oa[ca++]=yo,oa[ca++]=bo,bo=e,yo=t}function Gh(e,t,n){Ht[Pt++]=_n,Ht[Pt++]=Sn,Ht[Pt++]=wr,wr=e;var r=_n;e=Sn;var a=32-Nt(r)-1;r&=~(1<<a),n+=1;var l=32-Nt(t)+a;if(30<l){var i=a-a%5;l=(r&(1<<i)-1).toString(32),r>>=i,a-=i,_n=1<<32-Nt(t)+a|n<<a|r,Sn=l+e}else _n=1<<l|n<<a|r,Sn=e}function ku(e){e.return!==null&&(vr(e,1),Gh(e,1,0))}function _u(e){for(;e===bo;)bo=oa[--ca],oa[ca]=null,yo=oa[--ca],oa[ca]=null;for(;e===wr;)wr=Ht[--Pt],Ht[Pt]=null,Sn=Ht[--Pt],Ht[Pt]=null,_n=Ht[--Pt],Ht[Pt]=null}var st=null,De=null,ce=!1,kr=null,rn=!1,Ls=Error(T(519));function Nr(e){var t=Error(T(418,""));throw Bl(Vt(t,e)),Ls}function nf(e){var t=e.stateNode,n=e.type,r=e.memoizedProps;switch(t[rt]=e,t[mt]=r,n){case"dialog":Z("cancel",t),Z("close",t);break;case"iframe":case"object":case"embed":Z("load",t);break;case"video":case"audio":for(n=0;n<Ul.length;n++)Z(Ul[n],t);break;case"source":Z("error",t);break;case"img":case"image":case"link":Z("error",t),Z("load",t);break;case"details":Z("toggle",t);break;case"input":Z("invalid",t),xh(t,r.value,r.defaultValue,r.checked,r.defaultChecked,r.type,r.name,!0),mo(t);break;case"select":Z("invalid",t);break;case"textarea":Z("invalid",t),kh(t,r.value,r.defaultValue,r.children),mo(t)}n=r.children,typeof n!="string"&&typeof n!="number"&&typeof n!="bigint"||t.textContent===""+n||r.suppressHydrationWarning===!0||_g(t.textContent,n)?(r.popover!=null&&(Z("beforetoggle",t),Z("toggle",t)),r.onScroll!=null&&Z("scroll",t),r.onScrollEnd!=null&&Z("scrollend",t),r.onClick!=null&&(t.onclick=ec),t=!0):t=!1,t||Nr(e)}function rf(e){for(st=e.return;st;)switch(st.tag){case 5:case 13:rn=!1;return;case 27:case 3:rn=!0;return;default:st=st.return}}function ul(e){if(e!==st)return!1;if(!ce)return rf(e),ce=!0,!1;var t=e.tag,n;if((n=t!==3&&t!==27)&&((n=t===5)&&(n=e.type,n=!(n!=="form"&&n!=="button")||eu(e.type,e.memoizedProps)),n=!n),n&&De&&Nr(e),rf(e),t===13){if(e=e.memoizedState,e=e!==null?e.dehydrated:null,!e)throw Error(T(317));e:{for(e=e.nextSibling,t=0;e;){if(e.nodeType===8)if(n=e.data,n==="/$"){if(t===0){De=$t(e.nextSibling);break e}t--}else n!=="$"&&n!=="$!"&&n!=="$?"||t++;e=e.nextSibling}De=null}}else t===27?(t=De,sr(e.type)?(e=ru,ru=null,De=e):De=t):De=st?$t(e.stateNode.nextSibling):null;return!0}function ei(){De=st=null,ce=!1}function af(){var e=kr;return e!==null&&(ht===null?ht=e:ht.push.apply(ht,e),kr=null),e}function Bl(e){kr===null?kr=[e]:kr.push(e)}var zs=sn(null),Ar=null,Tn=null;function In(e,t,n){Le(zs,t._currentValue),t._currentValue=n}function Ln(e){e._currentValue=zs.current,Je(zs)}function Es(e,t,n){for(;e!==null;){var r=e.alternate;if((e.childLanes&t)!==t?(e.childLanes|=t,r!==null&&(r.childLanes|=t)):r!==null&&(r.childLanes&t)!==t&&(r.childLanes|=t),e===n)break;e=e.return}}function Cs(e,t,n,r){var a=e.child;for(a!==null&&(a.return=e);a!==null;){var l=a.dependencies;if(l!==null){var i=a.child;l=l.firstContext;e:for(;l!==null;){var o=l;l=a;for(var c=0;c<t.length;c++)if(o.context===t[c]){l.lanes|=n,o=l.alternate,o!==null&&(o.lanes|=n),Es(l.return,n,e),r||(i=null);break e}l=o.next}}else if(a.tag===18){if(i=a.return,i===null)throw Error(T(341));i.lanes|=n,l=i.alternate,l!==null&&(l.lanes|=n),Es(i,n,e),i=null}else i=a.child;if(i!==null)i.return=a;else for(i=a;i!==null;){if(i===e){i=null;break}if(a=i.sibling,a!==null){a.return=i.return,i=a;break}i=i.return}a=i}}function ti(e,t,n,r){e=null;for(var a=t,l=!1;a!==null;){if(!l){if((a.flags&524288)!==0)l=!0;else if((a.flags&262144)!==0)break}if(a.tag===10){var i=a.alternate;if(i===null)throw Error(T(387));if(i=i.memoizedProps,i!==null){var o=a.type;zt(a.pendingProps.value,i.value)||(e!==null?e.push(o):e=[o])}}else if(a===uo.current){if(i=a.alternate,i===null)throw Error(T(387));i.memoizedState.memoizedState!==a.memoizedState.memoizedState&&(e!==null?e.push(jl):e=[jl])}a=a.return}e!==null&&Cs(t,e,n,r),t.flags|=262144}function xo(e){for(e=e.firstContext;e!==null;){if(!zt(e.context._currentValue,e.memoizedValue))return!0;e=e.next}return!1}function Mr(e){Ar=e,Tn=null,e=e.dependencies,e!==null&&(e.firstContext=null)}function at(e){return Ih(Ar,e)}function Ui(e,t){return Ar===null&&Mr(e),Ih(e,t)}function Ih(e,t){var n=t._currentValue;if(t={context:t,memoizedValue:n,next:null},Tn===null){if(e===null)throw Error(T(308));Tn=t,e.dependencies={lanes:0,firstContext:t},e.flags|=524288}else Tn=Tn.next=t;return n}var l0=typeof AbortController<"u"?AbortController:function(){var e=[],t=this.signal={aborted:!1,addEventListener:function(n,r){e.push(r)}};this.abort=function(){t.aborted=!0,e.forEach(function(n){return n()})}},i0=Qe.unstable_scheduleCallback,o0=Qe.unstable_NormalPriority,Ye={$$typeof:kn,Consumer:null,Provider:null,_currentValue:null,_currentValue2:null,_threadCount:0};function Su(){return{controller:new l0,data:new Map,refCount:0}}function ni(e){e.refCount--,e.refCount===0&&i0(o0,function(){e.controller.abort()})}var _l=null,Rs=0,wa=0,fa=null;function c0(e,t){if(_l===null){var n=_l=[];Rs=0,wa=Qu(),fa={status:"pending",value:void 0,then:function(r){n.push(r)}}}return Rs++,t.then(lf,lf),t}function lf(){if(--Rs===0&&_l!==null){fa!==null&&(fa.status="fulfilled");var e=_l;_l=null,wa=0,fa=null;for(var t=0;t<e.length;t++)(0,e[t])()}}function s0(e,t){var n=[],r={status:"pending",value:null,reason:null,then:function(a){n.push(a)}};return e.then(function(){r.status="fulfilled",r.value=t;for(var a=0;a<n.length;a++)(0,n[a])(t)},function(a){for(r.status="rejected",r.reason=a,a=0;a<n.length;a++)(0,n[a])(void 0)}),r}var of=G.S;G.S=function(e,t){typeof t=="object"&&t!==null&&typeof t.then=="function"&&c0(e,t),of!==null&&of(e,t)};var _r=sn(null);function Tu(){var e=_r.current;return e!==null?e:we.pooledCache}function no(e,t){t===null?Le(_r,_r.current):Le(_r,t.pool)}function jh(){var e=Tu();return e===null?null:{parent:Ye._currentValue,pool:e}}var ri=Error(T(460)),Yh=Error(T(474)),Qo=Error(T(542)),As={then:function(){}};function cf(e){return e=e.status,e==="fulfilled"||e==="rejected"}function Gi(){}function Kh(e,t,n){switch(n=e[n],n===void 0?e.push(t):n!==t&&(t.then(Gi,Gi),t=n),t.status){case"fulfilled":return t.value;case"rejected":throw e=t.reason,uf(e),e;default:if(typeof t.status=="string")t.then(Gi,Gi);else{if(e=we,e!==null&&100<e.shellSuspendCounter)throw Error(T(482));e=t,e.status="pending",e.then(function(r){if(t.status==="pending"){var a=t;a.status="fulfilled",a.value=r}},function(r){if(t.status==="pending"){var a=t;a.status="rejected",a.reason=r}})}switch(t.status){case"fulfilled":return t.value;case"rejected":throw e=t.reason,uf(e),e}throw Sl=t,ri}}var Sl=null;function sf(){if(Sl===null)throw Error(T(459));var e=Sl;return Sl=null,e}function uf(e){if(e===ri||e===Qo)throw Error(T(483))}var Gn=!1;function Nu(e){e.updateQueue={baseState:e.memoizedState,firstBaseUpdate:null,lastBaseUpdate:null,shared:{pending:null,lanes:0,hiddenCallbacks:null},callbacks:null}}function Ds(e,t){e=e.updateQueue,t.updateQueue===e&&(t.updateQueue={baseState:e.baseState,firstBaseUpdate:e.firstBaseUpdate,lastBaseUpdate:e.lastBaseUpdate,shared:e.shared,callbacks:null})}function Jn(e){return{lane:e,tag:0,payload:null,callback:null,next:null}}function Wn(e,t,n){var r=e.updateQueue;if(r===null)return null;if(r=r.shared,(fe&2)!==0){var a=r.pending;return a===null?t.next=t:(t.next=a.next,a.next=t),r.pending=t,t=vo(e),qh(e,null,n),t}return Ko(e,r,t,n),vo(e)}function Tl(e,t,n){if(t=t.updateQueue,t!==null&&(t=t.shared,(n&4194048)!==0)){var r=t.lanes;r&=e.pendingLanes,n|=r,t.lanes=n,hh(e,n)}}function $c(e,t){var n=e.updateQueue,r=e.alternate;if(r!==null&&(r=r.updateQueue,n===r)){var a=null,l=null;if(n=n.firstBaseUpdate,n!==null){do{var i={lane:n.lane,tag:n.tag,payload:n.payload,callback:null,next:null};l===null?a=l=i:l=l.next=i,n=n.next}while(n!==null);l===null?a=l=t:l=l.next=t}else a=l=t;n={baseState:r.baseState,firstBaseUpdate:a,lastBaseUpdate:l,shared:r.shared,callbacks:r.callbacks},e.updateQueue=n;return}e=n.lastBaseUpdate,e===null?n.firstBaseUpdate=t:e.next=t,n.lastBaseUpdate=t}var Os=!1;function Nl(){if(Os){var e=fa;if(e!==null)throw e}}function Ml(e,t,n,r){Os=!1;var a=e.updateQueue;Gn=!1;var l=a.firstBaseUpdate,i=a.lastBaseUpdate,o=a.shared.pending;if(o!==null){a.shared.pending=null;var c=o,s=c.next;c.next=null,i===null?l=s:i.next=s,i=c;var f=e.alternate;f!==null&&(f=f.updateQueue,o=f.lastBaseUpdate,o!==i&&(o===null?f.firstBaseUpdate=s:o.next=s,f.lastBaseUpdate=c))}if(l!==null){var h=a.baseState;i=0,f=s=c=null,o=l;do{var u=o.lane&-536870913,p=u!==o.lane;if(p?(ne&u)===u:(r&u)===u){u!==0&&u===wa&&(Os=!0),f!==null&&(f=f.next={lane:0,tag:o.tag,payload:o.payload,callback:null,next:null});e:{var b=e,y=o;u=t;var L=n;switch(y.tag){case 1:if(b=y.payload,typeof b=="function"){h=b.call(L,h,u);break e}h=b;break e;case 3:b.flags=b.flags&-65537|128;case 0:if(b=y.payload,u=typeof b=="function"?b.call(L,h,u):b,u==null)break e;h=_e({},h,u);break e;case 2:Gn=!0}}u=o.callback,u!==null&&(e.flags|=64,p&&(e.flags|=8192),p=a.callbacks,p===null?a.callbacks=[u]:p.push(u))}else p={lane:u,tag:o.tag,payload:o.payload,callback:o.callback,next:null},f===null?(s=f=p,c=h):f=f.next=p,i|=u;if(o=o.next,o===null){if(o=a.shared.pending,o===null)break;p=o,o=p.next,p.next=null,a.lastBaseUpdate=p,a.shared.pending=null}}while(!0);f===null&&(c=h),a.baseState=c,a.firstBaseUpdate=s,a.lastBaseUpdate=f,l===null&&(a.shared.lanes=0),or|=i,e.lanes=i,e.memoizedState=h}}function Qh(e,t){if(typeof e!="function")throw Error(T(191,e));e.call(t)}function $h(e,t){var n=e.callbacks;if(n!==null)for(e.callbacks=null,e=0;e<n.length;e++)Qh(n[e],t)}var ka=sn(null),wo=sn(0);function df(e,t){e=Rn,Le(wo,e),Le(ka,t),Rn=e|t.baseLanes}function Hs(){Le(wo,Rn),Le(ka,ka.current)}function Mu(){Rn=wo.current,Je(ka),Je(wo)}var lr=0,Q=null,me=null,Ge=null,ko=!1,ha=!1,Lr=!1,_o=0,Vl=0,ma=null,u0=0;function Be(){throw Error(T(321))}function Lu(e,t){if(t===null)return!1;for(var n=0;n<t.length&&n<e.length;n++)if(!zt(e[n],t[n]))return!1;return!0}function zu(e,t,n,r,a,l){return lr=l,Q=t,t.memoizedState=null,t.updateQueue=null,t.lanes=0,G.H=e===null||e.memoizedState===null?Tm:Nm,Lr=!1,l=n(r,a),Lr=!1,ha&&(l=Zh(t,n,r,a)),Xh(e),l}function Xh(e){G.H=So;var t=me!==null&&me.next!==null;if(lr=0,Ge=me=Q=null,ko=!1,Vl=0,ma=null,t)throw Error(T(300));e===null||Fe||(e=e.dependencies,e!==null&&xo(e)&&(Fe=!0))}function Zh(e,t,n,r){Q=e;var a=0;do{if(ha&&(ma=null),Vl=0,ha=!1,25<=a)throw Error(T(301));if(a+=1,Ge=me=null,e.updateQueue!=null){var l=e.updateQueue;l.lastEffect=null,l.events=null,l.stores=null,l.memoCache!=null&&(l.memoCache.index=0)}G.H=v0,l=t(n,r)}while(ha);return l}function d0(){var e=G.H,t=e.useState()[0];return t=typeof t.then=="function"?ai(t):t,e=e.useState()[0],(me!==null?me.memoizedState:null)!==e&&(Q.flags|=1024),t}function Eu(){var e=_o!==0;return _o=0,e}function Cu(e,t,n){t.updateQueue=e.updateQueue,t.flags&=-2053,e.lanes&=~n}function Ru(e){if(ko){for(e=e.memoizedState;e!==null;){var t=e.queue;t!==null&&(t.pending=null),e=e.next}ko=!1}lr=0,Ge=me=Q=null,ha=!1,Vl=_o=0,ma=null}function pt(){var e={memoizedState:null,baseState:null,baseQueue:null,queue:null,next:null};return Ge===null?Q.memoizedState=Ge=e:Ge=Ge.next=e,Ge}function Ie(){if(me===null){var e=Q.alternate;e=e!==null?e.memoizedState:null}else e=me.next;var t=Ge===null?Q.memoizedState:Ge.next;if(t!==null)Ge=t,me=e;else{if(e===null)throw Q.alternate===null?Error(T(467)):Error(T(310));me=e,e={memoizedState:me.memoizedState,baseState:me.baseState,baseQueue:me.baseQueue,queue:me.queue,next:null},Ge===null?Q.memoizedState=Ge=e:Ge=Ge.next=e}return Ge}function Au(){return{lastEffect:null,events:null,stores:null,memoCache:null}}function ai(e){var t=Vl;return Vl+=1,ma===null&&(ma=[]),e=Kh(ma,e,t),t=Q,(Ge===null?t.memoizedState:Ge.next)===null&&(t=t.alternate,G.H=t===null||t.memoizedState===null?Tm:Nm),e}function $o(e){if(e!==null&&typeof e=="object"){if(typeof e.then=="function")return ai(e);if(e.$$typeof===kn)return at(e)}throw Error(T(438,String(e)))}function Du(e){var t=null,n=Q.updateQueue;if(n!==null&&(t=n.memoCache),t==null){var r=Q.alternate;r!==null&&(r=r.updateQueue,r!==null&&(r=r.memoCache,r!=null&&(t={data:r.data.map(function(a){return a.slice()}),index:0})))}if(t==null&&(t={data:[],index:0}),n===null&&(n=Au(),Q.updateQueue=n),n.memoCache=t,n=t.data[t.index],n===void 0)for(n=t.data[t.index]=Array(e),r=0;r<e;r++)n[r]=Xb;return t.index++,n}function En(e,t){return typeof t=="function"?t(e):t}function ro(e){var t=Ie();return Ou(t,me,e)}function Ou(e,t,n){var r=e.queue;if(r===null)throw Error(T(311));r.lastRenderedReducer=n;var a=e.baseQueue,l=r.pending;if(l!==null){if(a!==null){var i=a.next;a.next=l.next,l.next=i}t.baseQueue=a=l,r.pending=null}if(l=e.baseState,a===null)e.memoizedState=l;else{t=a.next;var o=i=null,c=null,s=t,f=!1;do{var h=s.lane&-536870913;if(h!==s.lane?(ne&h)===h:(lr&h)===h){var u=s.revertLane;if(u===0)c!==null&&(c=c.next={lane:0,revertLane:0,action:s.action,hasEagerState:s.hasEagerState,eagerState:s.eagerState,next:null}),h===wa&&(f=!0);else if((lr&u)===u){s=s.next,u===wa&&(f=!0);continue}else h={lane:0,revertLane:s.revertLane,action:s.action,hasEagerState:s.hasEagerState,eagerState:s.eagerState,next:null},c===null?(o=c=h,i=l):c=c.next=h,Q.lanes|=u,or|=u;h=s.action,Lr&&n(l,h),l=s.hasEagerState?s.eagerState:n(l,h)}else u={lane:h,revertLane:s.revertLane,action:s.action,hasEagerState:s.hasEagerState,eagerState:s.eagerState,next:null},c===null?(o=c=u,i=l):c=c.next=u,Q.lanes|=h,or|=h;s=s.next}while(s!==null&&s!==t);if(c===null?i=l:c.next=o,!zt(l,e.memoizedState)&&(Fe=!0,f&&(n=fa,n!==null)))throw n;e.memoizedState=l,e.baseState=i,e.baseQueue=c,r.lastRenderedState=l}return a===null&&(r.lanes=0),[e.memoizedState,r.dispatch]}function Xc(e){var t=Ie(),n=t.queue;if(n===null)throw Error(T(311));n.lastRenderedReducer=e;var r=n.dispatch,a=n.pending,l=t.memoizedState;if(a!==null){n.pending=null;var i=a=a.next;do l=e(l,i.action),i=i.next;while(i!==a);zt(l,t.memoizedState)||(Fe=!0),t.memoizedState=l,t.baseQueue===null&&(t.baseState=l),n.lastRenderedState=l}return[l,r]}function Fh(e,t,n){var r=Q,a=Ie(),l=ce;if(l){if(n===void 0)throw Error(T(407));n=n()}else n=t();var i=!zt((me||a).memoizedState,n);i&&(a.memoizedState=n,Fe=!0),a=a.queue;var o=em.bind(null,r,a,e);if(li(2048,8,o,[e]),a.getSnapshot!==t||i||Ge!==null&&Ge.memoizedState.tag&1){if(r.flags|=2048,_a(9,Xo(),Wh.bind(null,r,a,n,t),null),we===null)throw Error(T(349));l||(lr&124)!==0||Jh(r,t,n)}return n}function Jh(e,t,n){e.flags|=16384,e={getSnapshot:t,value:n},t=Q.updateQueue,t===null?(t=Au(),Q.updateQueue=t,t.stores=[e]):(n=t.stores,n===null?t.stores=[e]:n.push(e))}function Wh(e,t,n,r){t.value=n,t.getSnapshot=r,tm(t)&&nm(e)}function em(e,t,n){return n(function(){tm(t)&&nm(e)})}function tm(e){var t=e.getSnapshot;e=e.value;try{var n=t();return!zt(e,n)}catch{return!0}}function nm(e){var t=Ca(e,2);t!==null&&Lt(t,e,2)}function Ps(e){var t=pt();if(typeof e=="function"){var n=e;if(e=n(),Lr){Qn(!0);try{n()}finally{Qn(!1)}}}return t.memoizedState=t.baseState=e,t.queue={pending:null,lanes:0,dispatch:null,lastRenderedReducer:En,lastRenderedState:e},t}function rm(e,t,n,r){return e.baseState=n,Ou(e,me,typeof r=="function"?r:En)}function p0(e,t,n,r,a){if(Zo(e))throw Error(T(485));if(e=t.action,e!==null){var l={payload:a,action:e,next:null,isTransition:!0,status:"pending",value:null,reason:null,listeners:[],then:function(i){l.listeners.push(i)}};G.T!==null?n(!0):l.isTransition=!1,r(l),n=t.pending,n===null?(l.next=t.pending=l,am(t,l)):(l.next=n.next,t.pending=n.next=l)}}function am(e,t){var n=t.action,r=t.payload,a=e.state;if(t.isTransition){var l=G.T,i={};G.T=i;try{var o=n(a,r),c=G.S;c!==null&&c(i,o),pf(e,t,o)}catch(s){Bs(e,t,s)}finally{G.T=l}}else try{l=n(a,r),pf(e,t,l)}catch(s){Bs(e,t,s)}}function pf(e,t,n){n!==null&&typeof n=="object"&&typeof n.then=="function"?n.then(function(r){ff(e,t,r)},function(r){return Bs(e,t,r)}):ff(e,t,n)}function ff(e,t,n){t.status="fulfilled",t.value=n,lm(t),e.state=n,t=e.pending,t!==null&&(n=t.next,n===t?e.pending=null:(n=n.next,t.next=n,am(e,n)))}function Bs(e,t,n){var r=e.pending;if(e.pending=null,r!==null){r=r.next;do t.status="rejected",t.reason=n,lm(t),t=t.next;while(t!==r)}e.action=null}function lm(e){e=e.listeners;for(var t=0;t<e.length;t++)(0,e[t])()}function im(e,t){return t}function hf(e,t){if(ce){var n=we.formState;if(n!==null){e:{var r=Q;if(ce){if(De){t:{for(var a=De,l=rn;a.nodeType!==8;){if(!l){a=null;break t}if(a=$t(a.nextSibling),a===null){a=null;break t}}l=a.data,a=l==="F!"||l==="F"?a:null}if(a){De=$t(a.nextSibling),r=a.data==="F!";break e}}Nr(r)}r=!1}r&&(t=n[0])}}return n=pt(),n.memoizedState=n.baseState=t,r={pending:null,lanes:0,dispatch:null,lastRenderedReducer:im,lastRenderedState:t},n.queue=r,n=km.bind(null,Q,r),r.dispatch=n,r=Ps(!1),l=Vu.bind(null,Q,!1,r.queue),r=pt(),a={state:t,dispatch:null,action:e,pending:null},r.queue=a,n=p0.bind(null,Q,a,l,n),a.dispatch=n,r.memoizedState=e,[t,n,!1]}function mf(e){var t=Ie();return om(t,me,e)}function om(e,t,n){if(t=Ou(e,t,im)[0],e=ro(En)[0],typeof t=="object"&&t!==null&&typeof t.then=="function")try{var r=ai(t)}catch(i){throw i===ri?Qo:i}else r=t;t=Ie();var a=t.queue,l=a.dispatch;return n!==t.memoizedState&&(Q.flags|=2048,_a(9,Xo(),f0.bind(null,a,n),null)),[r,l,e]}function f0(e,t){e.action=t}function gf(e){var t=Ie(),n=me;if(n!==null)return om(t,n,e);Ie(),t=t.memoizedState,n=Ie();var r=n.queue.dispatch;return n.memoizedState=e,[t,r,!1]}function _a(e,t,n,r){return e={tag:e,create:n,deps:r,inst:t,next:null},t=Q.updateQueue,t===null&&(t=Au(),Q.updateQueue=t),n=t.lastEffect,n===null?t.lastEffect=e.next=e:(r=n.next,n.next=e,e.next=r,t.lastEffect=e),e}function Xo(){return{destroy:void 0,resource:void 0}}function cm(){return Ie().memoizedState}function ao(e,t,n,r){var a=pt();r=r===void 0?null:r,Q.flags|=e,a.memoizedState=_a(1|t,Xo(),n,r)}function li(e,t,n,r){var a=Ie();r=r===void 0?null:r;var l=a.memoizedState.inst;me!==null&&r!==null&&Lu(r,me.memoizedState.deps)?a.memoizedState=_a(t,l,n,r):(Q.flags|=e,a.memoizedState=_a(1|t,l,n,r))}function vf(e,t){ao(8390656,8,e,t)}function sm(e,t){li(2048,8,e,t)}function um(e,t){return li(4,2,e,t)}function dm(e,t){return li(4,4,e,t)}function pm(e,t){if(typeof t=="function"){e=e();var n=t(e);return function(){typeof n=="function"?n():t(null)}}if(t!=null)return e=e(),t.current=e,function(){t.current=null}}function fm(e,t,n){n=n!=null?n.concat([e]):null,li(4,4,pm.bind(null,t,e),n)}function Hu(){}function hm(e,t){var n=Ie();t=t===void 0?null:t;var r=n.memoizedState;return t!==null&&Lu(t,r[1])?r[0]:(n.memoizedState=[e,t],e)}function mm(e,t){var n=Ie();t=t===void 0?null:t;var r=n.memoizedState;if(t!==null&&Lu(t,r[1]))return r[0];if(r=e(),Lr){Qn(!0);try{e()}finally{Qn(!1)}}return n.memoizedState=[r,t],r}function Pu(e,t,n){return n===void 0||(lr&1073741824)!==0?e.memoizedState=t:(e.memoizedState=n,e=lg(),Q.lanes|=e,or|=e,n)}function gm(e,t,n,r){return zt(n,t)?n:ka.current!==null?(e=Pu(e,n,r),zt(e,t)||(Fe=!0),e):(lr&42)===0?(Fe=!0,e.memoizedState=n):(e=lg(),Q.lanes|=e,or|=e,t)}function vm(e,t,n,r,a){var l=se.p;se.p=l!==0&&8>l?l:8;var i=G.T,o={};G.T=o,Vu(e,!1,t,n);try{var c=a(),s=G.S;if(s!==null&&s(o,c),c!==null&&typeof c=="object"&&typeof c.then=="function"){var f=s0(c,r);Ll(e,t,f,Mt(e))}else Ll(e,t,r,Mt(e))}catch(h){Ll(e,t,{then:function(){},status:"rejected",reason:h},Mt())}finally{se.p=l,G.T=i}}function h0(){}function Vs(e,t,n,r){if(e.tag!==5)throw Error(T(476));var a=bm(e).queue;vm(e,a,t,yr,n===null?h0:function(){return ym(e),n(r)})}function bm(e){var t=e.memoizedState;if(t!==null)return t;t={memoizedState:yr,baseState:yr,baseQueue:null,queue:{pending:null,lanes:0,dispatch:null,lastRenderedReducer:En,lastRenderedState:yr},next:null};var n={};return t.next={memoizedState:n,baseState:n,baseQueue:null,queue:{pending:null,lanes:0,dispatch:null,lastRenderedReducer:En,lastRenderedState:n},next:null},e.memoizedState=t,e=e.alternate,e!==null&&(e.memoizedState=t),t}function ym(e){var t=bm(e).next.queue;Ll(e,t,{},Mt())}function Bu(){return at(jl)}function xm(){return Ie().memoizedState}function wm(){return Ie().memoizedState}function m0(e){for(var t=e.return;t!==null;){switch(t.tag){case 24:case 3:var n=Mt();e=Jn(n);var r=Wn(t,e,n);r!==null&&(Lt(r,t,n),Tl(r,t,n)),t={cache:Su()},e.payload=t;return}t=t.return}}function g0(e,t,n){var r=Mt();n={lane:r,revertLane:0,action:n,hasEagerState:!1,eagerState:null,next:null},Zo(e)?_m(t,n):(n=xu(e,t,n,r),n!==null&&(Lt(n,e,r),Sm(n,t,r)))}function km(e,t,n){var r=Mt();Ll(e,t,n,r)}function Ll(e,t,n,r){var a={lane:r,revertLane:0,action:n,hasEagerState:!1,eagerState:null,next:null};if(Zo(e))_m(t,a);else{var l=e.alternate;if(e.lanes===0&&(l===null||l.lanes===0)&&(l=t.lastRenderedReducer,l!==null))try{var i=t.lastRenderedState,o=l(i,n);if(a.hasEagerState=!0,a.eagerState=o,zt(o,i))return Ko(e,t,a,0),we===null&&Yo(),!1}catch{}if(n=xu(e,t,a,r),n!==null)return Lt(n,e,r),Sm(n,t,r),!0}return!1}function Vu(e,t,n,r){if(r={lane:2,revertLane:Qu(),action:r,hasEagerState:!1,eagerState:null,next:null},Zo(e)){if(t)throw Error(T(479))}else t=xu(e,n,r,2),t!==null&&Lt(t,e,2)}function Zo(e){var t=e.alternate;return e===Q||t!==null&&t===Q}function _m(e,t){ha=ko=!0;var n=e.pending;n===null?t.next=t:(t.next=n.next,n.next=t),e.pending=t}function Sm(e,t,n){if((n&4194048)!==0){var r=t.lanes;r&=e.pendingLanes,n|=r,t.lanes=n,hh(e,n)}}var So={readContext:at,use:$o,useCallback:Be,useContext:Be,useEffect:Be,useImperativeHandle:Be,useLayoutEffect:Be,useInsertionEffect:Be,useMemo:Be,useReducer:Be,useRef:Be,useState:Be,useDebugValue:Be,useDeferredValue:Be,useTransition:Be,useSyncExternalStore:Be,useId:Be,useHostTransitionStatus:Be,useFormState:Be,useActionState:Be,useOptimistic:Be,useMemoCache:Be,useCacheRefresh:Be},Tm={readContext:at,use:$o,useCallback:function(e,t){return pt().memoizedState=[e,t===void 0?null:t],e},useContext:at,useEffect:vf,useImperativeHandle:function(e,t,n){n=n!=null?n.concat([e]):null,ao(4194308,4,pm.bind(null,t,e),n)},useLayoutEffect:function(e,t){return ao(4194308,4,e,t)},useInsertionEffect:function(e,t){ao(4,2,e,t)},useMemo:function(e,t){var n=pt();t=t===void 0?null:t;var r=e();if(Lr){Qn(!0);try{e()}finally{Qn(!1)}}return n.memoizedState=[r,t],r},useReducer:function(e,t,n){var r=pt();if(n!==void 0){var a=n(t);if(Lr){Qn(!0);try{n(t)}finally{Qn(!1)}}}else a=t;return r.memoizedState=r.baseState=a,e={pending:null,lanes:0,dispatch:null,lastRenderedReducer:e,lastRenderedState:a},r.queue=e,e=e.dispatch=g0.bind(null,Q,e),[r.memoizedState,e]},useRef:function(e){var t=pt();return e={current:e},t.memoizedState=e},useState:function(e){e=Ps(e);var t=e.queue,n=km.bind(null,Q,t);return t.dispatch=n,[e.memoizedState,n]},useDebugValue:Hu,useDeferredValue:function(e,t){var n=pt();return Pu(n,e,t)},useTransition:function(){var e=Ps(!1);return e=vm.bind(null,Q,e.queue,!0,!1),pt().memoizedState=e,[!1,e]},useSyncExternalStore:function(e,t,n){var r=Q,a=pt();if(ce){if(n===void 0)throw Error(T(407));n=n()}else{if(n=t(),we===null)throw Error(T(349));(ne&124)!==0||Jh(r,t,n)}a.memoizedState=n;var l={value:n,getSnapshot:t};return a.queue=l,vf(em.bind(null,r,l,e),[e]),r.flags|=2048,_a(9,Xo(),Wh.bind(null,r,l,n,t),null),n},useId:function(){var e=pt(),t=we.identifierPrefix;if(ce){var n=Sn,r=_n;n=(r&~(1<<32-Nt(r)-1)).toString(32)+n,t="\xAB"+t+"R"+n,n=_o++,0<n&&(t+="H"+n.toString(32)),t+="\xBB"}else n=u0++,t="\xAB"+t+"r"+n.toString(32)+"\xBB";return e.memoizedState=t},useHostTransitionStatus:Bu,useFormState:hf,useActionState:hf,useOptimistic:function(e){var t=pt();t.memoizedState=t.baseState=e;var n={pending:null,lanes:0,dispatch:null,lastRenderedReducer:null,lastRenderedState:null};return t.queue=n,t=Vu.bind(null,Q,!0,n),n.dispatch=t,[e,t]},useMemoCache:Du,useCacheRefresh:function(){return pt().memoizedState=m0.bind(null,Q)}},Nm={readContext:at,use:$o,useCallback:hm,useContext:at,useEffect:sm,useImperativeHandle:fm,useInsertionEffect:um,useLayoutEffect:dm,useMemo:mm,useReducer:ro,useRef:cm,useState:function(){return ro(En)},useDebugValue:Hu,useDeferredValue:function(e,t){var n=Ie();return gm(n,me.memoizedState,e,t)},useTransition:function(){var e=ro(En)[0],t=Ie().memoizedState;return[typeof e=="boolean"?e:ai(e),t]},useSyncExternalStore:Fh,useId:xm,useHostTransitionStatus:Bu,useFormState:mf,useActionState:mf,useOptimistic:function(e,t){var n=Ie();return rm(n,me,e,t)},useMemoCache:Du,useCacheRefresh:wm},v0={readContext:at,use:$o,useCallback:hm,useContext:at,useEffect:sm,useImperativeHandle:fm,useInsertionEffect:um,useLayoutEffect:dm,useMemo:mm,useReducer:Xc,useRef:cm,useState:function(){return Xc(En)},useDebugValue:Hu,useDeferredValue:function(e,t){var n=Ie();return me===null?Pu(n,e,t):gm(n,me.memoizedState,e,t)},useTransition:function(){var e=Xc(En)[0],t=Ie().memoizedState;return[typeof e=="boolean"?e:ai(e),t]},useSyncExternalStore:Fh,useId:xm,useHostTransitionStatus:Bu,useFormState:gf,useActionState:gf,useOptimistic:function(e,t){var n=Ie();return me!==null?rm(n,me,e,t):(n.baseState=e,[e,n.queue.dispatch])},useMemoCache:Du,useCacheRefresh:wm},ga=null,ql=0;function Ii(e){var t=ql;return ql+=1,ga===null&&(ga=[]),Kh(ga,e,t)}function dl(e,t){t=t.props.ref,e.ref=t!==void 0?t:null}function ji(e,t){throw t.$$typeof===Qb?Error(T(525)):(e=Object.prototype.toString.call(t),Error(T(31,e==="[object Object]"?"object with keys {"+Object.keys(t).join(", ")+"}":e)))}function bf(e){var t=e._init;return t(e._payload)}function Mm(e){function t(m,d){if(e){var g=m.deletions;g===null?(m.deletions=[d],m.flags|=16):g.push(d)}}function n(m,d){if(!e)return null;for(;d!==null;)t(m,d),d=d.sibling;return null}function r(m){for(var d=new Map;m!==null;)m.key!==null?d.set(m.key,m):d.set(m.index,m),m=m.sibling;return d}function a(m,d){return m=Mn(m,d),m.index=0,m.sibling=null,m}function l(m,d,g){return m.index=g,e?(g=m.alternate,g!==null?(g=g.index,g<d?(m.flags|=67108866,d):g):(m.flags|=67108866,d)):(m.flags|=1048576,d)}function i(m){return e&&m.alternate===null&&(m.flags|=67108866),m}function o(m,d,g,v){return d===null||d.tag!==6?(d=Kc(g,m.mode,v),d.return=m,d):(d=a(d,g),d.return=m,d)}function c(m,d,g,v){var x=g.type;return x===Jr?f(m,d,g.props.children,v,g.key):d!==null&&(d.elementType===x||typeof x=="object"&&x!==null&&x.$$typeof===Un&&bf(x)===d.type)?(d=a(d,g.props),dl(d,g),d.return=m,d):(d=to(g.type,g.key,g.props,null,m.mode,v),dl(d,g),d.return=m,d)}function s(m,d,g,v){return d===null||d.tag!==4||d.stateNode.containerInfo!==g.containerInfo||d.stateNode.implementation!==g.implementation?(d=Qc(g,m.mode,v),d.return=m,d):(d=a(d,g.children||[]),d.return=m,d)}function f(m,d,g,v,x){return d===null||d.tag!==7?(d=xr(g,m.mode,v,x),d.return=m,d):(d=a(d,g),d.return=m,d)}function h(m,d,g){if(typeof d=="string"&&d!==""||typeof d=="number"||typeof d=="bigint")return d=Kc(""+d,m.mode,g),d.return=m,d;if(typeof d=="object"&&d!==null){switch(d.$$typeof){case Di:return g=to(d.type,d.key,d.props,null,m.mode,g),dl(g,d),g.return=m,g;case gl:return d=Qc(d,m.mode,g),d.return=m,d;case Un:var v=d._init;return d=v(d._payload),h(m,d,g)}if(vl(d)||cl(d))return d=xr(d,m.mode,g,null),d.return=m,d;if(typeof d.then=="function")return h(m,Ii(d),g);if(d.$$typeof===kn)return h(m,Ui(m,d),g);ji(m,d)}return null}function u(m,d,g,v){var x=d!==null?d.key:null;if(typeof g=="string"&&g!==""||typeof g=="number"||typeof g=="bigint")return x!==null?null:o(m,d,""+g,v);if(typeof g=="object"&&g!==null){switch(g.$$typeof){case Di:return g.key===x?c(m,d,g,v):null;case gl:return g.key===x?s(m,d,g,v):null;case Un:return x=g._init,g=x(g._payload),u(m,d,g,v)}if(vl(g)||cl(g))return x!==null?null:f(m,d,g,v,null);if(typeof g.then=="function")return u(m,d,Ii(g),v);if(g.$$typeof===kn)return u(m,d,Ui(m,g),v);ji(m,g)}return null}function p(m,d,g,v,x){if(typeof v=="string"&&v!==""||typeof v=="number"||typeof v=="bigint")return m=m.get(g)||null,o(d,m,""+v,x);if(typeof v=="object"&&v!==null){switch(v.$$typeof){case Di:return m=m.get(v.key===null?g:v.key)||null,c(d,m,v,x);case gl:return m=m.get(v.key===null?g:v.key)||null,s(d,m,v,x);case Un:var w=v._init;return v=w(v._payload),p(m,d,g,v,x)}if(vl(v)||cl(v))return m=m.get(g)||null,f(d,m,v,x,null);if(typeof v.then=="function")return p(m,d,g,Ii(v),x);if(v.$$typeof===kn)return p(m,d,g,Ui(d,v),x);ji(d,v)}return null}function b(m,d,g,v){for(var x=null,w=null,S=d,k=d=0,D=null;S!==null&&k<g.length;k++){S.index>k?(D=S,S=null):D=S.sibling;var E=u(m,S,g[k],v);if(E===null){S===null&&(S=D);break}e&&S&&E.alternate===null&&t(m,S),d=l(E,d,k),w===null?x=E:w.sibling=E,w=E,S=D}if(k===g.length)return n(m,S),ce&&vr(m,k),x;if(S===null){for(;k<g.length;k++)S=h(m,g[k],v),S!==null&&(d=l(S,d,k),w===null?x=S:w.sibling=S,w=S);return ce&&vr(m,k),x}for(S=r(S);k<g.length;k++)D=p(S,m,k,g[k],v),D!==null&&(e&&D.alternate!==null&&S.delete(D.key===null?k:D.key),d=l(D,d,k),w===null?x=D:w.sibling=D,w=D);return e&&S.forEach(function(I){return t(m,I)}),ce&&vr(m,k),x}function y(m,d,g,v){if(g==null)throw Error(T(151));for(var x=null,w=null,S=d,k=d=0,D=null,E=g.next();S!==null&&!E.done;k++,E=g.next()){S.index>k?(D=S,S=null):D=S.sibling;var I=u(m,S,E.value,v);if(I===null){S===null&&(S=D);break}e&&S&&I.alternate===null&&t(m,S),d=l(I,d,k),w===null?x=I:w.sibling=I,w=I,S=D}if(E.done)return n(m,S),ce&&vr(m,k),x;if(S===null){for(;!E.done;k++,E=g.next())E=h(m,E.value,v),E!==null&&(d=l(E,d,k),w===null?x=E:w.sibling=E,w=E);return ce&&vr(m,k),x}for(S=r(S);!E.done;k++,E=g.next())E=p(S,m,k,E.value,v),E!==null&&(e&&E.alternate!==null&&S.delete(E.key===null?k:E.key),d=l(E,d,k),w===null?x=E:w.sibling=E,w=E);return e&&S.forEach(function(j){return t(m,j)}),ce&&vr(m,k),x}function L(m,d,g,v){if(typeof g=="object"&&g!==null&&g.type===Jr&&g.key===null&&(g=g.props.children),typeof g=="object"&&g!==null){switch(g.$$typeof){case Di:e:{for(var x=g.key;d!==null;){if(d.key===x){if(x=g.type,x===Jr){if(d.tag===7){n(m,d.sibling),v=a(d,g.props.children),v.return=m,m=v;break e}}else if(d.elementType===x||typeof x=="object"&&x!==null&&x.$$typeof===Un&&bf(x)===d.type){n(m,d.sibling),v=a(d,g.props),dl(v,g),v.return=m,m=v;break e}n(m,d);break}else t(m,d);d=d.sibling}g.type===Jr?(v=xr(g.props.children,m.mode,v,g.key),v.return=m,m=v):(v=to(g.type,g.key,g.props,null,m.mode,v),dl(v,g),v.return=m,m=v)}return i(m);case gl:e:{for(x=g.key;d!==null;){if(d.key===x)if(d.tag===4&&d.stateNode.containerInfo===g.containerInfo&&d.stateNode.implementation===g.implementation){n(m,d.sibling),v=a(d,g.children||[]),v.return=m,m=v;break e}else{n(m,d);break}else t(m,d);d=d.sibling}v=Qc(g,m.mode,v),v.return=m,m=v}return i(m);case Un:return x=g._init,g=x(g._payload),L(m,d,g,v)}if(vl(g))return b(m,d,g,v);if(cl(g)){if(x=cl(g),typeof x!="function")throw Error(T(150));return g=x.call(g),y(m,d,g,v)}if(typeof g.then=="function")return L(m,d,Ii(g),v);if(g.$$typeof===kn)return L(m,d,Ui(m,g),v);ji(m,g)}return typeof g=="string"&&g!==""||typeof g=="number"||typeof g=="bigint"?(g=""+g,d!==null&&d.tag===6?(n(m,d.sibling),v=a(d,g),v.return=m,m=v):(n(m,d),v=Kc(g,m.mode,v),v.return=m,m=v),i(m)):n(m,d)}return function(m,d,g,v){try{ql=0;var x=L(m,d,g,v);return ga=null,x}catch(S){if(S===ri||S===Qo)throw S;var w=St(29,S,null,m.mode);return w.lanes=v,w.return=m,w}}}var Sa=Mm(!0),Lm=Mm(!1),Ut=sn(null),cn=null;function jn(e){var t=e.alternate;Le(Ke,Ke.current&1),Le(Ut,e),cn===null&&(t===null||ka.current!==null||t.memoizedState!==null)&&(cn=e)}function zm(e){if(e.tag===22){if(Le(Ke,Ke.current),Le(Ut,e),cn===null){var t=e.alternate;t!==null&&t.memoizedState!==null&&(cn=e)}}else Yn(e)}function Yn(){Le(Ke,Ke.current),Le(Ut,Ut.current)}function Nn(e){Je(Ut),cn===e&&(cn=null),Je(Ke)}var Ke=sn(0);function To(e){for(var t=e;t!==null;){if(t.tag===13){var n=t.memoizedState;if(n!==null&&(n=n.dehydrated,n===null||n.data==="$?"||nu(n)))return t}else if(t.tag===19&&t.memoizedProps.revealOrder!==void 0){if((t.flags&128)!==0)return t}else if(t.child!==null){t.child.return=t,t=t.child;continue}if(t===e)break;for(;t.sibling===null;){if(t.return===null||t.return===e)return null;t=t.return}t.sibling.return=t.return,t=t.sibling}return null}function Zc(e,t,n,r){t=e.memoizedState,n=n(r,t),n=n==null?t:_e({},t,n),e.memoizedState=n,e.lanes===0&&(e.updateQueue.baseState=n)}var qs={enqueueSetState:function(e,t,n){e=e._reactInternals;var r=Mt(),a=Jn(r);a.payload=t,n!=null&&(a.callback=n),t=Wn(e,a,r),t!==null&&(Lt(t,e,r),Tl(t,e,r))},enqueueReplaceState:function(e,t,n){e=e._reactInternals;var r=Mt(),a=Jn(r);a.tag=1,a.payload=t,n!=null&&(a.callback=n),t=Wn(e,a,r),t!==null&&(Lt(t,e,r),Tl(t,e,r))},enqueueForceUpdate:function(e,t){e=e._reactInternals;var n=Mt(),r=Jn(n);r.tag=2,t!=null&&(r.callback=t),t=Wn(e,r,n),t!==null&&(Lt(t,e,n),Tl(t,e,n))}};function yf(e,t,n,r,a,l,i){return e=e.stateNode,typeof e.shouldComponentUpdate=="function"?e.shouldComponentUpdate(r,l,i):t.prototype&&t.prototype.isPureReactComponent?!Pl(n,r)||!Pl(a,l):!0}function xf(e,t,n,r){e=t.state,typeof t.componentWillReceiveProps=="function"&&t.componentWillReceiveProps(n,r),typeof t.UNSAFE_componentWillReceiveProps=="function"&&t.UNSAFE_componentWillReceiveProps(n,r),t.state!==e&&qs.enqueueReplaceState(t,t.state,null)}function zr(e,t){var n=t;if("ref"in t){n={};for(var r in t)r!=="ref"&&(n[r]=t[r])}if(e=e.defaultProps){n===t&&(n=_e({},n));for(var a in e)n[a]===void 0&&(n[a]=e[a])}return n}var No=typeof reportError=="function"?reportError:function(e){if(typeof window=="object"&&typeof window.ErrorEvent=="function"){var t=new window.ErrorEvent("error",{bubbles:!0,cancelable:!0,message:typeof e=="object"&&e!==null&&typeof e.message=="string"?String(e.message):String(e),error:e});if(!window.dispatchEvent(t))return}else if(typeof process=="object"&&typeof process.emit=="function"){process.emit("uncaughtException",e);return}console.error(e)};function Em(e){No(e)}function Cm(e){console.error(e)}function Rm(e){No(e)}function Mo(e,t){try{var n=e.onUncaughtError;n(t.value,{componentStack:t.stack})}catch(r){setTimeout(function(){throw r})}}function wf(e,t,n){try{var r=e.onCaughtError;r(n.value,{componentStack:n.stack,errorBoundary:t.tag===1?t.stateNode:null})}catch(a){setTimeout(function(){throw a})}}function Us(e,t,n){return n=Jn(n),n.tag=3,n.payload={element:null},n.callback=function(){Mo(e,t)},n}function Am(e){return e=Jn(e),e.tag=3,e}function Dm(e,t,n,r){var a=n.type.getDerivedStateFromError;if(typeof a=="function"){var l=r.value;e.payload=function(){return a(l)},e.callback=function(){wf(t,n,r)}}var i=n.stateNode;i!==null&&typeof i.componentDidCatch=="function"&&(e.callback=function(){wf(t,n,r),typeof a!="function"&&(er===null?er=new Set([this]):er.add(this));var o=r.stack;this.componentDidCatch(r.value,{componentStack:o!==null?o:""})})}function b0(e,t,n,r,a){if(n.flags|=32768,r!==null&&typeof r=="object"&&typeof r.then=="function"){if(t=n.alternate,t!==null&&ti(t,n,a,!0),n=Ut.current,n!==null){switch(n.tag){case 13:return cn===null?Xs():n.alternate===null&&Oe===0&&(Oe=3),n.flags&=-257,n.flags|=65536,n.lanes=a,r===As?n.flags|=16384:(t=n.updateQueue,t===null?n.updateQueue=new Set([r]):t.add(r),os(e,r,a)),!1;case 22:return n.flags|=65536,r===As?n.flags|=16384:(t=n.updateQueue,t===null?(t={transitions:null,markerInstances:null,retryQueue:new Set([r])},n.updateQueue=t):(n=t.retryQueue,n===null?t.retryQueue=new Set([r]):n.add(r)),os(e,r,a)),!1}throw Error(T(435,n.tag))}return os(e,r,a),Xs(),!1}if(ce)return t=Ut.current,t!==null?((t.flags&65536)===0&&(t.flags|=256),t.flags|=65536,t.lanes=a,r!==Ls&&(e=Error(T(422),{cause:r}),Bl(Vt(e,n)))):(r!==Ls&&(t=Error(T(423),{cause:r}),Bl(Vt(t,n))),e=e.current.alternate,e.flags|=65536,a&=-a,e.lanes|=a,r=Vt(r,n),a=Us(e.stateNode,r,a),$c(e,a),Oe!==4&&(Oe=2)),!1;var l=Error(T(520),{cause:r});if(l=Vt(l,n),Cl===null?Cl=[l]:Cl.push(l),Oe!==4&&(Oe=2),t===null)return!0;r=Vt(r,n),n=t;do{switch(n.tag){case 3:return n.flags|=65536,e=a&-a,n.lanes|=e,e=Us(n.stateNode,r,e),$c(n,e),!1;case 1:if(t=n.type,l=n.stateNode,(n.flags&128)===0&&(typeof t.getDerivedStateFromError=="function"||l!==null&&typeof l.componentDidCatch=="function"&&(er===null||!er.has(l))))return n.flags|=65536,a&=-a,n.lanes|=a,a=Am(a),Dm(a,e,n,r),$c(n,a),!1}n=n.return}while(n!==null);return!1}var Om=Error(T(461)),Fe=!1;function We(e,t,n,r){t.child=e===null?Lm(t,null,n,r):Sa(t,e.child,n,r)}function kf(e,t,n,r,a){n=n.render;var l=t.ref;if("ref"in r){var i={};for(var o in r)o!=="ref"&&(i[o]=r[o])}else i=r;return Mr(t),r=zu(e,t,n,i,l,a),o=Eu(),e!==null&&!Fe?(Cu(e,t,a),Cn(e,t,a)):(ce&&o&&ku(t),t.flags|=1,We(e,t,r,a),t.child)}function _f(e,t,n,r,a){if(e===null){var l=n.type;return typeof l=="function"&&!wu(l)&&l.defaultProps===void 0&&n.compare===null?(t.tag=15,t.type=l,Hm(e,t,l,r,a)):(e=to(n.type,null,r,t,t.mode,a),e.ref=t.ref,e.return=t,t.child=e)}if(l=e.child,!qu(e,a)){var i=l.memoizedProps;if(n=n.compare,n=n!==null?n:Pl,n(i,r)&&e.ref===t.ref)return Cn(e,t,a)}return t.flags|=1,e=Mn(l,r),e.ref=t.ref,e.return=t,t.child=e}function Hm(e,t,n,r,a){if(e!==null){var l=e.memoizedProps;if(Pl(l,r)&&e.ref===t.ref)if(Fe=!1,t.pendingProps=r=l,qu(e,a))(e.flags&131072)!==0&&(Fe=!0);else return t.lanes=e.lanes,Cn(e,t,a)}return Gs(e,t,n,r,a)}function Pm(e,t,n){var r=t.pendingProps,a=r.children,l=e!==null?e.memoizedState:null;if(r.mode==="hidden"){if((t.flags&128)!==0){if(r=l!==null?l.baseLanes|n:n,e!==null){for(a=t.child=e.child,l=0;a!==null;)l=l|a.lanes|a.childLanes,a=a.sibling;t.childLanes=l&~r}else t.childLanes=0,t.child=null;return Sf(e,t,r,n)}if((n&536870912)!==0)t.memoizedState={baseLanes:0,cachePool:null},e!==null&&no(t,l!==null?l.cachePool:null),l!==null?df(t,l):Hs(),zm(t);else return t.lanes=t.childLanes=536870912,Sf(e,t,l!==null?l.baseLanes|n:n,n)}else l!==null?(no(t,l.cachePool),df(t,l),Yn(t),t.memoizedState=null):(e!==null&&no(t,null),Hs(),Yn(t));return We(e,t,a,n),t.child}function Sf(e,t,n,r){var a=Tu();return a=a===null?null:{parent:Ye._currentValue,pool:a},t.memoizedState={baseLanes:n,cachePool:a},e!==null&&no(t,null),Hs(),zm(t),e!==null&&ti(e,t,r,!0),null}function lo(e,t){var n=t.ref;if(n===null)e!==null&&e.ref!==null&&(t.flags|=4194816);else{if(typeof n!="function"&&typeof n!="object")throw Error(T(284));(e===null||e.ref!==n)&&(t.flags|=4194816)}}function Gs(e,t,n,r,a){return Mr(t),n=zu(e,t,n,r,void 0,a),r=Eu(),e!==null&&!Fe?(Cu(e,t,a),Cn(e,t,a)):(ce&&r&&ku(t),t.flags|=1,We(e,t,n,a),t.child)}function Tf(e,t,n,r,a,l){return Mr(t),t.updateQueue=null,n=Zh(t,r,n,a),Xh(e),r=Eu(),e!==null&&!Fe?(Cu(e,t,l),Cn(e,t,l)):(ce&&r&&ku(t),t.flags|=1,We(e,t,n,l),t.child)}function Nf(e,t,n,r,a){if(Mr(t),t.stateNode===null){var l=ia,i=n.contextType;typeof i=="object"&&i!==null&&(l=at(i)),l=new n(r,l),t.memoizedState=l.state!==null&&l.state!==void 0?l.state:null,l.updater=qs,t.stateNode=l,l._reactInternals=t,l=t.stateNode,l.props=r,l.state=t.memoizedState,l.refs={},Nu(t),i=n.contextType,l.context=typeof i=="object"&&i!==null?at(i):ia,l.state=t.memoizedState,i=n.getDerivedStateFromProps,typeof i=="function"&&(Zc(t,n,i,r),l.state=t.memoizedState),typeof n.getDerivedStateFromProps=="function"||typeof l.getSnapshotBeforeUpdate=="function"||typeof l.UNSAFE_componentWillMount!="function"&&typeof l.componentWillMount!="function"||(i=l.state,typeof l.componentWillMount=="function"&&l.componentWillMount(),typeof l.UNSAFE_componentWillMount=="function"&&l.UNSAFE_componentWillMount(),i!==l.state&&qs.enqueueReplaceState(l,l.state,null),Ml(t,r,l,a),Nl(),l.state=t.memoizedState),typeof l.componentDidMount=="function"&&(t.flags|=4194308),r=!0}else if(e===null){l=t.stateNode;var o=t.memoizedProps,c=zr(n,o);l.props=c;var s=l.context,f=n.contextType;i=ia,typeof f=="object"&&f!==null&&(i=at(f));var h=n.getDerivedStateFromProps;f=typeof h=="function"||typeof l.getSnapshotBeforeUpdate=="function",o=t.pendingProps!==o,f||typeof l.UNSAFE_componentWillReceiveProps!="function"&&typeof l.componentWillReceiveProps!="function"||(o||s!==i)&&xf(t,l,r,i),Gn=!1;var u=t.memoizedState;l.state=u,Ml(t,r,l,a),Nl(),s=t.memoizedState,o||u!==s||Gn?(typeof h=="function"&&(Zc(t,n,h,r),s=t.memoizedState),(c=Gn||yf(t,n,c,r,u,s,i))?(f||typeof l.UNSAFE_componentWillMount!="function"&&typeof l.componentWillMount!="function"||(typeof l.componentWillMount=="function"&&l.componentWillMount(),typeof l.UNSAFE_componentWillMount=="function"&&l.UNSAFE_componentWillMount()),typeof l.componentDidMount=="function"&&(t.flags|=4194308)):(typeof l.componentDidMount=="function"&&(t.flags|=4194308),t.memoizedProps=r,t.memoizedState=s),l.props=r,l.state=s,l.context=i,r=c):(typeof l.componentDidMount=="function"&&(t.flags|=4194308),r=!1)}else{l=t.stateNode,Ds(e,t),i=t.memoizedProps,f=zr(n,i),l.props=f,h=t.pendingProps,u=l.context,s=n.contextType,c=ia,typeof s=="object"&&s!==null&&(c=at(s)),o=n.getDerivedStateFromProps,(s=typeof o=="function"||typeof l.getSnapshotBeforeUpdate=="function")||typeof l.UNSAFE_componentWillReceiveProps!="function"&&typeof l.componentWillReceiveProps!="function"||(i!==h||u!==c)&&xf(t,l,r,c),Gn=!1,u=t.memoizedState,l.state=u,Ml(t,r,l,a),Nl();var p=t.memoizedState;i!==h||u!==p||Gn||e!==null&&e.dependencies!==null&&xo(e.dependencies)?(typeof o=="function"&&(Zc(t,n,o,r),p=t.memoizedState),(f=Gn||yf(t,n,f,r,u,p,c)||e!==null&&e.dependencies!==null&&xo(e.dependencies))?(s||typeof l.UNSAFE_componentWillUpdate!="function"&&typeof l.componentWillUpdate!="function"||(typeof l.componentWillUpdate=="function"&&l.componentWillUpdate(r,p,c),typeof l.UNSAFE_componentWillUpdate=="function"&&l.UNSAFE_componentWillUpdate(r,p,c)),typeof l.componentDidUpdate=="function"&&(t.flags|=4),typeof l.getSnapshotBeforeUpdate=="function"&&(t.flags|=1024)):(typeof l.componentDidUpdate!="function"||i===e.memoizedProps&&u===e.memoizedState||(t.flags|=4),typeof l.getSnapshotBeforeUpdate!="function"||i===e.memoizedProps&&u===e.memoizedState||(t.flags|=1024),t.memoizedProps=r,t.memoizedState=p),l.props=r,l.state=p,l.context=c,r=f):(typeof l.componentDidUpdate!="function"||i===e.memoizedProps&&u===e.memoizedState||(t.flags|=4),typeof l.getSnapshotBeforeUpdate!="function"||i===e.memoizedProps&&u===e.memoizedState||(t.flags|=1024),r=!1)}return l=r,lo(e,t),r=(t.flags&128)!==0,l||r?(l=t.stateNode,n=r&&typeof n.getDerivedStateFromError!="function"?null:l.render(),t.flags|=1,e!==null&&r?(t.child=Sa(t,e.child,null,a),t.child=Sa(t,null,n,a)):We(e,t,n,a),t.memoizedState=l.state,e=t.child):e=Cn(e,t,a),e}function Mf(e,t,n,r){return ei(),t.flags|=256,We(e,t,n,r),t.child}var Fc={dehydrated:null,treeContext:null,retryLane:0,hydrationErrors:null};function Jc(e){return{baseLanes:e,cachePool:jh()}}function Wc(e,t,n){return e=e!==null?e.childLanes&~n:0,t&&(e|=qt),e}function Bm(e,t,n){var r=t.pendingProps,a=!1,l=(t.flags&128)!==0,i;if((i=l)||(i=e!==null&&e.memoizedState===null?!1:(Ke.current&2)!==0),i&&(a=!0,t.flags&=-129),i=(t.flags&32)!==0,t.flags&=-33,e===null){if(ce){if(a?jn(t):Yn(t),ce){var o=De,c;if(c=o){e:{for(c=o,o=rn;c.nodeType!==8;){if(!o){o=null;break e}if(c=$t(c.nextSibling),c===null){o=null;break e}}o=c}o!==null?(t.memoizedState={dehydrated:o,treeContext:wr!==null?{id:_n,overflow:Sn}:null,retryLane:536870912,hydrationErrors:null},c=St(18,null,null,0),c.stateNode=o,c.return=t,t.child=c,st=t,De=null,c=!0):c=!1}c||Nr(t)}if(o=t.memoizedState,o!==null&&(o=o.dehydrated,o!==null))return nu(o)?t.lanes=32:t.lanes=536870912,null;Nn(t)}return o=r.children,r=r.fallback,a?(Yn(t),a=t.mode,o=Lo({mode:"hidden",children:o},a),r=xr(r,a,n,null),o.return=t,r.return=t,o.sibling=r,t.child=o,a=t.child,a.memoizedState=Jc(n),a.childLanes=Wc(e,i,n),t.memoizedState=Fc,r):(jn(t),Is(t,o))}if(c=e.memoizedState,c!==null&&(o=c.dehydrated,o!==null)){if(l)t.flags&256?(jn(t),t.flags&=-257,t=es(e,t,n)):t.memoizedState!==null?(Yn(t),t.child=e.child,t.flags|=128,t=null):(Yn(t),a=r.fallback,o=t.mode,r=Lo({mode:"visible",children:r.children},o),a=xr(a,o,n,null),a.flags|=2,r.return=t,a.return=t,r.sibling=a,t.child=r,Sa(t,e.child,null,n),r=t.child,r.memoizedState=Jc(n),r.childLanes=Wc(e,i,n),t.memoizedState=Fc,t=a);else if(jn(t),nu(o)){if(i=o.nextSibling&&o.nextSibling.dataset,i)var s=i.dgst;i=s,r=Error(T(419)),r.stack="",r.digest=i,Bl({value:r,source:null,stack:null}),t=es(e,t,n)}else if(Fe||ti(e,t,n,!1),i=(n&e.childLanes)!==0,Fe||i){if(i=we,i!==null&&(r=n&-n,r=(r&42)!==0?1:uu(r),r=(r&(i.suspendedLanes|n))!==0?0:r,r!==0&&r!==c.retryLane))throw c.retryLane=r,Ca(e,r),Lt(i,e,r),Om;o.data==="$?"||Xs(),t=es(e,t,n)}else o.data==="$?"?(t.flags|=192,t.child=e.child,t=null):(e=c.treeContext,De=$t(o.nextSibling),st=t,ce=!0,kr=null,rn=!1,e!==null&&(Ht[Pt++]=_n,Ht[Pt++]=Sn,Ht[Pt++]=wr,_n=e.id,Sn=e.overflow,wr=t),t=Is(t,r.children),t.flags|=4096);return t}return a?(Yn(t),a=r.fallback,o=t.mode,c=e.child,s=c.sibling,r=Mn(c,{mode:"hidden",children:r.children}),r.subtreeFlags=c.subtreeFlags&65011712,s!==null?a=Mn(s,a):(a=xr(a,o,n,null),a.flags|=2),a.return=t,r.return=t,r.sibling=a,t.child=r,r=a,a=t.child,o=e.child.memoizedState,o===null?o=Jc(n):(c=o.cachePool,c!==null?(s=Ye._currentValue,c=c.parent!==s?{parent:s,pool:s}:c):c=jh(),o={baseLanes:o.baseLanes|n,cachePool:c}),a.memoizedState=o,a.childLanes=Wc(e,i,n),t.memoizedState=Fc,r):(jn(t),n=e.child,e=n.sibling,n=Mn(n,{mode:"visible",children:r.children}),n.return=t,n.sibling=null,e!==null&&(i=t.deletions,i===null?(t.deletions=[e],t.flags|=16):i.push(e)),t.child=n,t.memoizedState=null,n)}function Is(e,t){return t=Lo({mode:"visible",children:t},e.mode),t.return=e,e.child=t}function Lo(e,t){return e=St(22,e,null,t),e.lanes=0,e.stateNode={_visibility:1,_pendingMarkers:null,_retryCache:null,_transitions:null},e}function es(e,t,n){return Sa(t,e.child,null,n),e=Is(t,t.pendingProps.children),e.flags|=2,t.memoizedState=null,e}function Lf(e,t,n){e.lanes|=t;var r=e.alternate;r!==null&&(r.lanes|=t),Es(e.return,t,n)}function ts(e,t,n,r,a){var l=e.memoizedState;l===null?e.memoizedState={isBackwards:t,rendering:null,renderingStartTime:0,last:r,tail:n,tailMode:a}:(l.isBackwards=t,l.rendering=null,l.renderingStartTime=0,l.last=r,l.tail=n,l.tailMode=a)}function Vm(e,t,n){var r=t.pendingProps,a=r.revealOrder,l=r.tail;if(We(e,t,r.children,n),r=Ke.current,(r&2)!==0)r=r&1|2,t.flags|=128;else{if(e!==null&&(e.flags&128)!==0)e:for(e=t.child;e!==null;){if(e.tag===13)e.memoizedState!==null&&Lf(e,n,t);else if(e.tag===19)Lf(e,n,t);else if(e.child!==null){e.child.return=e,e=e.child;continue}if(e===t)break e;for(;e.sibling===null;){if(e.return===null||e.return===t)break e;e=e.return}e.sibling.return=e.return,e=e.sibling}r&=1}switch(Le(Ke,r),a){case"forwards":for(n=t.child,a=null;n!==null;)e=n.alternate,e!==null&&To(e)===null&&(a=n),n=n.sibling;n=a,n===null?(a=t.child,t.child=null):(a=n.sibling,n.sibling=null),ts(t,!1,a,n,l);break;case"backwards":for(n=null,a=t.child,t.child=null;a!==null;){if(e=a.alternate,e!==null&&To(e)===null){t.child=a;break}e=a.sibling,a.sibling=n,n=a,a=e}ts(t,!0,n,null,l);break;case"together":ts(t,!1,null,null,void 0);break;default:t.memoizedState=null}return t.child}function Cn(e,t,n){if(e!==null&&(t.dependencies=e.dependencies),or|=t.lanes,(n&t.childLanes)===0)if(e!==null){if(ti(e,t,n,!1),(n&t.childLanes)===0)return null}else return null;if(e!==null&&t.child!==e.child)throw Error(T(153));if(t.child!==null){for(e=t.child,n=Mn(e,e.pendingProps),t.child=n,n.return=t;e.sibling!==null;)e=e.sibling,n=n.sibling=Mn(e,e.pendingProps),n.return=t;n.sibling=null}return t.child}function qu(e,t){return(e.lanes&t)!==0?!0:(e=e.dependencies,!!(e!==null&&xo(e)))}function y0(e,t,n){switch(t.tag){case 3:po(t,t.stateNode.containerInfo),In(t,Ye,e.memoizedState.cache),ei();break;case 27:case 5:bs(t);break;case 4:po(t,t.stateNode.containerInfo);break;case 10:In(t,t.type,t.memoizedProps.value);break;case 13:var r=t.memoizedState;if(r!==null)return r.dehydrated!==null?(jn(t),t.flags|=128,null):(n&t.child.childLanes)!==0?Bm(e,t,n):(jn(t),e=Cn(e,t,n),e!==null?e.sibling:null);jn(t);break;case 19:var a=(e.flags&128)!==0;if(r=(n&t.childLanes)!==0,r||(ti(e,t,n,!1),r=(n&t.childLanes)!==0),a){if(r)return Vm(e,t,n);t.flags|=128}if(a=t.memoizedState,a!==null&&(a.rendering=null,a.tail=null,a.lastEffect=null),Le(Ke,Ke.current),r)break;return null;case 22:case 23:return t.lanes=0,Pm(e,t,n);case 24:In(t,Ye,e.memoizedState.cache)}return Cn(e,t,n)}function qm(e,t,n){if(e!==null)if(e.memoizedProps!==t.pendingProps)Fe=!0;else{if(!qu(e,n)&&(t.flags&128)===0)return Fe=!1,y0(e,t,n);Fe=(e.flags&131072)!==0}else Fe=!1,ce&&(t.flags&1048576)!==0&&Gh(t,yo,t.index);switch(t.lanes=0,t.tag){case 16:e:{e=t.pendingProps;var r=t.elementType,a=r._init;if(r=a(r._payload),t.type=r,typeof r=="function")wu(r)?(e=zr(r,e),t.tag=1,t=Nf(null,t,r,e,n)):(t.tag=0,t=Gs(null,t,r,e,n));else{if(r!=null){if(a=r.$$typeof,a===ou){t.tag=11,t=kf(null,t,r,e,n);break e}else if(a===cu){t.tag=14,t=_f(null,t,r,e,n);break e}}throw t=gs(r)||r,Error(T(306,t,""))}}return t;case 0:return Gs(e,t,t.type,t.pendingProps,n);case 1:return r=t.type,a=zr(r,t.pendingProps),Nf(e,t,r,a,n);case 3:e:{if(po(t,t.stateNode.containerInfo),e===null)throw Error(T(387));r=t.pendingProps;var l=t.memoizedState;a=l.element,Ds(e,t),Ml(t,r,null,n);var i=t.memoizedState;if(r=i.cache,In(t,Ye,r),r!==l.cache&&Cs(t,[Ye],n,!0),Nl(),r=i.element,l.isDehydrated)if(l={element:r,isDehydrated:!1,cache:i.cache},t.updateQueue.baseState=l,t.memoizedState=l,t.flags&256){t=Mf(e,t,r,n);break e}else if(r!==a){a=Vt(Error(T(424)),t),Bl(a),t=Mf(e,t,r,n);break e}else for(e=t.stateNode.containerInfo,e.nodeType===9?e=e.body:e=e.nodeName==="HTML"?e.ownerDocument.body:e,De=$t(e.firstChild),st=t,ce=!0,kr=null,rn=!0,n=Lm(t,null,r,n),t.child=n;n;)n.flags=n.flags&-3|4096,n=n.sibling;else{if(ei(),r===a){t=Cn(e,t,n);break e}We(e,t,r,n)}t=t.child}return t;case 26:return lo(e,t),e===null?(n=Qf(t.type,null,t.pendingProps,null))?t.memoizedState=n:ce||(n=t.type,e=t.pendingProps,r=Oo(Fn.current).createElement(n),r[rt]=t,r[mt]=e,tt(r,n,e),Ze(r),t.stateNode=r):t.memoizedState=Qf(t.type,e.memoizedProps,t.pendingProps,e.memoizedState),null;case 27:return bs(t),e===null&&ce&&(r=t.stateNode=Ng(t.type,t.pendingProps,Fn.current),st=t,rn=!0,a=De,sr(t.type)?(ru=a,De=$t(r.firstChild)):De=a),We(e,t,t.pendingProps.children,n),lo(e,t),e===null&&(t.flags|=4194304),t.child;case 5:return e===null&&ce&&((a=r=De)&&(r=Y0(r,t.type,t.pendingProps,rn),r!==null?(t.stateNode=r,st=t,De=$t(r.firstChild),rn=!1,a=!0):a=!1),a||Nr(t)),bs(t),a=t.type,l=t.pendingProps,i=e!==null?e.memoizedProps:null,r=l.children,eu(a,l)?r=null:i!==null&&eu(a,i)&&(t.flags|=32),t.memoizedState!==null&&(a=zu(e,t,d0,null,null,n),jl._currentValue=a),lo(e,t),We(e,t,r,n),t.child;case 6:return e===null&&ce&&((e=n=De)&&(n=K0(n,t.pendingProps,rn),n!==null?(t.stateNode=n,st=t,De=null,e=!0):e=!1),e||Nr(t)),null;case 13:return Bm(e,t,n);case 4:return po(t,t.stateNode.containerInfo),r=t.pendingProps,e===null?t.child=Sa(t,null,r,n):We(e,t,r,n),t.child;case 11:return kf(e,t,t.type,t.pendingProps,n);case 7:return We(e,t,t.pendingProps,n),t.child;case 8:return We(e,t,t.pendingProps.children,n),t.child;case 12:return We(e,t,t.pendingProps.children,n),t.child;case 10:return r=t.pendingProps,In(t,t.type,r.value),We(e,t,r.children,n),t.child;case 9:return a=t.type._context,r=t.pendingProps.children,Mr(t),a=at(a),r=r(a),t.flags|=1,We(e,t,r,n),t.child;case 14:return _f(e,t,t.type,t.pendingProps,n);case 15:return Hm(e,t,t.type,t.pendingProps,n);case 19:return Vm(e,t,n);case 31:return r=t.pendingProps,n=t.mode,r={mode:r.mode,children:r.children},e===null?(n=Lo(r,n),n.ref=t.ref,t.child=n,n.return=t,t=n):(n=Mn(e.child,r),n.ref=t.ref,t.child=n,n.return=t,t=n),t;case 22:return Pm(e,t,n);case 24:return Mr(t),r=at(Ye),e===null?(a=Tu(),a===null&&(a=we,l=Su(),a.pooledCache=l,l.refCount++,l!==null&&(a.pooledCacheLanes|=n),a=l),t.memoizedState={parent:r,cache:a},Nu(t),In(t,Ye,a)):((e.lanes&n)!==0&&(Ds(e,t),Ml(t,null,null,n),Nl()),a=e.memoizedState,l=t.memoizedState,a.parent!==r?(a={parent:r,cache:r},t.memoizedState=a,t.lanes===0&&(t.memoizedState=t.updateQueue.baseState=a),In(t,Ye,r)):(r=l.cache,In(t,Ye,r),r!==a.cache&&Cs(t,[Ye],n,!0))),We(e,t,t.pendingProps.children,n),t.child;case 29:throw t.pendingProps}throw Error(T(156,t.tag))}function yn(e){e.flags|=4}function zf(e,t){if(t.type!=="stylesheet"||(t.state.loading&4)!==0)e.flags&=-16777217;else if(e.flags|=16777216,!zg(t)){if(t=Ut.current,t!==null&&((ne&4194048)===ne?cn!==null:(ne&62914560)!==ne&&(ne&536870912)===0||t!==cn))throw Sl=As,Yh;e.flags|=8192}}function Yi(e,t){t!==null&&(e.flags|=4),e.flags&16384&&(t=e.tag!==22?ph():536870912,e.lanes|=t,Ta|=t)}function pl(e,t){if(!ce)switch(e.tailMode){case"hidden":t=e.tail;for(var n=null;t!==null;)t.alternate!==null&&(n=t),t=t.sibling;n===null?e.tail=null:n.sibling=null;break;case"collapsed":n=e.tail;for(var r=null;n!==null;)n.alternate!==null&&(r=n),n=n.sibling;r===null?t||e.tail===null?e.tail=null:e.tail.sibling=null:r.sibling=null}}function Ee(e){var t=e.alternate!==null&&e.alternate.child===e.child,n=0,r=0;if(t)for(var a=e.child;a!==null;)n|=a.lanes|a.childLanes,r|=a.subtreeFlags&65011712,r|=a.flags&65011712,a.return=e,a=a.sibling;else for(a=e.child;a!==null;)n|=a.lanes|a.childLanes,r|=a.subtreeFlags,r|=a.flags,a.return=e,a=a.sibling;return e.subtreeFlags|=r,e.childLanes=n,t}function x0(e,t,n){var r=t.pendingProps;switch(_u(t),t.tag){case 31:case 16:case 15:case 0:case 11:case 7:case 8:case 12:case 9:case 14:return Ee(t),null;case 1:return Ee(t),null;case 3:return n=t.stateNode,r=null,e!==null&&(r=e.memoizedState.cache),t.memoizedState.cache!==r&&(t.flags|=2048),Ln(Ye),ba(),n.pendingContext&&(n.context=n.pendingContext,n.pendingContext=null),(e===null||e.child===null)&&(ul(t)?yn(t):e===null||e.memoizedState.isDehydrated&&(t.flags&256)===0||(t.flags|=1024,af())),Ee(t),null;case 26:return n=t.memoizedState,e===null?(yn(t),n!==null?(Ee(t),zf(t,n)):(Ee(t),t.flags&=-16777217)):n?n!==e.memoizedState?(yn(t),Ee(t),zf(t,n)):(Ee(t),t.flags&=-16777217):(e.memoizedProps!==r&&yn(t),Ee(t),t.flags&=-16777217),null;case 27:fo(t),n=Fn.current;var a=t.type;if(e!==null&&t.stateNode!=null)e.memoizedProps!==r&&yn(t);else{if(!r){if(t.stateNode===null)throw Error(T(166));return Ee(t),null}e=ln.current,ul(t)?nf(t,e):(e=Ng(a,r,n),t.stateNode=e,yn(t))}return Ee(t),null;case 5:if(fo(t),n=t.type,e!==null&&t.stateNode!=null)e.memoizedProps!==r&&yn(t);else{if(!r){if(t.stateNode===null)throw Error(T(166));return Ee(t),null}if(e=ln.current,ul(t))nf(t,e);else{switch(a=Oo(Fn.current),e){case 1:e=a.createElementNS("http://www.w3.org/2000/svg",n);break;case 2:e=a.createElementNS("http://www.w3.org/1998/Math/MathML",n);break;default:switch(n){case"svg":e=a.createElementNS("http://www.w3.org/2000/svg",n);break;case"math":e=a.createElementNS("http://www.w3.org/1998/Math/MathML",n);break;case"script":e=a.createElement("div"),e.innerHTML="<script><\/script>",e=e.removeChild(e.firstChild);break;case"select":e=typeof r.is=="string"?a.createElement("select",{is:r.is}):a.createElement("select"),r.multiple?e.multiple=!0:r.size&&(e.size=r.size);break;default:e=typeof r.is=="string"?a.createElement(n,{is:r.is}):a.createElement(n)}}e[rt]=t,e[mt]=r;e:for(a=t.child;a!==null;){if(a.tag===5||a.tag===6)e.appendChild(a.stateNode);else if(a.tag!==4&&a.tag!==27&&a.child!==null){a.child.return=a,a=a.child;continue}if(a===t)break e;for(;a.sibling===null;){if(a.return===null||a.return===t)break e;a=a.return}a.sibling.return=a.return,a=a.sibling}t.stateNode=e;e:switch(tt(e,n,r),n){case"button":case"input":case"select":case"textarea":e=!!r.autoFocus;break e;case"img":e=!0;break e;default:e=!1}e&&yn(t)}}return Ee(t),t.flags&=-16777217,null;case 6:if(e&&t.stateNode!=null)e.memoizedProps!==r&&yn(t);else{if(typeof r!="string"&&t.stateNode===null)throw Error(T(166));if(e=Fn.current,ul(t)){if(e=t.stateNode,n=t.memoizedProps,r=null,a=st,a!==null)switch(a.tag){case 27:case 5:r=a.memoizedProps}e[rt]=t,e=!!(e.nodeValue===n||r!==null&&r.suppressHydrationWarning===!0||_g(e.nodeValue,n)),e||Nr(t)}else e=Oo(e).createTextNode(r),e[rt]=t,t.stateNode=e}return Ee(t),null;case 13:if(r=t.memoizedState,e===null||e.memoizedState!==null&&e.memoizedState.dehydrated!==null){if(a=ul(t),r!==null&&r.dehydrated!==null){if(e===null){if(!a)throw Error(T(318));if(a=t.memoizedState,a=a!==null?a.dehydrated:null,!a)throw Error(T(317));a[rt]=t}else ei(),(t.flags&128)===0&&(t.memoizedState=null),t.flags|=4;Ee(t),a=!1}else a=af(),e!==null&&e.memoizedState!==null&&(e.memoizedState.hydrationErrors=a),a=!0;if(!a)return t.flags&256?(Nn(t),t):(Nn(t),null)}if(Nn(t),(t.flags&128)!==0)return t.lanes=n,t;if(n=r!==null,e=e!==null&&e.memoizedState!==null,n){r=t.child,a=null,r.alternate!==null&&r.alternate.memoizedState!==null&&r.alternate.memoizedState.cachePool!==null&&(a=r.alternate.memoizedState.cachePool.pool);var l=null;r.memoizedState!==null&&r.memoizedState.cachePool!==null&&(l=r.memoizedState.cachePool.pool),l!==a&&(r.flags|=2048)}return n!==e&&n&&(t.child.flags|=8192),Yi(t,t.updateQueue),Ee(t),null;case 4:return ba(),e===null&&$u(t.stateNode.containerInfo),Ee(t),null;case 10:return Ln(t.type),Ee(t),null;case 19:if(Je(Ke),a=t.memoizedState,a===null)return Ee(t),null;if(r=(t.flags&128)!==0,l=a.rendering,l===null)if(r)pl(a,!1);else{if(Oe!==0||e!==null&&(e.flags&128)!==0)for(e=t.child;e!==null;){if(l=To(e),l!==null){for(t.flags|=128,pl(a,!1),e=l.updateQueue,t.updateQueue=e,Yi(t,e),t.subtreeFlags=0,e=n,n=t.child;n!==null;)Uh(n,e),n=n.sibling;return Le(Ke,Ke.current&1|2),t.child}e=e.sibling}a.tail!==null&&on()>Eo&&(t.flags|=128,r=!0,pl(a,!1),t.lanes=4194304)}else{if(!r)if(e=To(l),e!==null){if(t.flags|=128,r=!0,e=e.updateQueue,t.updateQueue=e,Yi(t,e),pl(a,!0),a.tail===null&&a.tailMode==="hidden"&&!l.alternate&&!ce)return Ee(t),null}else 2*on()-a.renderingStartTime>Eo&&n!==536870912&&(t.flags|=128,r=!0,pl(a,!1),t.lanes=4194304);a.isBackwards?(l.sibling=t.child,t.child=l):(e=a.last,e!==null?e.sibling=l:t.child=l,a.last=l)}return a.tail!==null?(t=a.tail,a.rendering=t,a.tail=t.sibling,a.renderingStartTime=on(),t.sibling=null,e=Ke.current,Le(Ke,r?e&1|2:e&1),t):(Ee(t),null);case 22:case 23:return Nn(t),Mu(),r=t.memoizedState!==null,e!==null?e.memoizedState!==null!==r&&(t.flags|=8192):r&&(t.flags|=8192),r?(n&536870912)!==0&&(t.flags&128)===0&&(Ee(t),t.subtreeFlags&6&&(t.flags|=8192)):Ee(t),n=t.updateQueue,n!==null&&Yi(t,n.retryQueue),n=null,e!==null&&e.memoizedState!==null&&e.memoizedState.cachePool!==null&&(n=e.memoizedState.cachePool.pool),r=null,t.memoizedState!==null&&t.memoizedState.cachePool!==null&&(r=t.memoizedState.cachePool.pool),r!==n&&(t.flags|=2048),e!==null&&Je(_r),null;case 24:return n=null,e!==null&&(n=e.memoizedState.cache),t.memoizedState.cache!==n&&(t.flags|=2048),Ln(Ye),Ee(t),null;case 25:return null;case 30:return null}throw Error(T(156,t.tag))}function w0(e,t){switch(_u(t),t.tag){case 1:return e=t.flags,e&65536?(t.flags=e&-65537|128,t):null;case 3:return Ln(Ye),ba(),e=t.flags,(e&65536)!==0&&(e&128)===0?(t.flags=e&-65537|128,t):null;case 26:case 27:case 5:return fo(t),null;case 13:if(Nn(t),e=t.memoizedState,e!==null&&e.dehydrated!==null){if(t.alternate===null)throw Error(T(340));ei()}return e=t.flags,e&65536?(t.flags=e&-65537|128,t):null;case 19:return Je(Ke),null;case 4:return ba(),null;case 10:return Ln(t.type),null;case 22:case 23:return Nn(t),Mu(),e!==null&&Je(_r),e=t.flags,e&65536?(t.flags=e&-65537|128,t):null;case 24:return Ln(Ye),null;case 25:return null;default:return null}}function Um(e,t){switch(_u(t),t.tag){case 3:Ln(Ye),ba();break;case 26:case 27:case 5:fo(t);break;case 4:ba();break;case 13:Nn(t);break;case 19:Je(Ke);break;case 10:Ln(t.type);break;case 22:case 23:Nn(t),Mu(),e!==null&&Je(_r);break;case 24:Ln(Ye)}}function ii(e,t){try{var n=t.updateQueue,r=n!==null?n.lastEffect:null;if(r!==null){var a=r.next;n=a;do{if((n.tag&e)===e){r=void 0;var l=n.create,i=n.inst;r=l(),i.destroy=r}n=n.next}while(n!==a)}}catch(o){ye(t,t.return,o)}}function ir(e,t,n){try{var r=t.updateQueue,a=r!==null?r.lastEffect:null;if(a!==null){var l=a.next;r=l;do{if((r.tag&e)===e){var i=r.inst,o=i.destroy;if(o!==void 0){i.destroy=void 0,a=t;var c=n,s=o;try{s()}catch(f){ye(a,c,f)}}}r=r.next}while(r!==l)}}catch(f){ye(t,t.return,f)}}function Gm(e){var t=e.updateQueue;if(t!==null){var n=e.stateNode;try{$h(t,n)}catch(r){ye(e,e.return,r)}}}function Im(e,t,n){n.props=zr(e.type,e.memoizedProps),n.state=e.memoizedState;try{n.componentWillUnmount()}catch(r){ye(e,t,r)}}function zl(e,t){try{var n=e.ref;if(n!==null){switch(e.tag){case 26:case 27:case 5:var r=e.stateNode;break;case 30:r=e.stateNode;break;default:r=e.stateNode}typeof n=="function"?e.refCleanup=n(r):n.current=r}}catch(a){ye(e,t,a)}}function an(e,t){var n=e.ref,r=e.refCleanup;if(n!==null)if(typeof r=="function")try{r()}catch(a){ye(e,t,a)}finally{e.refCleanup=null,e=e.alternate,e!=null&&(e.refCleanup=null)}else if(typeof n=="function")try{n(null)}catch(a){ye(e,t,a)}else n.current=null}function jm(e){var t=e.type,n=e.memoizedProps,r=e.stateNode;try{e:switch(t){case"button":case"input":case"select":case"textarea":n.autoFocus&&r.focus();break e;case"img":n.src?r.src=n.src:n.srcSet&&(r.srcset=n.srcSet)}}catch(a){ye(e,e.return,a)}}function ns(e,t,n){try{var r=e.stateNode;q0(r,e.type,n,t),r[mt]=t}catch(a){ye(e,e.return,a)}}function Ym(e){return e.tag===5||e.tag===3||e.tag===26||e.tag===27&&sr(e.type)||e.tag===4}function rs(e){e:for(;;){for(;e.sibling===null;){if(e.return===null||Ym(e.return))return null;e=e.return}for(e.sibling.return=e.return,e=e.sibling;e.tag!==5&&e.tag!==6&&e.tag!==18;){if(e.tag===27&&sr(e.type)||e.flags&2||e.child===null||e.tag===4)continue e;e.child.return=e,e=e.child}if(!(e.flags&2))return e.stateNode}}function js(e,t,n){var r=e.tag;if(r===5||r===6)e=e.stateNode,t?(n.nodeType===9?n.body:n.nodeName==="HTML"?n.ownerDocument.body:n).insertBefore(e,t):(t=n.nodeType===9?n.body:n.nodeName==="HTML"?n.ownerDocument.body:n,t.appendChild(e),n=n._reactRootContainer,n!=null||t.onclick!==null||(t.onclick=ec));else if(r!==4&&(r===27&&sr(e.type)&&(n=e.stateNode,t=null),e=e.child,e!==null))for(js(e,t,n),e=e.sibling;e!==null;)js(e,t,n),e=e.sibling}function zo(e,t,n){var r=e.tag;if(r===5||r===6)e=e.stateNode,t?n.insertBefore(e,t):n.appendChild(e);else if(r!==4&&(r===27&&sr(e.type)&&(n=e.stateNode),e=e.child,e!==null))for(zo(e,t,n),e=e.sibling;e!==null;)zo(e,t,n),e=e.sibling}function Km(e){var t=e.stateNode,n=e.memoizedProps;try{for(var r=e.type,a=t.attributes;a.length;)t.removeAttributeNode(a[0]);tt(t,r,n),t[rt]=e,t[mt]=n}catch(l){ye(e,e.return,l)}}var wn=!1,Ve=!1,as=!1,Ef=typeof WeakSet=="function"?WeakSet:Set,Xe=null;function k0(e,t){if(e=e.containerInfo,Js=Vo,e=Ah(e),bu(e)){if("selectionStart"in e)var n={start:e.selectionStart,end:e.selectionEnd};else e:{n=(n=e.ownerDocument)&&n.defaultView||window;var r=n.getSelection&&n.getSelection();if(r&&r.rangeCount!==0){n=r.anchorNode;var a=r.anchorOffset,l=r.focusNode;r=r.focusOffset;try{n.nodeType,l.nodeType}catch{n=null;break e}var i=0,o=-1,c=-1,s=0,f=0,h=e,u=null;t:for(;;){for(var p;h!==n||a!==0&&h.nodeType!==3||(o=i+a),h!==l||r!==0&&h.nodeType!==3||(c=i+r),h.nodeType===3&&(i+=h.nodeValue.length),(p=h.firstChild)!==null;)u=h,h=p;for(;;){if(h===e)break t;if(u===n&&++s===a&&(o=i),u===l&&++f===r&&(c=i),(p=h.nextSibling)!==null)break;h=u,u=h.parentNode}h=p}n=o===-1||c===-1?null:{start:o,end:c}}else n=null}n=n||{start:0,end:0}}else n=null;for(Ws={focusedElem:e,selectionRange:n},Vo=!1,Xe=t;Xe!==null;)if(t=Xe,e=t.child,(t.subtreeFlags&1024)!==0&&e!==null)e.return=t,Xe=e;else for(;Xe!==null;){switch(t=Xe,l=t.alternate,e=t.flags,t.tag){case 0:break;case 11:case 15:break;case 1:if((e&1024)!==0&&l!==null){e=void 0,n=t,a=l.memoizedProps,l=l.memoizedState,r=n.stateNode;try{var b=zr(n.type,a,n.elementType===n.type);e=r.getSnapshotBeforeUpdate(b,l),r.__reactInternalSnapshotBeforeUpdate=e}catch(y){ye(n,n.return,y)}}break;case 3:if((e&1024)!==0){if(e=t.stateNode.containerInfo,n=e.nodeType,n===9)tu(e);else if(n===1)switch(e.nodeName){case"HEAD":case"HTML":case"BODY":tu(e);break;default:e.textContent=""}}break;case 5:case 26:case 27:case 6:case 4:case 17:break;default:if((e&1024)!==0)throw Error(T(163))}if(e=t.sibling,e!==null){e.return=t.return,Xe=e;break}Xe=t.return}}function Qm(e,t,n){var r=n.flags;switch(n.tag){case 0:case 11:case 15:Vn(e,n),r&4&&ii(5,n);break;case 1:if(Vn(e,n),r&4)if(e=n.stateNode,t===null)try{e.componentDidMount()}catch(i){ye(n,n.return,i)}else{var a=zr(n.type,t.memoizedProps);t=t.memoizedState;try{e.componentDidUpdate(a,t,e.__reactInternalSnapshotBeforeUpdate)}catch(i){ye(n,n.return,i)}}r&64&&Gm(n),r&512&&zl(n,n.return);break;case 3:if(Vn(e,n),r&64&&(e=n.updateQueue,e!==null)){if(t=null,n.child!==null)switch(n.child.tag){case 27:case 5:t=n.child.stateNode;break;case 1:t=n.child.stateNode}try{$h(e,t)}catch(i){ye(n,n.return,i)}}break;case 27:t===null&&r&4&&Km(n);case 26:case 5:Vn(e,n),t===null&&r&4&&jm(n),r&512&&zl(n,n.return);break;case 12:Vn(e,n);break;case 13:Vn(e,n),r&4&&Zm(e,n),r&64&&(e=n.memoizedState,e!==null&&(e=e.dehydrated,e!==null&&(n=C0.bind(null,n),Q0(e,n))));break;case 22:if(r=n.memoizedState!==null||wn,!r){t=t!==null&&t.memoizedState!==null||Ve,a=wn;var l=Ve;wn=r,(Ve=t)&&!l?qn(e,n,(n.subtreeFlags&8772)!==0):Vn(e,n),wn=a,Ve=l}break;case 30:break;default:Vn(e,n)}}function $m(e){var t=e.alternate;t!==null&&(e.alternate=null,$m(t)),e.child=null,e.deletions=null,e.sibling=null,e.tag===5&&(t=e.stateNode,t!==null&&pu(t)),e.stateNode=null,e.return=null,e.dependencies=null,e.memoizedProps=null,e.memoizedState=null,e.pendingProps=null,e.stateNode=null,e.updateQueue=null}var Me=null,ft=!1;function xn(e,t,n){for(n=n.child;n!==null;)Xm(e,t,n),n=n.sibling}function Xm(e,t,n){if(Tt&&typeof Tt.onCommitFiberUnmount=="function")try{Tt.onCommitFiberUnmount(Xl,n)}catch{}switch(n.tag){case 26:Ve||an(n,t),xn(e,t,n),n.memoizedState?n.memoizedState.count--:n.stateNode&&(n=n.stateNode,n.parentNode.removeChild(n));break;case 27:Ve||an(n,t);var r=Me,a=ft;sr(n.type)&&(Me=n.stateNode,ft=!1),xn(e,t,n),Al(n.stateNode),Me=r,ft=a;break;case 5:Ve||an(n,t);case 6:if(r=Me,a=ft,Me=null,xn(e,t,n),Me=r,ft=a,Me!==null)if(ft)try{(Me.nodeType===9?Me.body:Me.nodeName==="HTML"?Me.ownerDocument.body:Me).removeChild(n.stateNode)}catch(l){ye(n,t,l)}else try{Me.removeChild(n.stateNode)}catch(l){ye(n,t,l)}break;case 18:Me!==null&&(ft?(e=Me,jf(e.nodeType===9?e.body:e.nodeName==="HTML"?e.ownerDocument.body:e,n.stateNode),Ql(e)):jf(Me,n.stateNode));break;case 4:r=Me,a=ft,Me=n.stateNode.containerInfo,ft=!0,xn(e,t,n),Me=r,ft=a;break;case 0:case 11:case 14:case 15:Ve||ir(2,n,t),Ve||ir(4,n,t),xn(e,t,n);break;case 1:Ve||(an(n,t),r=n.stateNode,typeof r.componentWillUnmount=="function"&&Im(n,t,r)),xn(e,t,n);break;case 21:xn(e,t,n);break;case 22:Ve=(r=Ve)||n.memoizedState!==null,xn(e,t,n),Ve=r;break;default:xn(e,t,n)}}function Zm(e,t){if(t.memoizedState===null&&(e=t.alternate,e!==null&&(e=e.memoizedState,e!==null&&(e=e.dehydrated,e!==null))))try{Ql(e)}catch(n){ye(t,t.return,n)}}function _0(e){switch(e.tag){case 13:case 19:var t=e.stateNode;return t===null&&(t=e.stateNode=new Ef),t;case 22:return e=e.stateNode,t=e._retryCache,t===null&&(t=e._retryCache=new Ef),t;default:throw Error(T(435,e.tag))}}function ls(e,t){var n=_0(e);t.forEach(function(r){var a=R0.bind(null,e,r);n.has(r)||(n.add(r),r.then(a,a))})}function wt(e,t){var n=t.deletions;if(n!==null)for(var r=0;r<n.length;r++){var a=n[r],l=e,i=t,o=i;e:for(;o!==null;){switch(o.tag){case 27:if(sr(o.type)){Me=o.stateNode,ft=!1;break e}break;case 5:Me=o.stateNode,ft=!1;break e;case 3:case 4:Me=o.stateNode.containerInfo,ft=!0;break e}o=o.return}if(Me===null)throw Error(T(160));Xm(l,i,a),Me=null,ft=!1,l=a.alternate,l!==null&&(l.return=null),a.return=null}if(t.subtreeFlags&13878)for(t=t.child;t!==null;)Fm(t,e),t=t.sibling}var Qt=null;function Fm(e,t){var n=e.alternate,r=e.flags;switch(e.tag){case 0:case 11:case 14:case 15:wt(t,e),kt(e),r&4&&(ir(3,e,e.return),ii(3,e),ir(5,e,e.return));break;case 1:wt(t,e),kt(e),r&512&&(Ve||n===null||an(n,n.return)),r&64&&wn&&(e=e.updateQueue,e!==null&&(r=e.callbacks,r!==null&&(n=e.shared.hiddenCallbacks,e.shared.hiddenCallbacks=n===null?r:n.concat(r))));break;case 26:var a=Qt;if(wt(t,e),kt(e),r&512&&(Ve||n===null||an(n,n.return)),r&4){var l=n!==null?n.memoizedState:null;if(r=e.memoizedState,n===null)if(r===null)if(e.stateNode===null){e:{r=e.type,n=e.memoizedProps,a=a.ownerDocument||a;t:switch(r){case"title":l=a.getElementsByTagName("title")[0],(!l||l[Jl]||l[rt]||l.namespaceURI==="http://www.w3.org/2000/svg"||l.hasAttribute("itemprop"))&&(l=a.createElement(r),a.head.insertBefore(l,a.querySelector("head > title"))),tt(l,r,n),l[rt]=e,Ze(l),r=l;break e;case"link":var i=Xf("link","href",a).get(r+(n.href||""));if(i){for(var o=0;o<i.length;o++)if(l=i[o],l.getAttribute("href")===(n.href==null||n.href===""?null:n.href)&&l.getAttribute("rel")===(n.rel==null?null:n.rel)&&l.getAttribute("title")===(n.title==null?null:n.title)&&l.getAttribute("crossorigin")===(n.crossOrigin==null?null:n.crossOrigin)){i.splice(o,1);break t}}l=a.createElement(r),tt(l,r,n),a.head.appendChild(l);break;case"meta":if(i=Xf("meta","content",a).get(r+(n.content||""))){for(o=0;o<i.length;o++)if(l=i[o],l.getAttribute("content")===(n.content==null?null:""+n.content)&&l.getAttribute("name")===(n.name==null?null:n.name)&&l.getAttribute("property")===(n.property==null?null:n.property)&&l.getAttribute("http-equiv")===(n.httpEquiv==null?null:n.httpEquiv)&&l.getAttribute("charset")===(n.charSet==null?null:n.charSet)){i.splice(o,1);break t}}l=a.createElement(r),tt(l,r,n),a.head.appendChild(l);break;default:throw Error(T(468,r))}l[rt]=e,Ze(l),r=l}e.stateNode=r}else Zf(a,e.type,e.stateNode);else e.stateNode=$f(a,r,e.memoizedProps);else l!==r?(l===null?n.stateNode!==null&&(n=n.stateNode,n.parentNode.removeChild(n)):l.count--,r===null?Zf(a,e.type,e.stateNode):$f(a,r,e.memoizedProps)):r===null&&e.stateNode!==null&&ns(e,e.memoizedProps,n.memoizedProps)}break;case 27:wt(t,e),kt(e),r&512&&(Ve||n===null||an(n,n.return)),n!==null&&r&4&&ns(e,e.memoizedProps,n.memoizedProps);break;case 5:if(wt(t,e),kt(e),r&512&&(Ve||n===null||an(n,n.return)),e.flags&32){a=e.stateNode;try{xa(a,"")}catch(p){ye(e,e.return,p)}}r&4&&e.stateNode!=null&&(a=e.memoizedProps,ns(e,a,n!==null?n.memoizedProps:a)),r&1024&&(as=!0);break;case 6:if(wt(t,e),kt(e),r&4){if(e.stateNode===null)throw Error(T(162));r=e.memoizedProps,n=e.stateNode;try{n.nodeValue=r}catch(p){ye(e,e.return,p)}}break;case 3:if(co=null,a=Qt,Qt=Ho(t.containerInfo),wt(t,e),Qt=a,kt(e),r&4&&n!==null&&n.memoizedState.isDehydrated)try{Ql(t.containerInfo)}catch(p){ye(e,e.return,p)}as&&(as=!1,Jm(e));break;case 4:r=Qt,Qt=Ho(e.stateNode.containerInfo),wt(t,e),kt(e),Qt=r;break;case 12:wt(t,e),kt(e);break;case 13:wt(t,e),kt(e),e.child.flags&8192&&e.memoizedState!==null!=(n!==null&&n.memoizedState!==null)&&(Yu=on()),r&4&&(r=e.updateQueue,r!==null&&(e.updateQueue=null,ls(e,r)));break;case 22:a=e.memoizedState!==null;var c=n!==null&&n.memoizedState!==null,s=wn,f=Ve;if(wn=s||a,Ve=f||c,wt(t,e),Ve=f,wn=s,kt(e),r&8192)e:for(t=e.stateNode,t._visibility=a?t._visibility&-2:t._visibility|1,a&&(n===null||c||wn||Ve||br(e)),n=null,t=e;;){if(t.tag===5||t.tag===26){if(n===null){c=n=t;try{if(l=c.stateNode,a)i=l.style,typeof i.setProperty=="function"?i.setProperty("display","none","important"):i.display="none";else{o=c.stateNode;var h=c.memoizedProps.style,u=h!=null&&h.hasOwnProperty("display")?h.display:null;o.style.display=u==null||typeof u=="boolean"?"":(""+u).trim()}}catch(p){ye(c,c.return,p)}}}else if(t.tag===6){if(n===null){c=t;try{c.stateNode.nodeValue=a?"":c.memoizedProps}catch(p){ye(c,c.return,p)}}}else if((t.tag!==22&&t.tag!==23||t.memoizedState===null||t===e)&&t.child!==null){t.child.return=t,t=t.child;continue}if(t===e)break e;for(;t.sibling===null;){if(t.return===null||t.return===e)break e;n===t&&(n=null),t=t.return}n===t&&(n=null),t.sibling.return=t.return,t=t.sibling}r&4&&(r=e.updateQueue,r!==null&&(n=r.retryQueue,n!==null&&(r.retryQueue=null,ls(e,n))));break;case 19:wt(t,e),kt(e),r&4&&(r=e.updateQueue,r!==null&&(e.updateQueue=null,ls(e,r)));break;case 30:break;case 21:break;default:wt(t,e),kt(e)}}function kt(e){var t=e.flags;if(t&2){try{for(var n,r=e.return;r!==null;){if(Ym(r)){n=r;break}r=r.return}if(n==null)throw Error(T(160));switch(n.tag){case 27:var a=n.stateNode,l=rs(e);zo(e,l,a);break;case 5:var i=n.stateNode;n.flags&32&&(xa(i,""),n.flags&=-33);var o=rs(e);zo(e,o,i);break;case 3:case 4:var c=n.stateNode.containerInfo,s=rs(e);js(e,s,c);break;default:throw Error(T(161))}}catch(f){ye(e,e.return,f)}e.flags&=-3}t&4096&&(e.flags&=-4097)}function Jm(e){if(e.subtreeFlags&1024)for(e=e.child;e!==null;){var t=e;Jm(t),t.tag===5&&t.flags&1024&&t.stateNode.reset(),e=e.sibling}}function Vn(e,t){if(t.subtreeFlags&8772)for(t=t.child;t!==null;)Qm(e,t.alternate,t),t=t.sibling}function br(e){for(e=e.child;e!==null;){var t=e;switch(t.tag){case 0:case 11:case 14:case 15:ir(4,t,t.return),br(t);break;case 1:an(t,t.return);var n=t.stateNode;typeof n.componentWillUnmount=="function"&&Im(t,t.return,n),br(t);break;case 27:Al(t.stateNode);case 26:case 5:an(t,t.return),br(t);break;case 22:t.memoizedState===null&&br(t);break;case 30:br(t);break;default:br(t)}e=e.sibling}}function qn(e,t,n){for(n=n&&(t.subtreeFlags&8772)!==0,t=t.child;t!==null;){var r=t.alternate,a=e,l=t,i=l.flags;switch(l.tag){case 0:case 11:case 15:qn(a,l,n),ii(4,l);break;case 1:if(qn(a,l,n),r=l,a=r.stateNode,typeof a.componentDidMount=="function")try{a.componentDidMount()}catch(s){ye(r,r.return,s)}if(r=l,a=r.updateQueue,a!==null){var o=r.stateNode;try{var c=a.shared.hiddenCallbacks;if(c!==null)for(a.shared.hiddenCallbacks=null,a=0;a<c.length;a++)Qh(c[a],o)}catch(s){ye(r,r.return,s)}}n&&i&64&&Gm(l),zl(l,l.return);break;case 27:Km(l);case 26:case 5:qn(a,l,n),n&&r===null&&i&4&&jm(l),zl(l,l.return);break;case 12:qn(a,l,n);break;case 13:qn(a,l,n),n&&i&4&&Zm(a,l);break;case 22:l.memoizedState===null&&qn(a,l,n),zl(l,l.return);break;case 30:break;default:qn(a,l,n)}t=t.sibling}}function Uu(e,t){var n=null;e!==null&&e.memoizedState!==null&&e.memoizedState.cachePool!==null&&(n=e.memoizedState.cachePool.pool),e=null,t.memoizedState!==null&&t.memoizedState.cachePool!==null&&(e=t.memoizedState.cachePool.pool),e!==n&&(e!=null&&e.refCount++,n!=null&&ni(n))}function Gu(e,t){e=null,t.alternate!==null&&(e=t.alternate.memoizedState.cache),t=t.memoizedState.cache,t!==e&&(t.refCount++,e!=null&&ni(e))}function nn(e,t,n,r){if(t.subtreeFlags&10256)for(t=t.child;t!==null;)Wm(e,t,n,r),t=t.sibling}function Wm(e,t,n,r){var a=t.flags;switch(t.tag){case 0:case 11:case 15:nn(e,t,n,r),a&2048&&ii(9,t);break;case 1:nn(e,t,n,r);break;case 3:nn(e,t,n,r),a&2048&&(e=null,t.alternate!==null&&(e=t.alternate.memoizedState.cache),t=t.memoizedState.cache,t!==e&&(t.refCount++,e!=null&&ni(e)));break;case 12:if(a&2048){nn(e,t,n,r),e=t.stateNode;try{var l=t.memoizedProps,i=l.id,o=l.onPostCommit;typeof o=="function"&&o(i,t.alternate===null?"mount":"update",e.passiveEffectDuration,-0)}catch(c){ye(t,t.return,c)}}else nn(e,t,n,r);break;case 13:nn(e,t,n,r);break;case 23:break;case 22:l=t.stateNode,i=t.alternate,t.memoizedState!==null?l._visibility&2?nn(e,t,n,r):El(e,t):l._visibility&2?nn(e,t,n,r):(l._visibility|=2,Zr(e,t,n,r,(t.subtreeFlags&10256)!==0)),a&2048&&Uu(i,t);break;case 24:nn(e,t,n,r),a&2048&&Gu(t.alternate,t);break;default:nn(e,t,n,r)}}function Zr(e,t,n,r,a){for(a=a&&(t.subtreeFlags&10256)!==0,t=t.child;t!==null;){var l=e,i=t,o=n,c=r,s=i.flags;switch(i.tag){case 0:case 11:case 15:Zr(l,i,o,c,a),ii(8,i);break;case 23:break;case 22:var f=i.stateNode;i.memoizedState!==null?f._visibility&2?Zr(l,i,o,c,a):El(l,i):(f._visibility|=2,Zr(l,i,o,c,a)),a&&s&2048&&Uu(i.alternate,i);break;case 24:Zr(l,i,o,c,a),a&&s&2048&&Gu(i.alternate,i);break;default:Zr(l,i,o,c,a)}t=t.sibling}}function El(e,t){if(t.subtreeFlags&10256)for(t=t.child;t!==null;){var n=e,r=t,a=r.flags;switch(r.tag){case 22:El(n,r),a&2048&&Uu(r.alternate,r);break;case 24:El(n,r),a&2048&&Gu(r.alternate,r);break;default:El(n,r)}t=t.sibling}}var yl=8192;function Qr(e){if(e.subtreeFlags&yl)for(e=e.child;e!==null;)eg(e),e=e.sibling}function eg(e){switch(e.tag){case 26:Qr(e),e.flags&yl&&e.memoizedState!==null&&ix(Qt,e.memoizedState,e.memoizedProps);break;case 5:Qr(e);break;case 3:case 4:var t=Qt;Qt=Ho(e.stateNode.containerInfo),Qr(e),Qt=t;break;case 22:e.memoizedState===null&&(t=e.alternate,t!==null&&t.memoizedState!==null?(t=yl,yl=16777216,Qr(e),yl=t):Qr(e));break;default:Qr(e)}}function tg(e){var t=e.alternate;if(t!==null&&(e=t.child,e!==null)){t.child=null;do t=e.sibling,e.sibling=null,e=t;while(e!==null)}}function fl(e){var t=e.deletions;if((e.flags&16)!==0){if(t!==null)for(var n=0;n<t.length;n++){var r=t[n];Xe=r,rg(r,e)}tg(e)}if(e.subtreeFlags&10256)for(e=e.child;e!==null;)ng(e),e=e.sibling}function ng(e){switch(e.tag){case 0:case 11:case 15:fl(e),e.flags&2048&&ir(9,e,e.return);break;case 3:fl(e);break;case 12:fl(e);break;case 22:var t=e.stateNode;e.memoizedState!==null&&t._visibility&2&&(e.return===null||e.return.tag!==13)?(t._visibility&=-3,io(e)):fl(e);break;default:fl(e)}}function io(e){var t=e.deletions;if((e.flags&16)!==0){if(t!==null)for(var n=0;n<t.length;n++){var r=t[n];Xe=r,rg(r,e)}tg(e)}for(e=e.child;e!==null;){switch(t=e,t.tag){case 0:case 11:case 15:ir(8,t,t.return),io(t);break;case 22:n=t.stateNode,n._visibility&2&&(n._visibility&=-3,io(t));break;default:io(t)}e=e.sibling}}function rg(e,t){for(;Xe!==null;){var n=Xe;switch(n.tag){case 0:case 11:case 15:ir(8,n,t);break;case 23:case 22:if(n.memoizedState!==null&&n.memoizedState.cachePool!==null){var r=n.memoizedState.cachePool.pool;r!=null&&r.refCount++}break;case 24:ni(n.memoizedState.cache)}if(r=n.child,r!==null)r.return=n,Xe=r;else e:for(n=e;Xe!==null;){r=Xe;var a=r.sibling,l=r.return;if($m(r),r===n){Xe=null;break e}if(a!==null){a.return=l,Xe=a;break e}Xe=l}}}var S0={getCacheForType:function(e){var t=at(Ye),n=t.data.get(e);return n===void 0&&(n=e(),t.data.set(e,n)),n}},T0=typeof WeakMap=="function"?WeakMap:Map,fe=0,we=null,F=null,ne=0,pe=0,_t=null,Xn=!1,Ra=!1,Iu=!1,Rn=0,Oe=0,or=0,Sr=0,ju=0,qt=0,Ta=0,Cl=null,ht=null,Ys=!1,Yu=0,Eo=1/0,Co=null,er=null,et=0,tr=null,Na=null,va=0,Ks=0,Qs=null,ag=null,Rl=0,$s=null;function Mt(){if((fe&2)!==0&&ne!==0)return ne&-ne;if(G.T!==null){var e=wa;return e!==0?e:Qu()}return mh()}function lg(){qt===0&&(qt=(ne&536870912)===0||ce?dh():536870912);var e=Ut.current;return e!==null&&(e.flags|=32),qt}function Lt(e,t,n){(e===we&&(pe===2||pe===9)||e.cancelPendingCommit!==null)&&(Ma(e,0),Zn(e,ne,qt,!1)),Fl(e,n),((fe&2)===0||e!==we)&&(e===we&&((fe&2)===0&&(Sr|=n),Oe===4&&Zn(e,ne,qt,!1)),un(e))}function ig(e,t,n){if((fe&6)!==0)throw Error(T(327));var r=!n&&(t&124)===0&&(t&e.expiredLanes)===0||Zl(e,t),a=r?L0(e,t):is(e,t,!0),l=r;do{if(a===0){Ra&&!r&&Zn(e,t,0,!1);break}else{if(n=e.current.alternate,l&&!N0(n)){a=is(e,t,!1),l=!1;continue}if(a===2){if(l=t,e.errorRecoveryDisabledLanes&l)var i=0;else i=e.pendingLanes&-536870913,i=i!==0?i:i&536870912?536870912:0;if(i!==0){t=i;e:{var o=e;a=Cl;var c=o.current.memoizedState.isDehydrated;if(c&&(Ma(o,i).flags|=256),i=is(o,i,!1),i!==2){if(Iu&&!c){o.errorRecoveryDisabledLanes|=l,Sr|=l,a=4;break e}l=ht,ht=a,l!==null&&(ht===null?ht=l:ht.push.apply(ht,l))}a=i}if(l=!1,a!==2)continue}}if(a===1){Ma(e,0),Zn(e,t,0,!0);break}e:{switch(r=e,l=a,l){case 0:case 1:throw Error(T(345));case 4:if((t&4194048)!==t)break;case 6:Zn(r,t,qt,!Xn);break e;case 2:ht=null;break;case 3:case 5:break;default:throw Error(T(329))}if((t&62914560)===t&&(a=Yu+300-on(),10<a)){if(Zn(r,t,qt,!Xn),Uo(r,0,!0)!==0)break e;r.timeoutHandle=Tg(Cf.bind(null,r,n,ht,Co,Ys,t,qt,Sr,Ta,Xn,l,2,-0,0),a);break e}Cf(r,n,ht,Co,Ys,t,qt,Sr,Ta,Xn,l,0,-0,0)}}break}while(!0);un(e)}function Cf(e,t,n,r,a,l,i,o,c,s,f,h,u,p){if(e.timeoutHandle=-1,h=t.subtreeFlags,(h&8192||(h&16785408)===16785408)&&(Il={stylesheets:null,count:0,unsuspend:lx},eg(t),h=ox(),h!==null)){e.cancelPendingCommit=h(Af.bind(null,e,t,l,n,r,a,i,o,c,f,1,u,p)),Zn(e,l,i,!s);return}Af(e,t,l,n,r,a,i,o,c)}function N0(e){for(var t=e;;){var n=t.tag;if((n===0||n===11||n===15)&&t.flags&16384&&(n=t.updateQueue,n!==null&&(n=n.stores,n!==null)))for(var r=0;r<n.length;r++){var a=n[r],l=a.getSnapshot;a=a.value;try{if(!zt(l(),a))return!1}catch{return!1}}if(n=t.child,t.subtreeFlags&16384&&n!==null)n.return=t,t=n;else{if(t===e)break;for(;t.sibling===null;){if(t.return===null||t.return===e)return!0;t=t.return}t.sibling.return=t.return,t=t.sibling}}return!0}function Zn(e,t,n,r){t&=~ju,t&=~Sr,e.suspendedLanes|=t,e.pingedLanes&=~t,r&&(e.warmLanes|=t),r=e.expirationTimes;for(var a=t;0<a;){var l=31-Nt(a),i=1<<l;r[l]=-1,a&=~i}n!==0&&fh(e,n,t)}function Fo(){return(fe&6)===0?(oi(0,!1),!1):!0}function Ku(){if(F!==null){if(pe===0)var e=F.return;else e=F,Tn=Ar=null,Ru(e),ga=null,ql=0,e=F;for(;e!==null;)Um(e.alternate,e),e=e.return;F=null}}function Ma(e,t){var n=e.timeoutHandle;n!==-1&&(e.timeoutHandle=-1,G0(n)),n=e.cancelPendingCommit,n!==null&&(e.cancelPendingCommit=null,n()),Ku(),we=e,F=n=Mn(e.current,null),ne=t,pe=0,_t=null,Xn=!1,Ra=Zl(e,t),Iu=!1,Ta=qt=ju=Sr=or=Oe=0,ht=Cl=null,Ys=!1,(t&8)!==0&&(t|=t&32);var r=e.entangledLanes;if(r!==0)for(e=e.entanglements,r&=t;0<r;){var a=31-Nt(r),l=1<<a;t|=e[a],r&=~l}return Rn=t,Yo(),n}function og(e,t){Q=null,G.H=So,t===ri||t===Qo?(t=sf(),pe=3):t===Yh?(t=sf(),pe=4):pe=t===Om?8:t!==null&&typeof t=="object"&&typeof t.then=="function"?6:1,_t=t,F===null&&(Oe=1,Mo(e,Vt(t,e.current)))}function cg(){var e=G.H;return G.H=So,e===null?So:e}function sg(){var e=G.A;return G.A=S0,e}function Xs(){Oe=4,Xn||(ne&4194048)!==ne&&Ut.current!==null||(Ra=!0),(or&134217727)===0&&(Sr&134217727)===0||we===null||Zn(we,ne,qt,!1)}function is(e,t,n){var r=fe;fe|=2;var a=cg(),l=sg();(we!==e||ne!==t)&&(Co=null,Ma(e,t)),t=!1;var i=Oe;e:do try{if(pe!==0&&F!==null){var o=F,c=_t;switch(pe){case 8:Ku(),i=6;break e;case 3:case 2:case 9:case 6:Ut.current===null&&(t=!0);var s=pe;if(pe=0,_t=null,sa(e,o,c,s),n&&Ra){i=0;break e}break;default:s=pe,pe=0,_t=null,sa(e,o,c,s)}}M0(),i=Oe;break}catch(f){og(e,f)}while(!0);return t&&e.shellSuspendCounter++,Tn=Ar=null,fe=r,G.H=a,G.A=l,F===null&&(we=null,ne=0,Yo()),i}function M0(){for(;F!==null;)ug(F)}function L0(e,t){var n=fe;fe|=2;var r=cg(),a=sg();we!==e||ne!==t?(Co=null,Eo=on()+500,Ma(e,t)):Ra=Zl(e,t);e:do try{if(pe!==0&&F!==null){t=F;var l=_t;t:switch(pe){case 1:pe=0,_t=null,sa(e,t,l,1);break;case 2:case 9:if(cf(l)){pe=0,_t=null,Rf(t);break}t=function(){pe!==2&&pe!==9||we!==e||(pe=7),un(e)},l.then(t,t);break e;case 3:pe=7;break e;case 4:pe=5;break e;case 7:cf(l)?(pe=0,_t=null,Rf(t)):(pe=0,_t=null,sa(e,t,l,7));break;case 5:var i=null;switch(F.tag){case 26:i=F.memoizedState;case 5:case 27:var o=F;if(!i||zg(i)){pe=0,_t=null;var c=o.sibling;if(c!==null)F=c;else{var s=o.return;s!==null?(F=s,Jo(s)):F=null}break t}}pe=0,_t=null,sa(e,t,l,5);break;case 6:pe=0,_t=null,sa(e,t,l,6);break;case 8:Ku(),Oe=6;break e;default:throw Error(T(462))}}z0();break}catch(f){og(e,f)}while(!0);return Tn=Ar=null,G.H=r,G.A=a,fe=n,F!==null?0:(we=null,ne=0,Yo(),Oe)}function z0(){for(;F!==null&&!Fb();)ug(F)}function ug(e){var t=qm(e.alternate,e,Rn);e.memoizedProps=e.pendingProps,t===null?Jo(e):F=t}function Rf(e){var t=e,n=t.alternate;switch(t.tag){case 15:case 0:t=Tf(n,t,t.pendingProps,t.type,void 0,ne);break;case 11:t=Tf(n,t,t.pendingProps,t.type.render,t.ref,ne);break;case 5:Ru(t);default:Um(n,t),t=F=Uh(t,Rn),t=qm(n,t,Rn)}e.memoizedProps=e.pendingProps,t===null?Jo(e):F=t}function sa(e,t,n,r){Tn=Ar=null,Ru(t),ga=null,ql=0;var a=t.return;try{if(b0(e,a,t,n,ne)){Oe=1,Mo(e,Vt(n,e.current)),F=null;return}}catch(l){if(a!==null)throw F=a,l;Oe=1,Mo(e,Vt(n,e.current)),F=null;return}t.flags&32768?(ce||r===1?e=!0:Ra||(ne&536870912)!==0?e=!1:(Xn=e=!0,(r===2||r===9||r===3||r===6)&&(r=Ut.current,r!==null&&r.tag===13&&(r.flags|=16384))),dg(t,e)):Jo(t)}function Jo(e){var t=e;do{if((t.flags&32768)!==0){dg(t,Xn);return}e=t.return;var n=x0(t.alternate,t,Rn);if(n!==null){F=n;return}if(t=t.sibling,t!==null){F=t;return}F=t=e}while(t!==null);Oe===0&&(Oe=5)}function dg(e,t){do{var n=w0(e.alternate,e);if(n!==null){n.flags&=32767,F=n;return}if(n=e.return,n!==null&&(n.flags|=32768,n.subtreeFlags=0,n.deletions=null),!t&&(e=e.sibling,e!==null)){F=e;return}F=e=n}while(e!==null);Oe=6,F=null}function Af(e,t,n,r,a,l,i,o,c){e.cancelPendingCommit=null;do Wo();while(et!==0);if((fe&6)!==0)throw Error(T(327));if(t!==null){if(t===e.current)throw Error(T(177));if(l=t.lanes|t.childLanes,l|=yu,oy(e,n,l,i,o,c),e===we&&(F=we=null,ne=0),Na=t,tr=e,va=n,Ks=l,Qs=a,ag=r,(t.subtreeFlags&10256)!==0||(t.flags&10256)!==0?(e.callbackNode=null,e.callbackPriority=0,A0(ho,function(){return gg(!0),null})):(e.callbackNode=null,e.callbackPriority=0),r=(t.flags&13878)!==0,(t.subtreeFlags&13878)!==0||r){r=G.T,G.T=null,a=se.p,se.p=2,i=fe,fe|=4;try{k0(e,t,n)}finally{fe=i,se.p=a,G.T=r}}et=1,pg(),fg(),hg()}}function pg(){if(et===1){et=0;var e=tr,t=Na,n=(t.flags&13878)!==0;if((t.subtreeFlags&13878)!==0||n){n=G.T,G.T=null;var r=se.p;se.p=2;var a=fe;fe|=4;try{Fm(t,e);var l=Ws,i=Ah(e.containerInfo),o=l.focusedElem,c=l.selectionRange;if(i!==o&&o&&o.ownerDocument&&Rh(o.ownerDocument.documentElement,o)){if(c!==null&&bu(o)){var s=c.start,f=c.end;if(f===void 0&&(f=s),"selectionStart"in o)o.selectionStart=s,o.selectionEnd=Math.min(f,o.value.length);else{var h=o.ownerDocument||document,u=h&&h.defaultView||window;if(u.getSelection){var p=u.getSelection(),b=o.textContent.length,y=Math.min(c.start,b),L=c.end===void 0?y:Math.min(c.end,b);!p.extend&&y>L&&(i=L,L=y,y=i);var m=Wp(o,y),d=Wp(o,L);if(m&&d&&(p.rangeCount!==1||p.anchorNode!==m.node||p.anchorOffset!==m.offset||p.focusNode!==d.node||p.focusOffset!==d.offset)){var g=h.createRange();g.setStart(m.node,m.offset),p.removeAllRanges(),y>L?(p.addRange(g),p.extend(d.node,d.offset)):(g.setEnd(d.node,d.offset),p.addRange(g))}}}}for(h=[],p=o;p=p.parentNode;)p.nodeType===1&&h.push({element:p,left:p.scrollLeft,top:p.scrollTop});for(typeof o.focus=="function"&&o.focus(),o=0;o<h.length;o++){var v=h[o];v.element.scrollLeft=v.left,v.element.scrollTop=v.top}}Vo=!!Js,Ws=Js=null}finally{fe=a,se.p=r,G.T=n}}e.current=t,et=2}}function fg(){if(et===2){et=0;var e=tr,t=Na,n=(t.flags&8772)!==0;if((t.subtreeFlags&8772)!==0||n){n=G.T,G.T=null;var r=se.p;se.p=2;var a=fe;fe|=4;try{Qm(e,t.alternate,t)}finally{fe=a,se.p=r,G.T=n}}et=3}}function hg(){if(et===4||et===3){et=0,Jb();var e=tr,t=Na,n=va,r=ag;(t.subtreeFlags&10256)!==0||(t.flags&10256)!==0?et=5:(et=0,Na=tr=null,mg(e,e.pendingLanes));var a=e.pendingLanes;if(a===0&&(er=null),du(n),t=t.stateNode,Tt&&typeof Tt.onCommitFiberRoot=="function")try{Tt.onCommitFiberRoot(Xl,t,void 0,(t.current.flags&128)===128)}catch{}if(r!==null){t=G.T,a=se.p,se.p=2,G.T=null;try{for(var l=e.onRecoverableError,i=0;i<r.length;i++){var o=r[i];l(o.value,{componentStack:o.stack})}}finally{G.T=t,se.p=a}}(va&3)!==0&&Wo(),un(e),a=e.pendingLanes,(n&4194090)!==0&&(a&42)!==0?e===$s?Rl++:(Rl=0,$s=e):Rl=0,oi(0,!1)}}function mg(e,t){(e.pooledCacheLanes&=t)===0&&(t=e.pooledCache,t!=null&&(e.pooledCache=null,ni(t)))}function Wo(e){return pg(),fg(),hg(),gg(e)}function gg(){if(et!==5)return!1;var e=tr,t=Ks;Ks=0;var n=du(va),r=G.T,a=se.p;try{se.p=32>n?32:n,G.T=null,n=Qs,Qs=null;var l=tr,i=va;if(et=0,Na=tr=null,va=0,(fe&6)!==0)throw Error(T(331));var o=fe;if(fe|=4,ng(l.current),Wm(l,l.current,i,n),fe=o,oi(0,!1),Tt&&typeof Tt.onPostCommitFiberRoot=="function")try{Tt.onPostCommitFiberRoot(Xl,l)}catch{}return!0}finally{se.p=a,G.T=r,mg(e,t)}}function Df(e,t,n){t=Vt(n,t),t=Us(e.stateNode,t,2),e=Wn(e,t,2),e!==null&&(Fl(e,2),un(e))}function ye(e,t,n){if(e.tag===3)Df(e,e,n);else for(;t!==null;){if(t.tag===3){Df(t,e,n);break}else if(t.tag===1){var r=t.stateNode;if(typeof t.type.getDerivedStateFromError=="function"||typeof r.componentDidCatch=="function"&&(er===null||!er.has(r))){e=Vt(n,e),n=Am(2),r=Wn(t,n,2),r!==null&&(Dm(n,r,t,e),Fl(r,2),un(r));break}}t=t.return}}function os(e,t,n){var r=e.pingCache;if(r===null){r=e.pingCache=new T0;var a=new Set;r.set(t,a)}else a=r.get(t),a===void 0&&(a=new Set,r.set(t,a));a.has(n)||(Iu=!0,a.add(n),e=E0.bind(null,e,t,n),t.then(e,e))}function E0(e,t,n){var r=e.pingCache;r!==null&&r.delete(t),e.pingedLanes|=e.suspendedLanes&n,e.warmLanes&=~n,we===e&&(ne&n)===n&&(Oe===4||Oe===3&&(ne&62914560)===ne&&300>on()-Yu?(fe&2)===0&&Ma(e,0):ju|=n,Ta===ne&&(Ta=0)),un(e)}function vg(e,t){t===0&&(t=ph()),e=Ca(e,t),e!==null&&(Fl(e,t),un(e))}function C0(e){var t=e.memoizedState,n=0;t!==null&&(n=t.retryLane),vg(e,n)}function R0(e,t){var n=0;switch(e.tag){case 13:var r=e.stateNode,a=e.memoizedState;a!==null&&(n=a.retryLane);break;case 19:r=e.stateNode;break;case 22:r=e.stateNode._retryCache;break;default:throw Error(T(314))}r!==null&&r.delete(t),vg(e,n)}function A0(e,t){return su(e,t)}var Ro=null,Fr=null,Zs=!1,Ao=!1,cs=!1,Tr=0;function un(e){e!==Fr&&e.next===null&&(Fr===null?Ro=Fr=e:Fr=Fr.next=e),Ao=!0,Zs||(Zs=!0,O0())}function oi(e,t){if(!cs&&Ao){cs=!0;do for(var n=!1,r=Ro;r!==null;){if(!t)if(e!==0){var a=r.pendingLanes;if(a===0)var l=0;else{var i=r.suspendedLanes,o=r.pingedLanes;l=(1<<31-Nt(42|e)+1)-1,l&=a&~(i&~o),l=l&201326741?l&201326741|1:l?l|2:0}l!==0&&(n=!0,Of(r,l))}else l=ne,l=Uo(r,r===we?l:0,r.cancelPendingCommit!==null||r.timeoutHandle!==-1),(l&3)===0||Zl(r,l)||(n=!0,Of(r,l));r=r.next}while(n);cs=!1}}function D0(){bg()}function bg(){Ao=Zs=!1;var e=0;Tr!==0&&(U0()&&(e=Tr),Tr=0);for(var t=on(),n=null,r=Ro;r!==null;){var a=r.next,l=yg(r,t);l===0?(r.next=null,n===null?Ro=a:n.next=a,a===null&&(Fr=n)):(n=r,(e!==0||(l&3)!==0)&&(Ao=!0)),r=a}oi(e,!1)}function yg(e,t){for(var n=e.suspendedLanes,r=e.pingedLanes,a=e.expirationTimes,l=e.pendingLanes&-62914561;0<l;){var i=31-Nt(l),o=1<<i,c=a[i];c===-1?((o&n)===0||(o&r)!==0)&&(a[i]=iy(o,t)):c<=t&&(e.expiredLanes|=o),l&=~o}if(t=we,n=ne,n=Uo(e,e===t?n:0,e.cancelPendingCommit!==null||e.timeoutHandle!==-1),r=e.callbackNode,n===0||e===t&&(pe===2||pe===9)||e.cancelPendingCommit!==null)return r!==null&&r!==null&&Oc(r),e.callbackNode=null,e.callbackPriority=0;if((n&3)===0||Zl(e,n)){if(t=n&-n,t===e.callbackPriority)return t;switch(r!==null&&Oc(r),du(n)){case 2:case 8:n=sh;break;case 32:n=ho;break;case 268435456:n=uh;break;default:n=ho}return r=xg.bind(null,e),n=su(n,r),e.callbackPriority=t,e.callbackNode=n,t}return r!==null&&r!==null&&Oc(r),e.callbackPriority=2,e.callbackNode=null,2}function xg(e,t){if(et!==0&&et!==5)return e.callbackNode=null,e.callbackPriority=0,null;var n=e.callbackNode;if(Wo(!0)&&e.callbackNode!==n)return null;var r=ne;return r=Uo(e,e===we?r:0,e.cancelPendingCommit!==null||e.timeoutHandle!==-1),r===0?null:(ig(e,r,t),yg(e,on()),e.callbackNode!=null&&e.callbackNode===n?xg.bind(null,e):null)}function Of(e,t){if(Wo())return null;ig(e,t,!0)}function O0(){I0(function(){(fe&6)!==0?su(ch,D0):bg()})}function Qu(){return Tr===0&&(Tr=dh()),Tr}function Hf(e){return e==null||typeof e=="symbol"||typeof e=="boolean"?null:typeof e=="function"?e:Ji(""+e)}function Pf(e,t){var n=t.ownerDocument.createElement("input");return n.name=t.name,n.value=t.value,e.id&&n.setAttribute("form",e.id),t.parentNode.insertBefore(n,t),e=new FormData(e),n.parentNode.removeChild(n),e}function H0(e,t,n,r,a){if(t==="submit"&&n&&n.stateNode===a){var l=Hf((a[mt]||null).action),i=r.submitter;i&&(t=(t=i[mt]||null)?Hf(t.formAction):i.getAttribute("formAction"),t!==null&&(l=t,i=null));var o=new Go("action","action",null,r,a);e.push({event:o,listeners:[{instance:null,listener:function(){if(r.defaultPrevented){if(Tr!==0){var c=i?Pf(a,i):new FormData(a);Vs(n,{pending:!0,data:c,method:a.method,action:l},null,c)}}else typeof l=="function"&&(o.preventDefault(),c=i?Pf(a,i):new FormData(a),Vs(n,{pending:!0,data:c,method:a.method,action:l},l,c))},currentTarget:a}]})}}for(Ki=0;Ki<Ms.length;Ki++)Qi=Ms[Ki],Bf=Qi.toLowerCase(),Vf=Qi[0].toUpperCase()+Qi.slice(1),Xt(Bf,"on"+Vf);var Qi,Bf,Vf,Ki;Xt(Oh,"onAnimationEnd");Xt(Hh,"onAnimationIteration");Xt(Ph,"onAnimationStart");Xt("dblclick","onDoubleClick");Xt("focusin","onFocus");Xt("focusout","onBlur");Xt(t0,"onTransitionRun");Xt(n0,"onTransitionStart");Xt(r0,"onTransitionCancel");Xt(Bh,"onTransitionEnd");ya("onMouseEnter",["mouseout","mouseover"]);ya("onMouseLeave",["mouseout","mouseover"]);ya("onPointerEnter",["pointerout","pointerover"]);ya("onPointerLeave",["pointerout","pointerover"]);Er("onChange","change click focusin focusout input keydown keyup selectionchange".split(" "));Er("onSelect","focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" "));Er("onBeforeInput",["compositionend","keypress","textInput","paste"]);Er("onCompositionEnd","compositionend focusout keydown keypress keyup mousedown".split(" "));Er("onCompositionStart","compositionstart focusout keydown keypress keyup mousedown".split(" "));Er("onCompositionUpdate","compositionupdate focusout keydown keypress keyup mousedown".split(" "));var Ul="abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" "),P0=new Set("beforetoggle cancel close invalid load scroll scrollend toggle".split(" ").concat(Ul));function wg(e,t){t=(t&4)!==0;for(var n=0;n<e.length;n++){var r=e[n],a=r.event;r=r.listeners;e:{var l=void 0;if(t)for(var i=r.length-1;0<=i;i--){var o=r[i],c=o.instance,s=o.currentTarget;if(o=o.listener,c!==l&&a.isPropagationStopped())break e;l=o,a.currentTarget=s;try{l(a)}catch(f){No(f)}a.currentTarget=null,l=c}else for(i=0;i<r.length;i++){if(o=r[i],c=o.instance,s=o.currentTarget,o=o.listener,c!==l&&a.isPropagationStopped())break e;l=o,a.currentTarget=s;try{l(a)}catch(f){No(f)}a.currentTarget=null,l=c}}}}function Z(e,t){var n=t[xs];n===void 0&&(n=t[xs]=new Set);var r=e+"__bubble";n.has(r)||(kg(t,e,2,!1),n.add(r))}function ss(e,t,n){var r=0;t&&(r|=4),kg(n,e,r,t)}var $i="_reactListening"+Math.random().toString(36).slice(2);function $u(e){if(!e[$i]){e[$i]=!0,gh.forEach(function(n){n!=="selectionchange"&&(P0.has(n)||ss(n,!1,e),ss(n,!0,e))});var t=e.nodeType===9?e:e.ownerDocument;t===null||t[$i]||(t[$i]=!0,ss("selectionchange",!1,t))}}function kg(e,t,n,r){switch(Dg(t)){case 2:var a=ux;break;case 8:a=dx;break;default:a=Ju}n=a.bind(null,t,n,e),a=void 0,!Ss||t!=="touchstart"&&t!=="touchmove"&&t!=="wheel"||(a=!0),r?a!==void 0?e.addEventListener(t,n,{capture:!0,passive:a}):e.addEventListener(t,n,!0):a!==void 0?e.addEventListener(t,n,{passive:a}):e.addEventListener(t,n,!1)}function us(e,t,n,r,a){var l=r;if((t&1)===0&&(t&2)===0&&r!==null)e:for(;;){if(r===null)return;var i=r.tag;if(i===3||i===4){var o=r.stateNode.containerInfo;if(o===a)break;if(i===4)for(i=r.return;i!==null;){var c=i.tag;if((c===3||c===4)&&i.stateNode.containerInfo===a)return;i=i.return}for(;o!==null;){if(i=ea(o),i===null)return;if(c=i.tag,c===5||c===6||c===26||c===27){r=l=i;continue e}o=o.parentNode}}r=r.return}Sh(function(){var s=l,f=hu(n),h=[];e:{var u=Vh.get(e);if(u!==void 0){var p=Go,b=e;switch(e){case"keypress":if(eo(n)===0)break e;case"keydown":case"keyup":p=Ay;break;case"focusin":b="focus",p=Ic;break;case"focusout":b="blur",p=Ic;break;case"beforeblur":case"afterblur":p=Ic;break;case"click":if(n.button===2)break e;case"auxclick":case"dblclick":case"mousedown":case"mousemove":case"mouseup":case"mouseout":case"mouseover":case"contextmenu":p=jp;break;case"drag":case"dragend":case"dragenter":case"dragexit":case"dragleave":case"dragover":case"dragstart":case"drop":p=wy;break;case"touchcancel":case"touchend":case"touchmove":case"touchstart":p=Hy;break;case Oh:case Hh:case Ph:p=Sy;break;case Bh:p=By;break;case"scroll":case"scrollend":p=yy;break;case"wheel":p=qy;break;case"copy":case"cut":case"paste":p=Ny;break;case"gotpointercapture":case"lostpointercapture":case"pointercancel":case"pointerdown":case"pointermove":case"pointerout":case"pointerover":case"pointerup":p=Kp;break;case"toggle":case"beforetoggle":p=Gy}var y=(t&4)!==0,L=!y&&(e==="scroll"||e==="scrollend"),m=y?u!==null?u+"Capture":null:u;y=[];for(var d=s,g;d!==null;){var v=d;if(g=v.stateNode,v=v.tag,v!==5&&v!==26&&v!==27||g===null||m===null||(v=Ol(d,m),v!=null&&y.push(Gl(d,v,g))),L)break;d=d.return}0<y.length&&(u=new p(u,b,null,n,f),h.push({event:u,listeners:y}))}}if((t&7)===0){e:{if(u=e==="mouseover"||e==="pointerover",p=e==="mouseout"||e==="pointerout",u&&n!==_s&&(b=n.relatedTarget||n.fromElement)&&(ea(b)||b[za]))break e;if((p||u)&&(u=f.window===f?f:(u=f.ownerDocument)?u.defaultView||u.parentWindow:window,p?(b=n.relatedTarget||n.toElement,p=s,b=b?ea(b):null,b!==null&&(L=$l(b),y=b.tag,b!==L||y!==5&&y!==27&&y!==6)&&(b=null)):(p=null,b=s),p!==b)){if(y=jp,v="onMouseLeave",m="onMouseEnter",d="mouse",(e==="pointerout"||e==="pointerover")&&(y=Kp,v="onPointerLeave",m="onPointerEnter",d="pointer"),L=p==null?u:bl(p),g=b==null?u:bl(b),u=new y(v,d+"leave",p,n,f),u.target=L,u.relatedTarget=g,v=null,ea(f)===s&&(y=new y(m,d+"enter",b,n,f),y.target=g,y.relatedTarget=L,v=y),L=v,p&&b)t:{for(y=p,m=b,d=0,g=y;g;g=$r(g))d++;for(g=0,v=m;v;v=$r(v))g++;for(;0<d-g;)y=$r(y),d--;for(;0<g-d;)m=$r(m),g--;for(;d--;){if(y===m||m!==null&&y===m.alternate)break t;y=$r(y),m=$r(m)}y=null}else y=null;p!==null&&qf(h,u,p,y,!1),b!==null&&L!==null&&qf(h,L,b,y,!0)}}e:{if(u=s?bl(s):window,p=u.nodeName&&u.nodeName.toLowerCase(),p==="select"||p==="input"&&u.type==="file")var x=Zp;else if(Xp(u))if(Eh)x=Jy;else{x=Zy;var w=Xy}else p=u.nodeName,!p||p.toLowerCase()!=="input"||u.type!=="checkbox"&&u.type!=="radio"?s&&fu(s.elementType)&&(x=Zp):x=Fy;if(x&&(x=x(e,s))){zh(h,x,n,f);break e}w&&w(e,u,s),e==="focusout"&&s&&u.type==="number"&&s.memoizedProps.value!=null&&ks(u,"number",u.value)}switch(w=s?bl(s):window,e){case"focusin":(Xp(w)||w.contentEditable==="true")&&(ra=w,Ts=s,kl=null);break;case"focusout":kl=Ts=ra=null;break;case"mousedown":Ns=!0;break;case"contextmenu":case"mouseup":case"dragend":Ns=!1,ef(h,n,f);break;case"selectionchange":if(e0)break;case"keydown":case"keyup":ef(h,n,f)}var S;if(vu)e:{switch(e){case"compositionstart":var k="onCompositionStart";break e;case"compositionend":k="onCompositionEnd";break e;case"compositionupdate":k="onCompositionUpdate";break e}k=void 0}else na?Mh(e,n)&&(k="onCompositionEnd"):e==="keydown"&&n.keyCode===229&&(k="onCompositionStart");k&&(Nh&&n.locale!=="ko"&&(na||k!=="onCompositionStart"?k==="onCompositionEnd"&&na&&(S=Th()):($n=f,mu="value"in $n?$n.value:$n.textContent,na=!0)),w=Do(s,k),0<w.length&&(k=new Yp(k,e,null,n,f),h.push({event:k,listeners:w}),S?k.data=S:(S=Lh(n),S!==null&&(k.data=S)))),(S=jy?Yy(e,n):Ky(e,n))&&(k=Do(s,"onBeforeInput"),0<k.length&&(w=new Yp("onBeforeInput","beforeinput",null,n,f),h.push({event:w,listeners:k}),w.data=S)),H0(h,e,s,n,f)}wg(h,t)})}function Gl(e,t,n){return{instance:e,listener:t,currentTarget:n}}function Do(e,t){for(var n=t+"Capture",r=[];e!==null;){var a=e,l=a.stateNode;if(a=a.tag,a!==5&&a!==26&&a!==27||l===null||(a=Ol(e,n),a!=null&&r.unshift(Gl(e,a,l)),a=Ol(e,t),a!=null&&r.push(Gl(e,a,l))),e.tag===3)return r;e=e.return}return[]}function $r(e){if(e===null)return null;do e=e.return;while(e&&e.tag!==5&&e.tag!==27);return e||null}function qf(e,t,n,r,a){for(var l=t._reactName,i=[];n!==null&&n!==r;){var o=n,c=o.alternate,s=o.stateNode;if(o=o.tag,c!==null&&c===r)break;o!==5&&o!==26&&o!==27||s===null||(c=s,a?(s=Ol(n,l),s!=null&&i.unshift(Gl(n,s,c))):a||(s=Ol(n,l),s!=null&&i.push(Gl(n,s,c)))),n=n.return}i.length!==0&&e.push({event:t,listeners:i})}var B0=/\r\n?/g,V0=/\u0000|\uFFFD/g;function Uf(e){return(typeof e=="string"?e:""+e).replace(B0,`
`).replace(V0,"")}function _g(e,t){return t=Uf(t),Uf(e)===t}function ec(){}function he(e,t,n,r,a,l){switch(n){case"children":typeof r=="string"?t==="body"||t==="textarea"&&r===""||xa(e,r):(typeof r=="number"||typeof r=="bigint")&&t!=="body"&&xa(e,""+r);break;case"className":Pi(e,"class",r);break;case"tabIndex":Pi(e,"tabindex",r);break;case"dir":case"role":case"viewBox":case"width":case"height":Pi(e,n,r);break;case"style":_h(e,r,l);break;case"data":if(t!=="object"){Pi(e,"data",r);break}case"src":case"href":if(r===""&&(t!=="a"||n!=="href")){e.removeAttribute(n);break}if(r==null||typeof r=="function"||typeof r=="symbol"||typeof r=="boolean"){e.removeAttribute(n);break}r=Ji(""+r),e.setAttribute(n,r);break;case"action":case"formAction":if(typeof r=="function"){e.setAttribute(n,"javascript:throw new Error('A React form was unexpectedly submitted. If you called form.submit() manually, consider using form.requestSubmit() instead. If you\\'re trying to use event.stopPropagation() in a submit event handler, consider also calling event.preventDefault().')");break}else typeof l=="function"&&(n==="formAction"?(t!=="input"&&he(e,t,"name",a.name,a,null),he(e,t,"formEncType",a.formEncType,a,null),he(e,t,"formMethod",a.formMethod,a,null),he(e,t,"formTarget",a.formTarget,a,null)):(he(e,t,"encType",a.encType,a,null),he(e,t,"method",a.method,a,null),he(e,t,"target",a.target,a,null)));if(r==null||typeof r=="symbol"||typeof r=="boolean"){e.removeAttribute(n);break}r=Ji(""+r),e.setAttribute(n,r);break;case"onClick":r!=null&&(e.onclick=ec);break;case"onScroll":r!=null&&Z("scroll",e);break;case"onScrollEnd":r!=null&&Z("scrollend",e);break;case"dangerouslySetInnerHTML":if(r!=null){if(typeof r!="object"||!("__html"in r))throw Error(T(61));if(n=r.__html,n!=null){if(a.children!=null)throw Error(T(60));e.innerHTML=n}}break;case"multiple":e.multiple=r&&typeof r!="function"&&typeof r!="symbol";break;case"muted":e.muted=r&&typeof r!="function"&&typeof r!="symbol";break;case"suppressContentEditableWarning":case"suppressHydrationWarning":case"defaultValue":case"defaultChecked":case"innerHTML":case"ref":break;case"autoFocus":break;case"xlinkHref":if(r==null||typeof r=="function"||typeof r=="boolean"||typeof r=="symbol"){e.removeAttribute("xlink:href");break}n=Ji(""+r),e.setAttributeNS("http://www.w3.org/1999/xlink","xlink:href",n);break;case"contentEditable":case"spellCheck":case"draggable":case"value":case"autoReverse":case"externalResourcesRequired":case"focusable":case"preserveAlpha":r!=null&&typeof r!="function"&&typeof r!="symbol"?e.setAttribute(n,""+r):e.removeAttribute(n);break;case"inert":case"allowFullScreen":case"async":case"autoPlay":case"controls":case"default":case"defer":case"disabled":case"disablePictureInPicture":case"disableRemotePlayback":case"formNoValidate":case"hidden":case"loop":case"noModule":case"noValidate":case"open":case"playsInline":case"readOnly":case"required":case"reversed":case"scoped":case"seamless":case"itemScope":r&&typeof r!="function"&&typeof r!="symbol"?e.setAttribute(n,""):e.removeAttribute(n);break;case"capture":case"download":r===!0?e.setAttribute(n,""):r!==!1&&r!=null&&typeof r!="function"&&typeof r!="symbol"?e.setAttribute(n,r):e.removeAttribute(n);break;case"cols":case"rows":case"size":case"span":r!=null&&typeof r!="function"&&typeof r!="symbol"&&!isNaN(r)&&1<=r?e.setAttribute(n,r):e.removeAttribute(n);break;case"rowSpan":case"start":r==null||typeof r=="function"||typeof r=="symbol"||isNaN(r)?e.removeAttribute(n):e.setAttribute(n,r);break;case"popover":Z("beforetoggle",e),Z("toggle",e),Fi(e,"popover",r);break;case"xlinkActuate":bn(e,"http://www.w3.org/1999/xlink","xlink:actuate",r);break;case"xlinkArcrole":bn(e,"http://www.w3.org/1999/xlink","xlink:arcrole",r);break;case"xlinkRole":bn(e,"http://www.w3.org/1999/xlink","xlink:role",r);break;case"xlinkShow":bn(e,"http://www.w3.org/1999/xlink","xlink:show",r);break;case"xlinkTitle":bn(e,"http://www.w3.org/1999/xlink","xlink:title",r);break;case"xlinkType":bn(e,"http://www.w3.org/1999/xlink","xlink:type",r);break;case"xmlBase":bn(e,"http://www.w3.org/XML/1998/namespace","xml:base",r);break;case"xmlLang":bn(e,"http://www.w3.org/XML/1998/namespace","xml:lang",r);break;case"xmlSpace":bn(e,"http://www.w3.org/XML/1998/namespace","xml:space",r);break;case"is":Fi(e,"is",r);break;case"innerText":case"textContent":break;default:(!(2<n.length)||n[0]!=="o"&&n[0]!=="O"||n[1]!=="n"&&n[1]!=="N")&&(n=vy.get(n)||n,Fi(e,n,r))}}function Fs(e,t,n,r,a,l){switch(n){case"style":_h(e,r,l);break;case"dangerouslySetInnerHTML":if(r!=null){if(typeof r!="object"||!("__html"in r))throw Error(T(61));if(n=r.__html,n!=null){if(a.children!=null)throw Error(T(60));e.innerHTML=n}}break;case"children":typeof r=="string"?xa(e,r):(typeof r=="number"||typeof r=="bigint")&&xa(e,""+r);break;case"onScroll":r!=null&&Z("scroll",e);break;case"onScrollEnd":r!=null&&Z("scrollend",e);break;case"onClick":r!=null&&(e.onclick=ec);break;case"suppressContentEditableWarning":case"suppressHydrationWarning":case"innerHTML":case"ref":break;case"innerText":case"textContent":break;default:if(!vh.hasOwnProperty(n))e:{if(n[0]==="o"&&n[1]==="n"&&(a=n.endsWith("Capture"),t=n.slice(2,a?n.length-7:void 0),l=e[mt]||null,l=l!=null?l[n]:null,typeof l=="function"&&e.removeEventListener(t,l,a),typeof r=="function")){typeof l!="function"&&l!==null&&(n in e?e[n]=null:e.hasAttribute(n)&&e.removeAttribute(n)),e.addEventListener(t,r,a);break e}n in e?e[n]=r:r===!0?e.setAttribute(n,""):Fi(e,n,r)}}}function tt(e,t,n){switch(t){case"div":case"span":case"svg":case"path":case"a":case"g":case"p":case"li":break;case"img":Z("error",e),Z("load",e);var r=!1,a=!1,l;for(l in n)if(n.hasOwnProperty(l)){var i=n[l];if(i!=null)switch(l){case"src":r=!0;break;case"srcSet":a=!0;break;case"children":case"dangerouslySetInnerHTML":throw Error(T(137,t));default:he(e,t,l,i,n,null)}}a&&he(e,t,"srcSet",n.srcSet,n,null),r&&he(e,t,"src",n.src,n,null);return;case"input":Z("invalid",e);var o=l=i=a=null,c=null,s=null;for(r in n)if(n.hasOwnProperty(r)){var f=n[r];if(f!=null)switch(r){case"name":a=f;break;case"type":i=f;break;case"checked":c=f;break;case"defaultChecked":s=f;break;case"value":l=f;break;case"defaultValue":o=f;break;case"children":case"dangerouslySetInnerHTML":if(f!=null)throw Error(T(137,t));break;default:he(e,t,r,f,n,null)}}xh(e,l,o,c,s,i,a,!1),mo(e);return;case"select":Z("invalid",e),r=i=l=null;for(a in n)if(n.hasOwnProperty(a)&&(o=n[a],o!=null))switch(a){case"value":l=o;break;case"defaultValue":i=o;break;case"multiple":r=o;default:he(e,t,a,o,n,null)}t=l,n=i,e.multiple=!!r,t!=null?da(e,!!r,t,!1):n!=null&&da(e,!!r,n,!0);return;case"textarea":Z("invalid",e),l=a=r=null;for(i in n)if(n.hasOwnProperty(i)&&(o=n[i],o!=null))switch(i){case"value":r=o;break;case"defaultValue":a=o;break;case"children":l=o;break;case"dangerouslySetInnerHTML":if(o!=null)throw Error(T(91));break;default:he(e,t,i,o,n,null)}kh(e,r,a,l),mo(e);return;case"option":for(c in n)n.hasOwnProperty(c)&&(r=n[c],r!=null)&&(c==="selected"?e.selected=r&&typeof r!="function"&&typeof r!="symbol":he(e,t,c,r,n,null));return;case"dialog":Z("beforetoggle",e),Z("toggle",e),Z("cancel",e),Z("close",e);break;case"iframe":case"object":Z("load",e);break;case"video":case"audio":for(r=0;r<Ul.length;r++)Z(Ul[r],e);break;case"image":Z("error",e),Z("load",e);break;case"details":Z("toggle",e);break;case"embed":case"source":case"link":Z("error",e),Z("load",e);case"area":case"base":case"br":case"col":case"hr":case"keygen":case"meta":case"param":case"track":case"wbr":case"menuitem":for(s in n)if(n.hasOwnProperty(s)&&(r=n[s],r!=null))switch(s){case"children":case"dangerouslySetInnerHTML":throw Error(T(137,t));default:he(e,t,s,r,n,null)}return;default:if(fu(t)){for(f in n)n.hasOwnProperty(f)&&(r=n[f],r!==void 0&&Fs(e,t,f,r,n,void 0));return}}for(o in n)n.hasOwnProperty(o)&&(r=n[o],r!=null&&he(e,t,o,r,n,null))}function q0(e,t,n,r){switch(t){case"div":case"span":case"svg":case"path":case"a":case"g":case"p":case"li":break;case"input":var a=null,l=null,i=null,o=null,c=null,s=null,f=null;for(p in n){var h=n[p];if(n.hasOwnProperty(p)&&h!=null)switch(p){case"checked":break;case"value":break;case"defaultValue":c=h;default:r.hasOwnProperty(p)||he(e,t,p,null,r,h)}}for(var u in r){var p=r[u];if(h=n[u],r.hasOwnProperty(u)&&(p!=null||h!=null))switch(u){case"type":l=p;break;case"name":a=p;break;case"checked":s=p;break;case"defaultChecked":f=p;break;case"value":i=p;break;case"defaultValue":o=p;break;case"children":case"dangerouslySetInnerHTML":if(p!=null)throw Error(T(137,t));break;default:p!==h&&he(e,t,u,p,r,h)}}ws(e,i,o,c,s,f,l,a);return;case"select":p=i=o=u=null;for(l in n)if(c=n[l],n.hasOwnProperty(l)&&c!=null)switch(l){case"value":break;case"multiple":p=c;default:r.hasOwnProperty(l)||he(e,t,l,null,r,c)}for(a in r)if(l=r[a],c=n[a],r.hasOwnProperty(a)&&(l!=null||c!=null))switch(a){case"value":u=l;break;case"defaultValue":o=l;break;case"multiple":i=l;default:l!==c&&he(e,t,a,l,r,c)}t=o,n=i,r=p,u!=null?da(e,!!n,u,!1):!!r!=!!n&&(t!=null?da(e,!!n,t,!0):da(e,!!n,n?[]:"",!1));return;case"textarea":p=u=null;for(o in n)if(a=n[o],n.hasOwnProperty(o)&&a!=null&&!r.hasOwnProperty(o))switch(o){case"value":break;case"children":break;default:he(e,t,o,null,r,a)}for(i in r)if(a=r[i],l=n[i],r.hasOwnProperty(i)&&(a!=null||l!=null))switch(i){case"value":u=a;break;case"defaultValue":p=a;break;case"children":break;case"dangerouslySetInnerHTML":if(a!=null)throw Error(T(91));break;default:a!==l&&he(e,t,i,a,r,l)}wh(e,u,p);return;case"option":for(var b in n)u=n[b],n.hasOwnProperty(b)&&u!=null&&!r.hasOwnProperty(b)&&(b==="selected"?e.selected=!1:he(e,t,b,null,r,u));for(c in r)u=r[c],p=n[c],r.hasOwnProperty(c)&&u!==p&&(u!=null||p!=null)&&(c==="selected"?e.selected=u&&typeof u!="function"&&typeof u!="symbol":he(e,t,c,u,r,p));return;case"img":case"link":case"area":case"base":case"br":case"col":case"embed":case"hr":case"keygen":case"meta":case"param":case"source":case"track":case"wbr":case"menuitem":for(var y in n)u=n[y],n.hasOwnProperty(y)&&u!=null&&!r.hasOwnProperty(y)&&he(e,t,y,null,r,u);for(s in r)if(u=r[s],p=n[s],r.hasOwnProperty(s)&&u!==p&&(u!=null||p!=null))switch(s){case"children":case"dangerouslySetInnerHTML":if(u!=null)throw Error(T(137,t));break;default:he(e,t,s,u,r,p)}return;default:if(fu(t)){for(var L in n)u=n[L],n.hasOwnProperty(L)&&u!==void 0&&!r.hasOwnProperty(L)&&Fs(e,t,L,void 0,r,u);for(f in r)u=r[f],p=n[f],!r.hasOwnProperty(f)||u===p||u===void 0&&p===void 0||Fs(e,t,f,u,r,p);return}}for(var m in n)u=n[m],n.hasOwnProperty(m)&&u!=null&&!r.hasOwnProperty(m)&&he(e,t,m,null,r,u);for(h in r)u=r[h],p=n[h],!r.hasOwnProperty(h)||u===p||u==null&&p==null||he(e,t,h,u,r,p)}var Js=null,Ws=null;function Oo(e){return e.nodeType===9?e:e.ownerDocument}function Gf(e){switch(e){case"http://www.w3.org/2000/svg":return 1;case"http://www.w3.org/1998/Math/MathML":return 2;default:return 0}}function Sg(e,t){if(e===0)switch(t){case"svg":return 1;case"math":return 2;default:return 0}return e===1&&t==="foreignObject"?0:e}function eu(e,t){return e==="textarea"||e==="noscript"||typeof t.children=="string"||typeof t.children=="number"||typeof t.children=="bigint"||typeof t.dangerouslySetInnerHTML=="object"&&t.dangerouslySetInnerHTML!==null&&t.dangerouslySetInnerHTML.__html!=null}var ds=null;function U0(){var e=window.event;return e&&e.type==="popstate"?e===ds?!1:(ds=e,!0):(ds=null,!1)}var Tg=typeof setTimeout=="function"?setTimeout:void 0,G0=typeof clearTimeout=="function"?clearTimeout:void 0,If=typeof Promise=="function"?Promise:void 0,I0=typeof queueMicrotask=="function"?queueMicrotask:typeof If<"u"?function(e){return If.resolve(null).then(e).catch(j0)}:Tg;function j0(e){setTimeout(function(){throw e})}function sr(e){return e==="head"}function jf(e,t){var n=t,r=0,a=0;do{var l=n.nextSibling;if(e.removeChild(n),l&&l.nodeType===8)if(n=l.data,n==="/$"){if(0<r&&8>r){n=r;var i=e.ownerDocument;if(n&1&&Al(i.documentElement),n&2&&Al(i.body),n&4)for(n=i.head,Al(n),i=n.firstChild;i;){var o=i.nextSibling,c=i.nodeName;i[Jl]||c==="SCRIPT"||c==="STYLE"||c==="LINK"&&i.rel.toLowerCase()==="stylesheet"||n.removeChild(i),i=o}}if(a===0){e.removeChild(l),Ql(t);return}a--}else n==="$"||n==="$?"||n==="$!"?a++:r=n.charCodeAt(0)-48;else r=0;n=l}while(n);Ql(t)}function tu(e){var t=e.firstChild;for(t&&t.nodeType===10&&(t=t.nextSibling);t;){var n=t;switch(t=t.nextSibling,n.nodeName){case"HTML":case"HEAD":case"BODY":tu(n),pu(n);continue;case"SCRIPT":case"STYLE":continue;case"LINK":if(n.rel.toLowerCase()==="stylesheet")continue}e.removeChild(n)}}function Y0(e,t,n,r){for(;e.nodeType===1;){var a=n;if(e.nodeName.toLowerCase()!==t.toLowerCase()){if(!r&&(e.nodeName!=="INPUT"||e.type!=="hidden"))break}else if(r){if(!e[Jl])switch(t){case"meta":if(!e.hasAttribute("itemprop"))break;return e;case"link":if(l=e.getAttribute("rel"),l==="stylesheet"&&e.hasAttribute("data-precedence"))break;if(l!==a.rel||e.getAttribute("href")!==(a.href==null||a.href===""?null:a.href)||e.getAttribute("crossorigin")!==(a.crossOrigin==null?null:a.crossOrigin)||e.getAttribute("title")!==(a.title==null?null:a.title))break;return e;case"style":if(e.hasAttribute("data-precedence"))break;return e;case"script":if(l=e.getAttribute("src"),(l!==(a.src==null?null:a.src)||e.getAttribute("type")!==(a.type==null?null:a.type)||e.getAttribute("crossorigin")!==(a.crossOrigin==null?null:a.crossOrigin))&&l&&e.hasAttribute("async")&&!e.hasAttribute("itemprop"))break;return e;default:return e}}else if(t==="input"&&e.type==="hidden"){var l=a.name==null?null:""+a.name;if(a.type==="hidden"&&e.getAttribute("name")===l)return e}else return e;if(e=$t(e.nextSibling),e===null)break}return null}function K0(e,t,n){if(t==="")return null;for(;e.nodeType!==3;)if((e.nodeType!==1||e.nodeName!=="INPUT"||e.type!=="hidden")&&!n||(e=$t(e.nextSibling),e===null))return null;return e}function nu(e){return e.data==="$!"||e.data==="$?"&&e.ownerDocument.readyState==="complete"}function Q0(e,t){var n=e.ownerDocument;if(e.data!=="$?"||n.readyState==="complete")t();else{var r=function(){t(),n.removeEventListener("DOMContentLoaded",r)};n.addEventListener("DOMContentLoaded",r),e._reactRetry=r}}function $t(e){for(;e!=null;e=e.nextSibling){var t=e.nodeType;if(t===1||t===3)break;if(t===8){if(t=e.data,t==="$"||t==="$!"||t==="$?"||t==="F!"||t==="F")break;if(t==="/$")return null}}return e}var ru=null;function Yf(e){e=e.previousSibling;for(var t=0;e;){if(e.nodeType===8){var n=e.data;if(n==="$"||n==="$!"||n==="$?"){if(t===0)return e;t--}else n==="/$"&&t++}e=e.previousSibling}return null}function Ng(e,t,n){switch(t=Oo(n),e){case"html":if(e=t.documentElement,!e)throw Error(T(452));return e;case"head":if(e=t.head,!e)throw Error(T(453));return e;case"body":if(e=t.body,!e)throw Error(T(454));return e;default:throw Error(T(451))}}function Al(e){for(var t=e.attributes;t.length;)e.removeAttributeNode(t[0]);pu(e)}var Gt=new Map,Kf=new Set;function Ho(e){return typeof e.getRootNode=="function"?e.getRootNode():e.nodeType===9?e:e.ownerDocument}var An=se.d;se.d={f:$0,r:X0,D:Z0,C:F0,L:J0,m:W0,X:tx,S:ex,M:nx};function $0(){var e=An.f(),t=Fo();return e||t}function X0(e){var t=Ea(e);t!==null&&t.tag===5&&t.type==="form"?ym(t):An.r(e)}var Aa=typeof document>"u"?null:document;function Mg(e,t,n){var r=Aa;if(r&&typeof t=="string"&&t){var a=Bt(t);a='link[rel="'+e+'"][href="'+a+'"]',typeof n=="string"&&(a+='[crossorigin="'+n+'"]'),Kf.has(a)||(Kf.add(a),e={rel:e,crossOrigin:n,href:t},r.querySelector(a)===null&&(t=r.createElement("link"),tt(t,"link",e),Ze(t),r.head.appendChild(t)))}}function Z0(e){An.D(e),Mg("dns-prefetch",e,null)}function F0(e,t){An.C(e,t),Mg("preconnect",e,t)}function J0(e,t,n){An.L(e,t,n);var r=Aa;if(r&&e&&t){var a='link[rel="preload"][as="'+Bt(t)+'"]';t==="image"&&n&&n.imageSrcSet?(a+='[imagesrcset="'+Bt(n.imageSrcSet)+'"]',typeof n.imageSizes=="string"&&(a+='[imagesizes="'+Bt(n.imageSizes)+'"]')):a+='[href="'+Bt(e)+'"]';var l=a;switch(t){case"style":l=La(e);break;case"script":l=Da(e)}Gt.has(l)||(e=_e({rel:"preload",href:t==="image"&&n&&n.imageSrcSet?void 0:e,as:t},n),Gt.set(l,e),r.querySelector(a)!==null||t==="style"&&r.querySelector(ci(l))||t==="script"&&r.querySelector(si(l))||(t=r.createElement("link"),tt(t,"link",e),Ze(t),r.head.appendChild(t)))}}function W0(e,t){An.m(e,t);var n=Aa;if(n&&e){var r=t&&typeof t.as=="string"?t.as:"script",a='link[rel="modulepreload"][as="'+Bt(r)+'"][href="'+Bt(e)+'"]',l=a;switch(r){case"audioworklet":case"paintworklet":case"serviceworker":case"sharedworker":case"worker":case"script":l=Da(e)}if(!Gt.has(l)&&(e=_e({rel:"modulepreload",href:e},t),Gt.set(l,e),n.querySelector(a)===null)){switch(r){case"audioworklet":case"paintworklet":case"serviceworker":case"sharedworker":case"worker":case"script":if(n.querySelector(si(l)))return}r=n.createElement("link"),tt(r,"link",e),Ze(r),n.head.appendChild(r)}}}function ex(e,t,n){An.S(e,t,n);var r=Aa;if(r&&e){var a=ua(r).hoistableStyles,l=La(e);t=t||"default";var i=a.get(l);if(!i){var o={loading:0,preload:null};if(i=r.querySelector(ci(l)))o.loading=5;else{e=_e({rel:"stylesheet",href:e,"data-precedence":t},n),(n=Gt.get(l))&&Xu(e,n);var c=i=r.createElement("link");Ze(c),tt(c,"link",e),c._p=new Promise(function(s,f){c.onload=s,c.onerror=f}),c.addEventListener("load",function(){o.loading|=1}),c.addEventListener("error",function(){o.loading|=2}),o.loading|=4,oo(i,t,r)}i={type:"stylesheet",instance:i,count:1,state:o},a.set(l,i)}}}function tx(e,t){An.X(e,t);var n=Aa;if(n&&e){var r=ua(n).hoistableScripts,a=Da(e),l=r.get(a);l||(l=n.querySelector(si(a)),l||(e=_e({src:e,async:!0},t),(t=Gt.get(a))&&Zu(e,t),l=n.createElement("script"),Ze(l),tt(l,"link",e),n.head.appendChild(l)),l={type:"script",instance:l,count:1,state:null},r.set(a,l))}}function nx(e,t){An.M(e,t);var n=Aa;if(n&&e){var r=ua(n).hoistableScripts,a=Da(e),l=r.get(a);l||(l=n.querySelector(si(a)),l||(e=_e({src:e,async:!0,type:"module"},t),(t=Gt.get(a))&&Zu(e,t),l=n.createElement("script"),Ze(l),tt(l,"link",e),n.head.appendChild(l)),l={type:"script",instance:l,count:1,state:null},r.set(a,l))}}function Qf(e,t,n,r){var a=(a=Fn.current)?Ho(a):null;if(!a)throw Error(T(446));switch(e){case"meta":case"title":return null;case"style":return typeof n.precedence=="string"&&typeof n.href=="string"?(t=La(n.href),n=ua(a).hoistableStyles,r=n.get(t),r||(r={type:"style",instance:null,count:0,state:null},n.set(t,r)),r):{type:"void",instance:null,count:0,state:null};case"link":if(n.rel==="stylesheet"&&typeof n.href=="string"&&typeof n.precedence=="string"){e=La(n.href);var l=ua(a).hoistableStyles,i=l.get(e);if(i||(a=a.ownerDocument||a,i={type:"stylesheet",instance:null,count:0,state:{loading:0,preload:null}},l.set(e,i),(l=a.querySelector(ci(e)))&&!l._p&&(i.instance=l,i.state.loading=5),Gt.has(e)||(n={rel:"preload",as:"style",href:n.href,crossOrigin:n.crossOrigin,integrity:n.integrity,media:n.media,hrefLang:n.hrefLang,referrerPolicy:n.referrerPolicy},Gt.set(e,n),l||rx(a,e,n,i.state))),t&&r===null)throw Error(T(528,""));return i}if(t&&r!==null)throw Error(T(529,""));return null;case"script":return t=n.async,n=n.src,typeof n=="string"&&t&&typeof t!="function"&&typeof t!="symbol"?(t=Da(n),n=ua(a).hoistableScripts,r=n.get(t),r||(r={type:"script",instance:null,count:0,state:null},n.set(t,r)),r):{type:"void",instance:null,count:0,state:null};default:throw Error(T(444,e))}}function La(e){return'href="'+Bt(e)+'"'}function ci(e){return'link[rel="stylesheet"]['+e+"]"}function Lg(e){return _e({},e,{"data-precedence":e.precedence,precedence:null})}function rx(e,t,n,r){e.querySelector('link[rel="preload"][as="style"]['+t+"]")?r.loading=1:(t=e.createElement("link"),r.preload=t,t.addEventListener("load",function(){return r.loading|=1}),t.addEventListener("error",function(){return r.loading|=2}),tt(t,"link",n),Ze(t),e.head.appendChild(t))}function Da(e){return'[src="'+Bt(e)+'"]'}function si(e){return"script[async]"+e}function $f(e,t,n){if(t.count++,t.instance===null)switch(t.type){case"style":var r=e.querySelector('style[data-href~="'+Bt(n.href)+'"]');if(r)return t.instance=r,Ze(r),r;var a=_e({},n,{"data-href":n.href,"data-precedence":n.precedence,href:null,precedence:null});return r=(e.ownerDocument||e).createElement("style"),Ze(r),tt(r,"style",a),oo(r,n.precedence,e),t.instance=r;case"stylesheet":a=La(n.href);var l=e.querySelector(ci(a));if(l)return t.state.loading|=4,t.instance=l,Ze(l),l;r=Lg(n),(a=Gt.get(a))&&Xu(r,a),l=(e.ownerDocument||e).createElement("link"),Ze(l);var i=l;return i._p=new Promise(function(o,c){i.onload=o,i.onerror=c}),tt(l,"link",r),t.state.loading|=4,oo(l,n.precedence,e),t.instance=l;case"script":return l=Da(n.src),(a=e.querySelector(si(l)))?(t.instance=a,Ze(a),a):(r=n,(a=Gt.get(l))&&(r=_e({},n),Zu(r,a)),e=e.ownerDocument||e,a=e.createElement("script"),Ze(a),tt(a,"link",r),e.head.appendChild(a),t.instance=a);case"void":return null;default:throw Error(T(443,t.type))}else t.type==="stylesheet"&&(t.state.loading&4)===0&&(r=t.instance,t.state.loading|=4,oo(r,n.precedence,e));return t.instance}function oo(e,t,n){for(var r=n.querySelectorAll('link[rel="stylesheet"][data-precedence],style[data-precedence]'),a=r.length?r[r.length-1]:null,l=a,i=0;i<r.length;i++){var o=r[i];if(o.dataset.precedence===t)l=o;else if(l!==a)break}l?l.parentNode.insertBefore(e,l.nextSibling):(t=n.nodeType===9?n.head:n,t.insertBefore(e,t.firstChild))}function Xu(e,t){e.crossOrigin==null&&(e.crossOrigin=t.crossOrigin),e.referrerPolicy==null&&(e.referrerPolicy=t.referrerPolicy),e.title==null&&(e.title=t.title)}function Zu(e,t){e.crossOrigin==null&&(e.crossOrigin=t.crossOrigin),e.referrerPolicy==null&&(e.referrerPolicy=t.referrerPolicy),e.integrity==null&&(e.integrity=t.integrity)}var co=null;function Xf(e,t,n){if(co===null){var r=new Map,a=co=new Map;a.set(n,r)}else a=co,r=a.get(n),r||(r=new Map,a.set(n,r));if(r.has(e))return r;for(r.set(e,null),n=n.getElementsByTagName(e),a=0;a<n.length;a++){var l=n[a];if(!(l[Jl]||l[rt]||e==="link"&&l.getAttribute("rel")==="stylesheet")&&l.namespaceURI!=="http://www.w3.org/2000/svg"){var i=l.getAttribute(t)||"";i=e+i;var o=r.get(i);o?o.push(l):r.set(i,[l])}}return r}function Zf(e,t,n){e=e.ownerDocument||e,e.head.insertBefore(n,t==="title"?e.querySelector("head > title"):null)}function ax(e,t,n){if(n===1||t.itemProp!=null)return!1;switch(e){case"meta":case"title":return!0;case"style":if(typeof t.precedence!="string"||typeof t.href!="string"||t.href==="")break;return!0;case"link":if(typeof t.rel!="string"||typeof t.href!="string"||t.href===""||t.onLoad||t.onError)break;return t.rel==="stylesheet"?(e=t.disabled,typeof t.precedence=="string"&&e==null):!0;case"script":if(t.async&&typeof t.async!="function"&&typeof t.async!="symbol"&&!t.onLoad&&!t.onError&&t.src&&typeof t.src=="string")return!0}return!1}function zg(e){return!(e.type==="stylesheet"&&(e.state.loading&3)===0)}var Il=null;function lx(){}function ix(e,t,n){if(Il===null)throw Error(T(475));var r=Il;if(t.type==="stylesheet"&&(typeof n.media!="string"||matchMedia(n.media).matches!==!1)&&(t.state.loading&4)===0){if(t.instance===null){var a=La(n.href),l=e.querySelector(ci(a));if(l){e=l._p,e!==null&&typeof e=="object"&&typeof e.then=="function"&&(r.count++,r=Po.bind(r),e.then(r,r)),t.state.loading|=4,t.instance=l,Ze(l);return}l=e.ownerDocument||e,n=Lg(n),(a=Gt.get(a))&&Xu(n,a),l=l.createElement("link"),Ze(l);var i=l;i._p=new Promise(function(o,c){i.onload=o,i.onerror=c}),tt(l,"link",n),t.instance=l}r.stylesheets===null&&(r.stylesheets=new Map),r.stylesheets.set(t,e),(e=t.state.preload)&&(t.state.loading&3)===0&&(r.count++,t=Po.bind(r),e.addEventListener("load",t),e.addEventListener("error",t))}}function ox(){if(Il===null)throw Error(T(475));var e=Il;return e.stylesheets&&e.count===0&&au(e,e.stylesheets),0<e.count?function(t){var n=setTimeout(function(){if(e.stylesheets&&au(e,e.stylesheets),e.unsuspend){var r=e.unsuspend;e.unsuspend=null,r()}},6e4);return e.unsuspend=t,function(){e.unsuspend=null,clearTimeout(n)}}:null}function Po(){if(this.count--,this.count===0){if(this.stylesheets)au(this,this.stylesheets);else if(this.unsuspend){var e=this.unsuspend;this.unsuspend=null,e()}}}var Bo=null;function au(e,t){e.stylesheets=null,e.unsuspend!==null&&(e.count++,Bo=new Map,t.forEach(cx,e),Bo=null,Po.call(e))}function cx(e,t){if(!(t.state.loading&4)){var n=Bo.get(e);if(n)var r=n.get(null);else{n=new Map,Bo.set(e,n);for(var a=e.querySelectorAll("link[data-precedence],style[data-precedence]"),l=0;l<a.length;l++){var i=a[l];(i.nodeName==="LINK"||i.getAttribute("media")!=="not all")&&(n.set(i.dataset.precedence,i),r=i)}r&&n.set(null,r)}a=t.instance,i=a.getAttribute("data-precedence"),l=n.get(i)||r,l===r&&n.set(null,a),n.set(i,a),this.count++,r=Po.bind(this),a.addEventListener("load",r),a.addEventListener("error",r),l?l.parentNode.insertBefore(a,l.nextSibling):(e=e.nodeType===9?e.head:e,e.insertBefore(a,e.firstChild)),t.state.loading|=4}}var jl={$$typeof:kn,Provider:null,Consumer:null,_currentValue:yr,_currentValue2:yr,_threadCount:0};function sx(e,t,n,r,a,l,i,o){this.tag=1,this.containerInfo=e,this.pingCache=this.current=this.pendingChildren=null,this.timeoutHandle=-1,this.callbackNode=this.next=this.pendingContext=this.context=this.cancelPendingCommit=null,this.callbackPriority=0,this.expirationTimes=Hc(-1),this.entangledLanes=this.shellSuspendCounter=this.errorRecoveryDisabledLanes=this.expiredLanes=this.warmLanes=this.pingedLanes=this.suspendedLanes=this.pendingLanes=0,this.entanglements=Hc(0),this.hiddenUpdates=Hc(null),this.identifierPrefix=r,this.onUncaughtError=a,this.onCaughtError=l,this.onRecoverableError=i,this.pooledCache=null,this.pooledCacheLanes=0,this.formState=o,this.incompleteTransitions=new Map}function Eg(e,t,n,r,a,l,i,o,c,s,f,h){return e=new sx(e,t,n,i,o,c,s,h),t=1,l===!0&&(t|=24),l=St(3,null,null,t),e.current=l,l.stateNode=e,t=Su(),t.refCount++,e.pooledCache=t,t.refCount++,l.memoizedState={element:r,isDehydrated:n,cache:t},Nu(l),e}function Cg(e){return e?(e=ia,e):ia}function Rg(e,t,n,r,a,l){a=Cg(a),r.context===null?r.context=a:r.pendingContext=a,r=Jn(t),r.payload={element:n},l=l===void 0?null:l,l!==null&&(r.callback=l),n=Wn(e,r,t),n!==null&&(Lt(n,e,t),Tl(n,e,t))}function Ff(e,t){if(e=e.memoizedState,e!==null&&e.dehydrated!==null){var n=e.retryLane;e.retryLane=n!==0&&n<t?n:t}}function Fu(e,t){Ff(e,t),(e=e.alternate)&&Ff(e,t)}function Ag(e){if(e.tag===13){var t=Ca(e,67108864);t!==null&&Lt(t,e,67108864),Fu(e,67108864)}}var Vo=!0;function ux(e,t,n,r){var a=G.T;G.T=null;var l=se.p;try{se.p=2,Ju(e,t,n,r)}finally{se.p=l,G.T=a}}function dx(e,t,n,r){var a=G.T;G.T=null;var l=se.p;try{se.p=8,Ju(e,t,n,r)}finally{se.p=l,G.T=a}}function Ju(e,t,n,r){if(Vo){var a=lu(r);if(a===null)us(e,t,r,qo,n),Jf(e,r);else if(fx(a,e,t,n,r))r.stopPropagation();else if(Jf(e,r),t&4&&-1<px.indexOf(e)){for(;a!==null;){var l=Ea(a);if(l!==null)switch(l.tag){case 3:if(l=l.stateNode,l.current.memoizedState.isDehydrated){var i=gr(l.pendingLanes);if(i!==0){var o=l;for(o.pendingLanes|=2,o.entangledLanes|=2;i;){var c=1<<31-Nt(i);o.entanglements[1]|=c,i&=~c}un(l),(fe&6)===0&&(Eo=on()+500,oi(0,!1))}}break;case 13:o=Ca(l,2),o!==null&&Lt(o,l,2),Fo(),Fu(l,2)}if(l=lu(r),l===null&&us(e,t,r,qo,n),l===a)break;a=l}a!==null&&r.stopPropagation()}else us(e,t,r,null,n)}}function lu(e){return e=hu(e),Wu(e)}var qo=null;function Wu(e){if(qo=null,e=ea(e),e!==null){var t=$l(e);if(t===null)e=null;else{var n=t.tag;if(n===13){if(e=ah(t),e!==null)return e;e=null}else if(n===3){if(t.stateNode.current.memoizedState.isDehydrated)return t.tag===3?t.stateNode.containerInfo:null;e=null}else t!==e&&(e=null)}}return qo=e,null}function Dg(e){switch(e){case"beforetoggle":case"cancel":case"click":case"close":case"contextmenu":case"copy":case"cut":case"auxclick":case"dblclick":case"dragend":case"dragstart":case"drop":case"focusin":case"focusout":case"input":case"invalid":case"keydown":case"keypress":case"keyup":case"mousedown":case"mouseup":case"paste":case"pause":case"play":case"pointercancel":case"pointerdown":case"pointerup":case"ratechange":case"reset":case"resize":case"seeked":case"submit":case"toggle":case"touchcancel":case"touchend":case"touchstart":case"volumechange":case"change":case"selectionchange":case"textInput":case"compositionstart":case"compositionend":case"compositionupdate":case"beforeblur":case"afterblur":case"beforeinput":case"blur":case"fullscreenchange":case"focus":case"hashchange":case"popstate":case"select":case"selectstart":return 2;case"drag":case"dragenter":case"dragexit":case"dragleave":case"dragover":case"mousemove":case"mouseout":case"mouseover":case"pointermove":case"pointerout":case"pointerover":case"scroll":case"touchmove":case"wheel":case"mouseenter":case"mouseleave":case"pointerenter":case"pointerleave":return 8;case"message":switch(Wb()){case ch:return 2;case sh:return 8;case ho:case ey:return 32;case uh:return 268435456;default:return 32}default:return 32}}var iu=!1,nr=null,rr=null,ar=null,Yl=new Map,Kl=new Map,Kn=[],px="mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset".split(" ");function Jf(e,t){switch(e){case"focusin":case"focusout":nr=null;break;case"dragenter":case"dragleave":rr=null;break;case"mouseover":case"mouseout":ar=null;break;case"pointerover":case"pointerout":Yl.delete(t.pointerId);break;case"gotpointercapture":case"lostpointercapture":Kl.delete(t.pointerId)}}function hl(e,t,n,r,a,l){return e===null||e.nativeEvent!==l?(e={blockedOn:t,domEventName:n,eventSystemFlags:r,nativeEvent:l,targetContainers:[a]},t!==null&&(t=Ea(t),t!==null&&Ag(t)),e):(e.eventSystemFlags|=r,t=e.targetContainers,a!==null&&t.indexOf(a)===-1&&t.push(a),e)}function fx(e,t,n,r,a){switch(t){case"focusin":return nr=hl(nr,e,t,n,r,a),!0;case"dragenter":return rr=hl(rr,e,t,n,r,a),!0;case"mouseover":return ar=hl(ar,e,t,n,r,a),!0;case"pointerover":var l=a.pointerId;return Yl.set(l,hl(Yl.get(l)||null,e,t,n,r,a)),!0;case"gotpointercapture":return l=a.pointerId,Kl.set(l,hl(Kl.get(l)||null,e,t,n,r,a)),!0}return!1}function Og(e){var t=ea(e.target);if(t!==null){var n=$l(t);if(n!==null){if(t=n.tag,t===13){if(t=ah(n),t!==null){e.blockedOn=t,cy(e.priority,function(){if(n.tag===13){var r=Mt();r=uu(r);var a=Ca(n,r);a!==null&&Lt(a,n,r),Fu(n,r)}});return}}else if(t===3&&n.stateNode.current.memoizedState.isDehydrated){e.blockedOn=n.tag===3?n.stateNode.containerInfo:null;return}}}e.blockedOn=null}function so(e){if(e.blockedOn!==null)return!1;for(var t=e.targetContainers;0<t.length;){var n=lu(e.nativeEvent);if(n===null){n=e.nativeEvent;var r=new n.constructor(n.type,n);_s=r,n.target.dispatchEvent(r),_s=null}else return t=Ea(n),t!==null&&Ag(t),e.blockedOn=n,!1;t.shift()}return!0}function Wf(e,t,n){so(e)&&n.delete(t)}function hx(){iu=!1,nr!==null&&so(nr)&&(nr=null),rr!==null&&so(rr)&&(rr=null),ar!==null&&so(ar)&&(ar=null),Yl.forEach(Wf),Kl.forEach(Wf)}function Xi(e,t){e.blockedOn===t&&(e.blockedOn=null,iu||(iu=!0,Qe.unstable_scheduleCallback(Qe.unstable_NormalPriority,hx)))}var Zi=null;function eh(e){Zi!==e&&(Zi=e,Qe.unstable_scheduleCallback(Qe.unstable_NormalPriority,function(){Zi===e&&(Zi=null);for(var t=0;t<e.length;t+=3){var n=e[t],r=e[t+1],a=e[t+2];if(typeof r!="function"){if(Wu(r||n)===null)continue;break}var l=Ea(n);l!==null&&(e.splice(t,3),t-=3,Vs(l,{pending:!0,data:a,method:n.method,action:r},r,a))}}))}function Ql(e){function t(c){return Xi(c,e)}nr!==null&&Xi(nr,e),rr!==null&&Xi(rr,e),ar!==null&&Xi(ar,e),Yl.forEach(t),Kl.forEach(t);for(var n=0;n<Kn.length;n++){var r=Kn[n];r.blockedOn===e&&(r.blockedOn=null)}for(;0<Kn.length&&(n=Kn[0],n.blockedOn===null);)Og(n),n.blockedOn===null&&Kn.shift();if(n=(e.ownerDocument||e).$$reactFormReplay,n!=null)for(r=0;r<n.length;r+=3){var a=n[r],l=n[r+1],i=a[mt]||null;if(typeof l=="function")i||eh(n);else if(i){var o=null;if(l&&l.hasAttribute("formAction")){if(a=l,i=l[mt]||null)o=i.formAction;else if(Wu(a)!==null)continue}else o=i.action;typeof o=="function"?n[r+1]=o:(n.splice(r,3),r-=3),eh(n)}}}function ed(e){this._internalRoot=e}tc.prototype.render=ed.prototype.render=function(e){var t=this._internalRoot;if(t===null)throw Error(T(409));var n=t.current,r=Mt();Rg(n,r,e,t,null,null)};tc.prototype.unmount=ed.prototype.unmount=function(){var e=this._internalRoot;if(e!==null){this._internalRoot=null;var t=e.containerInfo;Rg(e.current,2,null,e,null,null),Fo(),t[za]=null}};function tc(e){this._internalRoot=e}tc.prototype.unstable_scheduleHydration=function(e){if(e){var t=mh();e={blockedOn:null,target:e,priority:t};for(var n=0;n<Kn.length&&t!==0&&t<Kn[n].priority;n++);Kn.splice(n,0,e),n===0&&Og(e)}};var th=nh.version;if(th!=="19.1.0")throw Error(T(527,th,"19.1.0"));se.findDOMNode=function(e){var t=e._reactInternals;if(t===void 0)throw typeof e.render=="function"?Error(T(188)):(e=Object.keys(e).join(","),Error(T(268,e)));return e=Kb(t),e=e!==null?lh(e):null,e=e===null?null:e.stateNode,e};var mx={bundleType:0,version:"19.1.0",rendererPackageName:"react-dom",currentDispatcherRef:G,reconcilerVersion:"19.1.0"};if(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__<"u"&&(ml=__REACT_DEVTOOLS_GLOBAL_HOOK__,!ml.isDisabled&&ml.supportsFiber))try{Xl=ml.inject(mx),Tt=ml}catch{}var ml;nc.createRoot=function(e,t){if(!rh(e))throw Error(T(299));var n=!1,r="",a=Em,l=Cm,i=Rm,o=null;return t!=null&&(t.unstable_strictMode===!0&&(n=!0),t.identifierPrefix!==void 0&&(r=t.identifierPrefix),t.onUncaughtError!==void 0&&(a=t.onUncaughtError),t.onCaughtError!==void 0&&(l=t.onCaughtError),t.onRecoverableError!==void 0&&(i=t.onRecoverableError),t.unstable_transitionCallbacks!==void 0&&(o=t.unstable_transitionCallbacks)),t=Eg(e,1,!1,null,null,n,r,a,l,i,o,null),e[za]=t.current,$u(e),new ed(t)};nc.hydrateRoot=function(e,t,n){if(!rh(e))throw Error(T(299));var r=!1,a="",l=Em,i=Cm,o=Rm,c=null,s=null;return n!=null&&(n.unstable_strictMode===!0&&(r=!0),n.identifierPrefix!==void 0&&(a=n.identifierPrefix),n.onUncaughtError!==void 0&&(l=n.onUncaughtError),n.onCaughtError!==void 0&&(i=n.onCaughtError),n.onRecoverableError!==void 0&&(o=n.onRecoverableError),n.unstable_transitionCallbacks!==void 0&&(c=n.unstable_transitionCallbacks),n.formState!==void 0&&(s=n.formState)),t=Eg(e,1,!0,t,n??null,r,a,l,i,o,c,s),t.context=Cg(null),n=t.current,r=Mt(),r=uu(r),a=Jn(r),a.callback=null,Wn(n,a,r),n=r,t.current.lanes=n,Fl(t,n),un(t),e[za]=t.current,$u(e),new tc(t)};nc.version="19.1.0"});var Vg=en((aw,Bg)=>{"use strict";function Pg(){if(!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__>"u"||typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE!="function"))try{__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(Pg)}catch(e){console.error(e)}}Pg(),Bg.exports=Hg()});var tv=en(ic=>{"use strict";var Ax=Symbol.for("react.transitional.element"),Dx=Symbol.for("react.fragment");function ev(e,t,n){var r=null;if(n!==void 0&&(r=""+n),t.key!==void 0&&(r=""+t.key),"key"in t){n={};for(var a in t)a!=="key"&&(n[a]=t[a])}else n=t;return t=n.ref,{$$typeof:Ax,type:e,key:r,ref:t!==void 0?t:null,props:n}}ic.Fragment=Dx;ic.jsx=ev;ic.jsxs=ev});var W=en((vw,nv)=>{"use strict";nv.exports=tv()});var Br=V(Ae(),1),Q1=V(Vg(),1),$1=V(Ai(),1);var Dr=V(Ae(),1);var av=V(Ae(),1);var td={light:':root, [data-tcrn-theme="light"]',dark:'[data-tcrn-theme="dark"]'},qg=[{key:"bg",cssVar:"--tcrn-color-bg",group:"color",value:"#efeeea",source:"01-tokens/board.css#.gp:--bg",light:"#efeeea",dark:"#121210"},{key:"bg-2",cssVar:"--tcrn-color-bg-2",group:"color",value:"#e7e5df",source:"01-tokens/board.css#.gp:--bg-2",light:"#e7e5df",dark:"#0d0d0b"},{key:"panel",cssVar:"--tcrn-color-panel",group:"color",value:"#ffffff",source:"01-tokens/board.css#.gp:--panel",light:"#ffffff",dark:"#191916"},{key:"panel-2",cssVar:"--tcrn-color-panel-2",group:"color",value:"#f8f7f3",source:"01-tokens/board.css#.gp:--panel-2",light:"#f8f7f3",dark:"#1f1f1b"},{key:"line",cssVar:"--tcrn-color-line",group:"color",value:"rgba(22,21,15,.09)",source:"01-tokens/board.css#.gp:--line",light:"rgba(22,21,15,.09)",dark:"rgba(255,255,255,.07)"},{key:"line-2",cssVar:"--tcrn-color-line-2",group:"color",value:"rgba(22,21,15,.16)",source:"01-tokens/board.css#.gp:--line-2",light:"rgba(22,21,15,.16)",dark:"rgba(255,255,255,.13)"},{key:"line-3",cssVar:"--tcrn-color-line-3",group:"color",value:"rgba(22,21,15,.30)",source:"01-tokens/board.css#.gp:--line-3",light:"rgba(22,21,15,.30)",dark:"rgba(255,255,255,.26)"},{key:"line-ctl",cssVar:"--tcrn-color-line-ctl",group:"color",value:"rgba(22,21,15,.47)",source:"01-tokens/board.css#.gp:--line-ctl",light:"rgba(22,21,15,.47)",dark:"rgba(255,255,255,.36)"},{key:"rule",cssVar:"--tcrn-color-rule",group:"color",value:"#16150f",source:"01-tokens/board.css#.gp:--rule",light:"#16150f",dark:"#ebe8df"},{key:"ink",cssVar:"--tcrn-color-ink",group:"color",value:"#16150f",source:"01-tokens/board.css#.gp:--ink",light:"#16150f",dark:"#ebe8df"},{key:"ink-2",cssVar:"--tcrn-color-ink-2",group:"color",value:"#4f4c43",source:"01-tokens/board.css#.gp:--ink-2",light:"#4f4c43",dark:"#a9a69c"},{key:"ink-3",cssVar:"--tcrn-color-ink-3",group:"color",value:"#6b675d",source:"01-tokens/board.css#.gp:--ink-3",light:"#6b675d",dark:"#85827a"},{key:"acc",cssVar:"--tcrn-color-acc",group:"color",value:"#0b6b65",source:"01-tokens/board.css#.gp:--acc",light:"#0b6b65",dark:"#3fc7b7"},{key:"acc-2",cssVar:"--tcrn-color-acc-2",group:"color",value:"#0a5f5a",source:"01-tokens/board.css#.gp:--acc-2",light:"#0a5f5a",dark:"#5ad3c5"},{key:"acc-3",cssVar:"--tcrn-color-acc-3",group:"color",value:"#084f4a",source:"01-tokens/board.css#.gp:--acc-3",light:"#084f4a",dark:"#34b3a4"},{key:"acc-bg",cssVar:"--tcrn-color-acc-bg",group:"color",value:"rgba(11,107,101,.08)",source:"01-tokens/board.css#.gp:--acc-bg",light:"rgba(11,107,101,.08)",dark:"rgba(63,199,183,.10)"},{key:"acc-ul",cssVar:"--tcrn-color-acc-ul",group:"color",value:"rgba(11,107,101,.7)",source:"01-tokens/board.css#.gp:--acc-ul",light:"rgba(11,107,101,.7)",dark:"rgba(63,199,183,.7)"},{key:"on-acc",cssVar:"--tcrn-color-on-acc",group:"color",value:"#ffffff",source:"01-tokens/board.css#.gp:--on-acc",light:"#ffffff",dark:"#07211e"},{key:"red",cssVar:"--tcrn-color-red",group:"color",value:"#8e2d24",source:"01-tokens/board.css#.gp:--red",light:"#8e2d24",dark:"#d98d82"},{key:"red-bg",cssVar:"--tcrn-color-red-bg",group:"color",value:"rgba(142,45,36,.06)",source:"01-tokens/board.css#.gp:--red-bg",light:"rgba(142,45,36,.06)",dark:"rgba(217,141,130,.08)"},{key:"red-bg-2",cssVar:"--tcrn-color-red-bg-2",group:"color",value:"rgba(142,45,36,.11)",source:"01-tokens/board.css#.gp:--red-bg-2",light:"rgba(142,45,36,.11)",dark:"rgba(217,141,130,.14)"},{key:"ok",cssVar:"--tcrn-color-ok",group:"color",value:"#2f6b3a",source:"01-tokens/board.css#.gp:--ok",light:"#2f6b3a",dark:"#6fcf97"},{key:"warn",cssVar:"--tcrn-color-warn",group:"color",value:"#8a5a08",source:"01-tokens/board.css#.gp:--warn",light:"#8a5a08",dark:"#d9ab52"},{key:"bad",cssVar:"--tcrn-color-bad",group:"color",value:"#a8321f",source:"01-tokens/board.css#.gp:--bad",light:"#a8321f",dark:"#e5897b"},{key:"bad-bg",cssVar:"--tcrn-color-bad-bg",group:"color",value:"rgba(168,50,31,.08)",source:"01-tokens/board.css#.gp:--bad-bg",light:"rgba(168,50,31,.08)",dark:"rgba(229,137,123,.10)"},{key:"wash",cssVar:"--tcrn-color-wash",group:"color",value:"rgba(22,21,15,.06)",source:"01-tokens/board.css#.gp:--wash",light:"rgba(22,21,15,.06)",dark:"rgba(235,232,223,.07)"},{key:"hover",cssVar:"--tcrn-color-hover",group:"color",value:"rgba(22,21,15,.035)",source:"01-tokens/board.css#.gp:--hover",light:"rgba(22,21,15,.035)",dark:"rgba(235,232,223,.04)"},{key:"dis",cssVar:"--tcrn-color-dis",group:"color",value:"rgba(22,21,15,.05)",source:"01-tokens/board.css#.gp:--dis",light:"rgba(22,21,15,.05)",dark:"rgba(235,232,223,.05)"},{key:"s1",cssVar:"--tcrn-elevation-s1",group:"color",value:"0 1px 1px rgba(22,21,15,.04),0 0 0 1px rgba(22,21,15,.07)",source:"01-tokens/board.css#.gp:--s1",light:"0 1px 1px rgba(22,21,15,.04),0 0 0 1px rgba(22,21,15,.07)",dark:"0 1px 1px rgba(0,0,0,.3),0 0 0 1px rgba(255,255,255,.06)"},{key:"s2",cssVar:"--tcrn-elevation-s2",group:"color",value:"0 1px 2px rgba(22,21,15,.05),0 2px 3px rgba(22,21,15,.04),0 0 0 1px rgba(22,21,15,.08)",source:"01-tokens/board.css#.gp:--s2",light:"0 1px 2px rgba(22,21,15,.05),0 2px 3px rgba(22,21,15,.04),0 0 0 1px rgba(22,21,15,.08)",dark:"0 1px 2px rgba(0,0,0,.35),0 2px 3px rgba(0,0,0,.3),0 0 0 1px rgba(255,255,255,.07)"},{key:"s3",cssVar:"--tcrn-elevation-s3",group:"color",value:"0 2px 3px rgba(22,21,15,.06),0 3px 3px rgba(22,21,15,.06),0 0 0 1px rgba(22,21,15,.10)",source:"01-tokens/board.css#.gp:--s3",light:"0 2px 3px rgba(22,21,15,.06),0 3px 3px rgba(22,21,15,.06),0 0 0 1px rgba(22,21,15,.10)",dark:"0 2px 3px rgba(0,0,0,.4),0 3px 3px rgba(0,0,0,.4),0 0 0 1px rgba(255,255,255,.09)"},{key:"glass",cssVar:"--tcrn-color-glass",group:"color",value:"rgba(255,255,255,.78)",source:"01-tokens/board.css#.gp:--glass",light:"rgba(255,255,255,.78)",dark:"rgba(25,25,22,.74)"},{key:"edge",cssVar:"--tcrn-elevation-glass-edge",group:"color",value:"inset 0 0 0 1px rgba(255,255,255,.8)",source:"01-tokens/board.css#.gp:--edge",light:"inset 0 0 0 1px rgba(255,255,255,.8)",dark:"inset 0 1px 0 rgba(255,255,255,.06)"},{key:"grain",cssVar:"--tcrn-texture-grain-opacity",group:"color",value:".035",source:"01-tokens/board.css#.gp:--grain",light:".035",dark:".06"},{key:"blend",cssVar:"--tcrn-texture-grain-blend",group:"color",value:"multiply",source:"01-tokens/board.css#.gp:--blend",light:"multiply",dark:"screen"},{key:"av-bg",cssVar:"--tcrn-color-av-bg",group:"color",value:"#e7e5df",source:"01-tokens/board.css#.gp:--av-bg",light:"#e7e5df",dark:"#2a2a26"},{key:"av-ink",cssVar:"--tcrn-color-av-ink",group:"color",value:"#16150f",source:"01-tokens/board.css#.gp:--av-ink",light:"#16150f",dark:"#ebe8df"},{key:"knob",cssVar:"--tcrn-color-knob",group:"color",value:"#ffffff",source:"01-tokens/board.css#.gp:--knob",light:"#ffffff",dark:"#ffffff"},{key:"chrome",cssVar:"--tcrn-color-chrome",group:"color",value:"rgba(239,238,234,.82)",source:"01-tokens/board.css#.gp:--chrome",light:"rgba(239,238,234,.82)",dark:"rgba(18,18,16,.82)"}],Ug=[{key:"surface",cssVar:"--tcrn-color-surface",group:"color",value:"var(--tcrn-color-bg)",source:"01-tokens/board.css#.gp:--surface"},{key:"focus",cssVar:"--tcrn-focus-ring",group:"color",value:"0 0 0 2px var(--tcrn-color-surface),0 0 0 4px var(--tcrn-color-acc)",source:"01-tokens/board.css#.gp:--focus"},{key:"serif",cssVar:"--tcrn-type-family-heading",group:"typography",value:'"Source Serif 4","Noto Serif SC",Georgia,serif',source:"01-tokens/board.css#.gp:--serif"},{key:"sans",cssVar:"--tcrn-type-family-ui",group:"typography",value:'"Hanken Grotesk","Noto Sans SC",system-ui,sans-serif',source:"01-tokens/board.css#.gp:--sans"},{key:"mono",cssVar:"--tcrn-type-family-mono",group:"typography",value:'"IBM Plex Mono",ui-monospace,Menlo,monospace',source:"01-tokens/board.css#.gp:--mono"},{key:"r-ctl",cssVar:"--tcrn-radius-control",group:"color",value:"8px",source:"01-tokens/board.css#.gp:--r-ctl"},{key:"r-sm",cssVar:"--tcrn-radius-sm",group:"color",value:"6px",source:"01-tokens/board.css#.gp:--r-sm"},{key:"r-panel",cssVar:"--tcrn-radius-panel",group:"color",value:"12px",source:"01-tokens/board.css#.gp:--r-panel"},{key:"r-check",cssVar:"--tcrn-radius-check",group:"color",value:"4px",source:"01-tokens/board.css#.gp:--r-check"},{key:"r-stamp",cssVar:"--tcrn-radius-stamp",group:"color",value:"3px",source:"01-tokens/board.css#.gp:--r-stamp"},{key:"h-sm",cssVar:"--tcrn-control-height-sm",group:"color",value:"28px",source:"01-tokens/board.css#.gp:--h-sm"},{key:"h-md",cssVar:"--tcrn-control-height-md",group:"color",value:"32px",source:"01-tokens/board.css#.gp:--h-md"},{key:"h-lg",cssVar:"--tcrn-control-height-lg",group:"color",value:"40px",source:"01-tokens/board.css#.gp:--h-lg"},{key:"pad-sm",cssVar:"--tcrn-control-padding-sm",group:"color",value:"10px",source:"01-tokens/board.css#.gp:--pad-sm"},{key:"pad-md",cssVar:"--tcrn-control-padding-md",group:"color",value:"12px",source:"01-tokens/board.css#.gp:--pad-md"},{key:"pad-lg",cssVar:"--tcrn-control-padding-lg",group:"color",value:"16px",source:"01-tokens/board.css#.gp:--pad-lg"},{key:"fs-sm",cssVar:"--tcrn-type-size-control-sm",group:"typography",value:"12px",source:"01-tokens/board.css#.gp:--fs-sm"},{key:"fs-md",cssVar:"--tcrn-type-size-control",group:"typography",value:"13px",source:"01-tokens/board.css#.gp:--fs-md"},{key:"fs-lg",cssVar:"--tcrn-type-size-control-lg",group:"typography",value:"14px",source:"01-tokens/board.css#.gp:--fs-lg"},{key:"ico-sm",cssVar:"--tcrn-icon-size-sm",group:"color",value:"14px",source:"01-tokens/board.css#.gp:--ico-sm"},{key:"ico-md",cssVar:"--tcrn-icon-size-md",group:"color",value:"16px",source:"01-tokens/board.css#.gp:--ico-md"},{key:"ico-lg",cssVar:"--tcrn-icon-size-lg",group:"color",value:"20px",source:"01-tokens/board.css#.gp:--ico-lg"},{key:"ease",cssVar:"--tcrn-motion-ease",group:"color",value:"cubic-bezier(.22,1,.36,1)",source:"01-tokens/board.css#.gp:--ease"},{key:"t-fill",cssVar:"--tcrn-motion-duration-fill",group:"color",value:"120ms",source:"01-tokens/board.css#.gp:--t-fill"},{key:"t-press",cssVar:"--tcrn-motion-duration-press",group:"color",value:"80ms",source:"01-tokens/board.css#.gp:--t-press"},{key:"t-move",cssVar:"--tcrn-motion-duration-move",group:"color",value:"240ms",source:"01-tokens/board.css#.gp:--t-move"},{key:"t-loop",cssVar:"--tcrn-motion-duration-loop",group:"color",value:"900ms",source:"01-tokens/board.css#.gp:--t-loop"},{key:"type-size-page",cssVar:"--tcrn-type-size-page",group:"contract",value:"36px",source:"02-typography/board.css#.h1:font-size"},{key:"type-size-heading-2",cssVar:"--tcrn-type-size-heading-2",group:"contract",value:"26px",source:"02-typography/board.css#.h2:font-size"},{key:"type-size-heading-3",cssVar:"--tcrn-type-size-heading-3",group:"contract",value:"20px",source:"02-typography/board.css#.h3:font-size"},{key:"type-size-ui",cssVar:"--tcrn-type-size-ui",group:"contract",value:"13px",source:"02-typography/board.css#.tx:font-size"},{key:"type-size-reading",cssVar:"--tcrn-type-size-reading",group:"contract",value:"14px",source:"02-typography/board.css#.tx.read:font-size"},{key:"type-size-meta",cssVar:"--tcrn-type-size-meta",group:"contract",value:"12px",source:"02-typography/board.css#.tx.meta:font-size"},{key:"type-size-caption",cssVar:"--tcrn-type-size-caption",group:"contract",value:"11px",source:"02-typography/board.css#.tx.cap:font-size"},{key:"type-line-ui",cssVar:"--tcrn-type-line-ui",group:"contract",value:"20px",source:"02-typography/board.css#.tx:line-height"},{key:"type-line-control",cssVar:"--tcrn-type-line-control",group:"contract",value:"20px",source:"02-typography/board.css#.tx:line-height"},{key:"type-line-reading",cssVar:"--tcrn-type-line-reading",group:"contract",value:"22px",source:"02-typography/board.css#.tx.read:line-height"},{key:"type-line-caption",cssVar:"--tcrn-type-line-caption",group:"contract",value:"16px",source:"02-typography/board.css#.tx.cap:line-height"},{key:"type-line-heading-1",cssVar:"--tcrn-type-line-heading-1",group:"contract",value:"40px",source:"02-typography/board.css#.h1:line-height"},{key:"type-line-heading-2",cssVar:"--tcrn-type-line-heading-2",group:"contract",value:"30px",source:"02-typography/board.css#.h2:line-height"},{key:"type-line-heading-3",cssVar:"--tcrn-type-line-heading-3",group:"contract",value:"26px",source:"02-typography/board.css#.h3:line-height"},{key:"type-weight-regular",cssVar:"--tcrn-type-weight-regular",group:"contract",value:"400",source:"02-typography/board.css#.h1,.h2,.h3:font-weight"},{key:"type-weight-medium",cssVar:"--tcrn-type-weight-medium",group:"contract",value:"500",source:"02-typography/board.css#.caps:font-weight"},{key:"type-weight-strong",cssVar:"--tcrn-type-weight-strong",group:"contract",value:"600",source:"02-typography/board.css#.tx.strong:font-weight"},{key:"type-tracking-caps",cssVar:"--tcrn-type-tracking-caps",group:"contract",value:".14em",source:"02-typography/board.css#.caps:letter-spacing"},{key:"space-0h",cssVar:"--tcrn-space-0h",group:"contract",value:"2px",source:"07b-shell-lower/board.css#.lk .w:gap"},{key:"space-1",cssVar:"--tcrn-space-1",group:"contract",value:"4px",source:"07b-shell-lower/board.css#.ts-drop2:left"},{key:"space-1h",cssVar:"--tcrn-space-1h",group:"contract",value:"6px",source:"07b-shell-lower/board.css#.ts-pin-it:gap"},{key:"space-2",cssVar:"--tcrn-space-2",group:"contract",value:"8px",source:"07b-shell-lower/board.css#.ts-pins:gap"},{key:"space-2h",cssVar:"--tcrn-space-2h",group:"contract",value:"10px",source:"07b-shell-lower/board.css#.ts-brand:column-gap"},{key:"space-3",cssVar:"--tcrn-space-3",group:"contract",value:"12px",source:"07b-shell-lower/board.css#.ts-strip:padding"},{key:"space-3h",cssVar:"--tcrn-space-3h",group:"contract",value:"14px",source:"07b-shell-lower/board.css#.lk:column-gap"},{key:"space-4",cssVar:"--tcrn-space-4",group:"contract",value:"16px",source:"07b-shell-lower/board.css#.ts-cols:column-gap"},{key:"shell-strip-h",cssVar:"--tcrn-shell-strip-h",group:"contract",value:"52px",source:"07b-shell-lower/board.css#.scr.ts:--strip-h"},{key:"shell-brand-h",cssVar:"--tcrn-shell-brand-h",group:"contract",value:"40px",source:"07b-shell-lower/board.css#.scr.ts:--tab"},{key:"shell-brand-w",cssVar:"--tcrn-shell-brand-w",group:"contract",value:"134px",source:"07b-shell-lower/board.css#.ts-brand:width"},{key:"shell-toggle",cssVar:"--tcrn-shell-toggle",group:"contract",value:"20px",source:"07b-shell-lower/board.css#.ts-tgl:width"},{key:"shell-pin-h",cssVar:"--tcrn-shell-pin-h",group:"contract",value:"32px",source:"07b-shell-lower/board.css#.gp:--h-md"},{key:"shell-pin-gap",cssVar:"--tcrn-shell-pin-gap",group:"contract",value:"8px",source:"07b-shell-lower/board.css#.scr.ts:--pin-gap"},{key:"shell-menu-gap",cssVar:"--tcrn-shell-menu-gap",group:"contract",value:"6px",source:"07b-shell-lower/board.css#.scr.ts:--menu-gap"},{key:"shell-panel-w-expanded",cssVar:"--tcrn-shell-panel-w-expanded",group:"contract",value:"952px",source:"07b-shell-lower/board.css#.scr.ts:--panel-wx"},{key:"shell-drop-w",cssVar:"--tcrn-shell-drop-w",group:"contract",value:"240px",source:"07b-shell-lower/board.css#.scr.ts:--drop-w"},{key:"shell-cascade-gap",cssVar:"--tcrn-shell-cascade-gap",group:"contract",value:"4px",source:"07b-shell-lower/board.css#.scr.ts:--cascade-gap"},{key:"shell-row-h",cssVar:"--tcrn-shell-row-h",group:"contract",value:"32px",source:"07b-shell-lower/board.css#.scr.ts:--row-h"},{key:"shell-srch-h",cssVar:"--tcrn-shell-srch-h",group:"contract",value:"40px",source:"07b-shell-lower/board.css#.scr.ts:--srch-h"},{key:"shell-pinb",cssVar:"--tcrn-shell-pinb",group:"contract",value:"24px",source:"07b-shell-lower/board.css#.scr.ts:--pinb"},{key:"shell-drop-srch-h",cssVar:"--tcrn-shell-drop-srch-h",group:"contract",value:"28px",source:"07b-shell-lower/board.css#.ts-drop .ts-srch:height"},{key:"shell-touch",cssVar:"--tcrn-shell-touch",group:"contract",value:"44px",source:"07b-shell-lower/board.css#.ts-li:height"},{key:"shell-mark",cssVar:"--tcrn-shell-mark",group:"contract",value:"22px",source:"07b-shell-lower/board.css#.lkr:grid-template-columns"},{key:"shell-mark-lg",cssVar:"--tcrn-shell-mark-lg",group:"contract",value:"128px",source:"07b-shell-lower/index.dc.html:\u6807128\u219222"},{key:"shell-crumb-icon",cssVar:"--tcrn-shell-crumb-icon",group:"contract",value:"11px",source:"07b-shell-lower/board.css#.ts-crumbs .ic:width"},{key:"shell-chevron",cssVar:"--tcrn-shell-chevron",group:"contract",value:"12px",source:"07b-shell-lower/board.css#.ts-pin-it .ic:width"},{key:"shell-pbar-h",cssVar:"--tcrn-shell-pbar-h",group:"contract",value:"44px",source:"07b-shell-lower/board.css#.ts-pbar:height"},{key:"shell-pins-max",cssVar:"--tcrn-shell-pins-max",group:"contract",value:"6",source:"07b-shell-lower/index.dc.html:\u4E0A\u96506"},{key:"motion-intro-duration",cssVar:"--tcrn-motion-intro-duration",group:"contract",value:"460ms",source:"07a-shell-upper/index.dc.html:\u603B\u65F6\u957F460ms"},{key:"radius-paper",cssVar:"--tcrn-radius-paper",group:"contract",value:"14px",source:"07b-shell-lower/board.css#.ts-paper:border-radius via .scr.ts"},{key:"z-overlay",cssVar:"--tcrn-z-overlay",group:"contract",value:"3",source:"07b-shell-lower/board.css#.ts-panel:z-index"},{key:"z-popover",cssVar:"--tcrn-z-popover",group:"contract",value:"3",source:"07b-shell-lower/board.css#.ts-drop:z-index"},{key:"radius-pill",cssVar:"--tcrn-radius-pill",group:"contract",value:"999px",source:"06-inputs/board.css#.tg>input:border-radius"},{key:"motion-loading-loop",cssVar:"--tcrn-motion-loading-loop",group:"contract",value:"var(--tcrn-motion-duration-loop) linear",source:"01-tokens/board.css#.spin:animation"},{key:"motion-intro-fade",cssVar:"--tcrn-motion-intro-fade",group:"contract",value:"120ms",source:"01-tokens/board.css#.gp:--t-fill"},{key:"motion-intro-move",cssVar:"--tcrn-motion-intro-move",group:"contract",value:"240ms",source:"01-tokens/board.css#.gp:--t-move"},{key:"motion-intro-rise",cssVar:"--tcrn-motion-intro-rise",group:"contract",value:"100ms",source:"07a-shell-upper/index.dc.html:100\u7EB8\u5347\u8D77\u4E0E\u5B57\u6807\u6DE1\u5165"},{key:"motion-intro-max",cssVar:"--tcrn-motion-intro-max",group:"contract",value:"700ms",source:"07a-shell-upper/index.dc.html:\u4E0A\u9650700"}],Gg=[],Ig=[{key:"brand-suffix-tms",cssVar:"--tcrn-brand-suffix-tms",group:"brand",value:"#2c63c8",dark:"#7aa0f5",source:"04-brand/index.dc.html:35,43"},{key:"brand-suffix-design-system",cssVar:"--tcrn-brand-suffix-design-system",group:"brand",value:"#4b59be",dark:"#6577f3",source:"04-brand/index.dc.html:35,43"}];var gx='[data-tcrn-theme="halloween"]',vx="seasonal-theme";function nd(e){return e.includes("-color-")?"color":e.includes("-type-")?"typography":e.includes("-space-")?"space":e.includes("-radius-")?"radius":e.includes("-motion-")?"motion":e.includes("-elevation-")||e.includes("-focus-")?"elevation":e.includes("-icon-")?"icon":e.includes("-brand-")?"brand":e.includes("-control-")?"control":e.includes("-texture-")?"texture":e.includes("-z-")?"zIndex":"container"}function ac(e){if(!e.startsWith("--tcrn-"))throw new Error(`Invalid package variable ${e}`);return e}var jg=[{key:"warn-bg",cssVar:"--tcrn-color-warn-bg",group:"color",light:"rgba(138,90,8,.08)",dark:"rgba(217,171,82,.10)",halloween:"rgba(235,181,82,.11)",source:"Adopted Batch 3 token table"},{key:"ok-bg",cssVar:"--tcrn-color-ok-bg",group:"color",light:"rgba(47,107,58,.08)",dark:"rgba(111,207,151,.10)",halloween:"rgba(109,214,156,.11)",source:"Adopted Batch 3 token table"}],Yg=[{key:"brand-suffix-voxward",cssVar:"--tcrn-brand-suffix-voxward",group:"brand",value:"#0b6b65",dark:"#3fc7b7",halloween:"#f58a33",source:"Adopted Batch 3 token table"}],Kg=qg.map(e=>({token:{name:e.key,variable:ac(e.cssVar),value:e.light,group:nd(e.cssVar),description:e.source??"Published 01 token table"},dark:e.dark})),Qg=jg.map(e=>({token:{name:e.key,variable:ac(e.cssVar),value:e.light,group:nd(e.cssVar),description:e.source},dark:e.dark})),$g=[...Ug,...Ig,...Gg].map(e=>({token:{name:e.key,variable:ac(e.cssVar),value:e.value,group:nd(e.cssVar),description:e.source??"Published board value"},dark:e.dark})),Xg=Yg.map(e=>({token:{name:e.key,variable:ac(e.cssVar),value:e.value,group:e.group,description:e.source},dark:e.dark})),lc=[...Kg,...Qg,...$g,...Xg];function bx(e){return[...e.matchAll(/var\(\s*(--[a-z0-9-]+)/g)].map(t=>t[1])}var Oa=new Set([...Kg,...Qg,...$g.filter(e=>e.dark!==void 0),...Xg.filter(e=>e.dark!==void 0)].map(e=>e.token.variable));for(let e=!0;e;){e=!1;for(let{token:t}of lc)!Oa.has(t.variable)&&bx(t.value).some(n=>Oa.has(n))&&(Oa.add(t.variable),e=!0)}var Et=lc.map(({token:e})=>({...e,scope:Oa.has(e.variable)?"theme":"fixed"})),yx=lc.filter(({token:e})=>Oa.has(e.variable)).map(({token:e,dark:t})=>({variable:e.variable,value:t??e.value,description:t===void 0?`Re-declared in the dark block so it resolves against night values: ${e.description}`:`Night value. ${e.description}`})),xx={"--tcrn-color-bg":"#131017","--tcrn-color-bg-2":"#0d0b10","--tcrn-color-panel":"#1b1622","--tcrn-color-panel-2":"#231d2c","--tcrn-color-line":"rgba(245,236,224,.08)","--tcrn-color-line-2":"rgba(245,236,224,.15)","--tcrn-color-line-3":"rgba(245,236,224,.28)","--tcrn-color-line-ctl":"rgba(245,236,224,.40)","--tcrn-color-rule":"#f3ece0","--tcrn-color-ink":"#f3ece0","--tcrn-color-ink-2":"#beb3a4","--tcrn-color-ink-3":"#968b7e","--tcrn-color-acc":"#f58a33","--tcrn-color-acc-2":"#ffa04d","--tcrn-color-acc-3":"#e0761f","--tcrn-color-acc-bg":"rgba(245,138,51,.12)","--tcrn-color-acc-ul":"rgba(245,138,51,.72)","--tcrn-color-on-acc":"#1b0d02","--tcrn-color-red":"#f08c80","--tcrn-color-red-bg":"rgba(240,140,128,.09)","--tcrn-color-red-bg-2":"rgba(240,140,128,.15)","--tcrn-color-ok":"#6dd69c","--tcrn-color-warn":"#ebb552","--tcrn-color-bad":"#f28779","--tcrn-color-bad-bg":"rgba(242,135,121,.11)","--tcrn-color-wash":"rgba(243,236,224,.07)","--tcrn-color-hover":"rgba(243,236,224,.04)","--tcrn-color-dis":"rgba(243,236,224,.05)","--tcrn-elevation-s1":"0 1px 1px rgba(0,0,0,.34),0 0 0 1px rgba(245,236,224,.07)","--tcrn-elevation-s2":"0 1px 2px rgba(0,0,0,.40),0 2px 3px rgba(0,0,0,.34),0 0 0 1px rgba(245,236,224,.08)","--tcrn-elevation-s3":"0 2px 3px rgba(0,0,0,.45),0 3px 3px rgba(0,0,0,.42),0 0 0 1px rgba(245,236,224,.10)","--tcrn-color-glass":"rgba(27,22,34,.76)","--tcrn-elevation-glass-edge":"inset 0 1px 0 rgba(245,236,224,.07)","--tcrn-texture-grain-opacity":".055","--tcrn-texture-grain-blend":"screen","--tcrn-color-av-bg":"#2b2336","--tcrn-color-av-ink":"#f3ece0","--tcrn-color-knob":"#fff8ee","--tcrn-color-chrome":"rgba(19,16,23,.84)","--tcrn-brand-suffix-tms":"#9ab6ff","--tcrn-brand-suffix-design-system":"#b09cff",...Object.fromEntries([...jg,...Yg].map(e=>[e.cssVar,e.halloween]))},wx=lc.filter(({token:e})=>Oa.has(e.variable)).map(({token:e})=>{let t=xx[e.variable];return{variable:e.variable,value:t??e.value,description:t===void 0?`Re-declared in the seasonal Halloween block so it resolves against seasonal values: ${e.description}`:`Seasonal Halloween value. ${e.description}`}}),kx=Et.filter(e=>e.deprecated).map(e=>({variable:e.variable,replacement:e.deprecated?.replacement??null,note:e.deprecated?.note??""})),ow=Object.freeze(Object.fromEntries(kx.flatMap(e=>e.replacement?[[e.variable,e.replacement]]:[])));var _x=e=>`/* tcrn-token-block: ${e} */`,rc={theme:"theme",fixed:"theme-independent",coarse:"pointer-coarse"},Sx="(pointer: coarse)",Tx=[{variable:"--tcrn-shell-row-h",value:"var(--tcrn-shell-touch)"},{variable:"--tcrn-shell-srch-h",value:"var(--tcrn-shell-touch)"}];function ui(e,t,n){return`${e} {
  ${_x(t)}
${n.map(r=>`  ${r.variable}: ${r.value};`).join(`
`)}
}
`}function Nx(e,t){return`@media ${e} {
${t.replace(/^(?=.)/gm,"  ")}}
`}function Zg(e=Et){let t=e.filter(l=>l.scope==="theme"),n=e.filter(l=>l.scope!=="theme"),r=new Set(n.map(l=>l.variable)),a=Tx.filter(l=>r.has(l.variable)&&[...l.value.matchAll(/var\((--[a-z0-9-]+)\)/g)].every(i=>r.has(i[1])));return[t.length?ui(td.light,rc.theme,t):"",n.length?ui(":root",rc.fixed,n):"",a.length?Nx(Sx,ui(":root",rc.coarse,a)):""].join("")}function Mx(e){return e==="light"?Zg():ui(td.dark,rc.theme,yx)}var Lx=Mx("dark"),zx=`${Zg()}${Lx}`;function Ex(e){return ui(gx,vx,wx)}var Cx=Ex("halloween"),cw=`/* Opt-in seasonal Halloween theme for @tcrn/ui-tokens. Import after @tcrn/ui-tokens/tokens.css and activate with data-tcrn-theme="halloween". */
${Cx}`,Rx=`@import "../fonts/fonts.css";
`,sw=`${Rx}${zx}`;var Fg=["zh-CN","en","ja","ko","fr"];var Zt={productAcceptanceClaim:!1,finalMvpAcceptanceClaim:!1,releaseReadinessClaim:!1,publicationClaim:!1,ownerIntentActionClaim:!1},dw={ready:{tone:"positive",...Zt},local_only:{tone:"neutral",...Zt},fixture_only:{tone:"neutral",...Zt},external_proof_needed:{tone:"warning",...Zt},proof_required:{tone:"warning",...Zt},review_required:{tone:"warning",...Zt},blocked:{tone:"danger",...Zt},unavailable:{tone:"neutral",...Zt},not_claimed:{tone:"neutral",...Zt},not_configured:{tone:"neutral",...Zt},unknown:{tone:"neutral",...Zt}};function ur(e){let t=e?.trim();return Fg.includes(t)?t:"en"}function O(...e){return e.filter(Boolean).join(" ")}function dn(e){return e!==void 0?ur(e):typeof document>"u"?ur(void 0):ur(document.documentElement.getAttribute("data-current-locale")??document.documentElement.lang)}function Ce(e,t){let n=e?.trim();return n||t}function He(...e){let t=e.flatMap(n=>n?.split(/\s+/).filter(Boolean)??[]);return t.length>0?Array.from(new Set(t)).join(" "):void 0}function rd(e){return e.props}var Jg="0 0 20 20";var Wg={"alert-triangle":'<path d="M10 3.5L2.5 16.5h15L10 3.5z"/><path d="M10 8v4"/><path d="M10 14.25h.01"/>',"arrow-left":'<path d="M16 10H4"/><path d="M9 5l-5 5 5 5"/>',"arrow-right":'<path d="M4 10h12"/><path d="M11 5l5 5-5 5"/>',"book-open":'<path d="M10 6.5C8.6 5.3 6.6 5 3.5 5v10c3.1 0 5.1.3 6.5 1.5 1.4-1.2 3.4-1.5 6.5-1.5V5c-3.1 0-5.1.3-6.5 1.5z"/><path d="M10 6.5v10"/>',check:'<path d="M4 10.5l4 4 8-9"/>',"chevron-down":'<path d="M5 8l5 5 5-5"/>',"chevron-left":'<path d="M12 5l-5 5 5 5"/>',"chevron-right":'<path d="M8 5l5 5-5 5"/>',database:'<ellipse cx="10" cy="5.5" rx="6.5" ry="2.5"/><path d="M3.5 5.5v9c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5v-9"/><path d="M3.5 10c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5"/>',"external-link":'<path d="M11.5 4H16v4.5"/><path d="M16 4l-7 7"/><path d="M14 11v4.25a.75.75 0 0 1-.75.75h-8.5a.75.75 0 0 1-.75-.75v-8.5A.75.75 0 0 1 4.75 6H9"/>',"globe-2":'<circle cx="10" cy="10" r="7"/><path d="M3 10h14"/><path d="M10 3c2 2 3 4.5 3 7s-1 5-3 7c-2-2-3-4.5-3-7s1-5 3-7z"/>',history:'<path d="M3.5 10a6.5 6.5 0 1 0 1.9-4.6"/><path d="M3.5 4v3.5H7"/><path d="M10 7v3.5l2.5 1.5"/>',home:'<path d="M3 9l7-6 7 6v8h-5v-5H8v5H3z"/>',info:'<circle cx="10" cy="10" r="7"/><path d="M10 9v4.5"/><path d="M10 6.75h.01"/>',layers:'<path d="M10 3l7 3.5-7 3.5-7-3.5z"/><path d="M3 10l7 3.5 7-3.5"/><path d="M3 13.5L10 17l7-3.5"/>',"layout-grid":'<rect height="6" rx="1.5" width="6" x="3" y="3"/><rect height="6" rx="1.5" width="6" x="11" y="3"/><rect height="6" rx="1.5" width="6" x="3" y="11"/><rect height="6" rx="1.5" width="6" x="11" y="11"/>',"loader-circle":'<path d="M10 3a7 7 0 0 1 7 7"/>',menu:'<path d="M3 6h14"/><path d="M3 10h14"/><path d="M3 14h14"/>',moon:'<path d="M16.5 12.5A6.5 6.5 0 0 1 7.5 3.5a6.5 6.5 0 1 0 9 9z"/>',package:'<path d="M10 3l7 3.5v7L10 17l-7-3.5v-7z"/><path d="M3 6.5l7 3.5 7-3.5"/><path d="M10 10v7"/><path d="M6.5 4.75l7 3.5"/>',palette:'<path d="M10 3a7 7 0 1 0 0 14c.9 0 1.5-.7 1.5-1.5 0-.6-.4-1-.4-1.6 0-.8.7-1.4 1.5-1.4H14a3 3 0 0 0 3-3c0-3.6-3.1-6.5-7-6.5z"/><path d="M7 9.25h.01"/><path d="M10 6.5h.01"/><path d="M13 8.25h.01"/><path d="M6.75 12.5h.01"/>',"panel-left-close":'<rect height="12" rx="2" width="14" x="3" y="4"/><path d="M8 4v12"/><path d="M14 8l-2 2 2 2"/>',"panel-left-open":'<rect height="12" rx="2" width="14" x="3" y="4"/><path d="M8 4v12"/><path d="M11.5 8l2 2-2 2"/>',search:'<circle cx="9" cy="9" r="5.5"/><path d="M13 13l4 4"/>',settings:'<circle cx="10" cy="10" r="2.5"/><path d="M10 3v2M10 15v2M3 10h2M15 10h2M5 5l1.5 1.5M13.5 13.5L15 15M15 5l-1.5 1.5M6.5 13.5L5 15"/>',"shield-check":'<path d="M10 3l6 2.5v4.5c0 3.5-2.5 6-6 7-3.5-1-6-3.5-6-7V5.5z"/><path d="M7.5 10l2 2 3.5-4"/>',sun:'<circle cx="10" cy="10" r="3.5"/><path d="M10 3v1.5M10 15.5V17M3 10h1.5M15.5 10H17M5 5l1 1M14 14l1 1M15 5l-1 1M6 14l-1 1"/>',x:'<path d="M5 5l10 10"/><path d="M15 5L5 15"/>',plus:'<path d="M10 4v12"/><path d="M4 10h12"/>',minus:'<path d="M4 10h12"/>',users:'<circle cx="8" cy="7" r="3"/><path d="M2.5 16a5.5 5.5 0 0 1 11 0"/><path d="M13 4.5a3 3 0 0 1 0 5.5"/><path d="M17.5 16a5 5 0 0 0-3.5-4.7"/>',bell:'<path d="M5 15V8a5 5 0 0 1 10 0v7l1.5 1.5h-13z"/><path d="M8.5 17.5a1.5 1.5 0 0 0 3 0"/>',copy:'<rect height="10" rx="2" width="10" x="7" y="7"/><path d="M13 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/>',trash:'<path d="M3.5 5.5h13"/><path d="M8 5.5V4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5"/><path d="M5 5.5l.8 10A1.5 1.5 0 0 0 7.3 17h5.4a1.5 1.5 0 0 0 1.5-1.5l.8-10"/><path d="M8.5 9v5"/><path d="M11.5 9v5"/>',calendar:'<rect height="12.5" rx="2" width="14" x="3" y="4.5"/><path d="M3 9h14"/><path d="M7 3v3"/><path d="M13 3v3"/>',"more-horizontal":'<path d="M4.5 10h1"/><path d="M9.5 10h1"/><path d="M14.5 10h1"/>',"chevron-up":'<path d="M5 12l5-5 5 5"/>',pin:'<path d="M8 3.5h4v5.5l2.5 2.5v1.5h-9v-1.5L8 9z"/><path d="M6.5 3.5h7"/><path d="M10 13v3.5"/>'};var lv=V(W(),1);function ad(e){let t=Et.find(r=>r.variable===e),n=t&&/^\d+(?:\.\d+)?px$/.test(t.value)?Number.parseFloat(t.value):Number.NaN;if(!Number.isFinite(n))throw new Error(`Icon size token ${e} is missing or is not a pixel length.`);return n}var Ox={sm:ad("--tcrn-icon-size-sm"),md:ad("--tcrn-icon-size-md"),lg:ad("--tcrn-icon-size-lg")};function Hx(e){return typeof e=="number"?e:Ox[e]}var Px=/<(path|circle|ellipse|rect)((?:\s+[a-z]+="[^"]*")*)\s*\/>/g,Bx=/\s+([a-z]+)="([^"]*)"/g,Vx=new Set(["d","cx","cy","r","rx","ry","x","y","width","height"]),rv=new Map;function qx(e){let t=rv.get(e);if(t)return t;let n=Wg[e],r=[],a="";for(let l of n.matchAll(Px)){let i={};for(let[,o,c]of l[2].matchAll(Bx)){if(!Vx.has(o))throw new Error(`Icon "${e}" uses the attribute "${o}", which the icon contract does not allow.`);i[o]=c}r.push({tag:l[1],attributes:i}),a+=l[0]}if(r.length===0||a!==n)throw new Error(`Icon "${e}" has path markup outside the icon contract grammar.`);return rv.set(e,r),r}function Ux(e){return qx(e).map((t,n)=>(0,av.createElement)(t.tag,{key:n,vectorEffect:"non-scaling-stroke",...t.attributes}))}function ee({name:e,decorative:t=!0,size:n="md",title:r,className:a,children:l,...i}){let o=i["aria-label"]??r,c=t&&!o,s=Hx(n);return(0,lv.jsxs)("svg",{xmlns:"http://www.w3.org/2000/svg",width:s,height:s,...i,viewBox:Jg,fill:"none",stroke:"currentColor",strokeWidth:1.25,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":c?!0:i["aria-hidden"],"aria-label":c?void 0:o,role:c?i.role:i.role??"img","data-icon-name":e,className:O("tcrn-icon",a),focusable:"false",children:[Ux(e),l]})}var pn=V(W(),1);function iv(e){let t=[],n=[],r=[],a=()=>{if(r.length===0)return;let l=r.join("");if(r=[],l.trim()===""){t.push(l);return}n.push(l.trim()),t.push((0,pn.jsx)("span",{className:"tcrn-button__label",children:l},`tcrn-button-label-${t.length}`))};for(let l of Dr.Children.toArray(e)){if(typeof l=="string"||typeof l=="number"){r.push(String(l));continue}a(),t.push(l)}return a(),{content:t,text:n.length>0?n.join(" "):void 0}}function Gx(e,t,n){return n?e?`${e} \u2014 ${n}`:n:t??e}function Ix(e){e.preventDefault()}var Ct=(0,Dr.forwardRef)(function({variant:t="secondary",size:n="md",className:r,disabledReason:a,loading:l=!1,onClick:i,children:o,...c},s){let f=c.disabled?Ce(a,"Action unavailable in this route"):void 0,h=(0,Dr.useId)(),u=He(c["aria-describedby"],f?h:void 0),{content:p,text:b}=iv(o);return(0,pn.jsxs)("button",{...c,ref:s,title:Gx(b,c.title,f),"aria-busy":l?!0:c["aria-busy"],"aria-describedby":u,"data-disabled-reason":f,className:O("tcrn-button",`tcrn-button--${t}`,`tcrn-button--${n}`,r),onClick:l?Ix:i,children:[l?(0,pn.jsx)(ee,{name:"loader-circle",className:"tcrn-button__spinner"}):null,p,f?(0,pn.jsx)("span",{id:h,className:"tcrn-sr-only",children:f}):null]})});function Ha({ariaLabel:e,icon:t,iconName:n,children:r,...a}){let l=Dr.Children.toArray(r).some(o=>o!==""),i=a.loading?null:t??(n?(0,pn.jsx)(ee,{name:n,size:a.size??"md"}):null);return(0,pn.jsxs)(Ct,{...a,"aria-label":Ce(e,"Unnamed icon action"),className:O("tcrn-icon-button",l&&"tcrn-icon-button--labelled",a.className),children:[i,l?(0,pn.jsx)("span",{className:"tcrn-icon-button__label",children:r}):null]})}function ov({variant:e="secondary",size:t="md",className:n,title:r,children:a,...l}){let{content:i,text:o}=iv(a);return(0,pn.jsx)("a",{...l,title:r??o,className:O("tcrn-link-button",`tcrn-link-button--${e}`,`tcrn-link-button--${t}`,n),children:i})}var Ft=V(Ae(),1);var di=V(W(),1),cv=(0,Ft.forwardRef)(function({ariaLabel:t,size:n="md",variant:r="secondary",className:a,children:l,...i},o){let c=Ft.Children.toArray(l);if(c.length<2||c.length>5)throw new TypeError("ButtonGroup requires two to five direct Button or IconButton actions");let s=c.map(f=>{if(!(0,Ft.isValidElement)(f)||f.type!==Ct&&f.type!==Ha)throw new TypeError("ButtonGroup children must be direct Button or IconButton actions");if(f.props.variant==="primary"||f.props.variant==="danger")throw new TypeError("ButtonGroup supports secondary or quiet actions, without primary or danger members");return(0,Ft.cloneElement)(f,{size:n,variant:r})});return(0,di.jsx)("div",{...i,ref:o,"data-button-group-size":n,role:"group","aria-label":Ce(t,"Unnamed button group"),className:O("tcrn-button-group",r==="quiet"&&"tcrn-button-group--quiet",a),children:s.map((f,h)=>(0,di.jsxs)(Ft.Fragment,{children:[h>0?(0,di.jsx)("span",{className:"tcrn-button-group__separator","aria-hidden":"true"}):null,f]},(0,Ft.isValidElement)(f)&&f.key!==null?f.key:h))})});var lt=V(Ae(),1);var jx={"zh-CN":{idle:"\u590D\u5236",copying:"\u6B63\u5728\u590D\u5236",copied:"\u5DF2\u590D\u5236",failed:"\u590D\u5236\u5931\u8D25",unsupported:"\u65E0\u6CD5\u590D\u5236",copyValue:"\u590D\u5236\u8BE5\u503C"},en:{idle:"Copy",copying:"Copying",copied:"Copied",failed:"Copy failed",unsupported:"Copy unavailable",copyValue:"Copy value"},ja:{idle:"\u30B3\u30D4\u30FC",copying:"\u30B3\u30D4\u30FC\u4E2D",copied:"\u30B3\u30D4\u30FC\u3057\u307E\u3057\u305F",failed:"\u30B3\u30D4\u30FC\u3067\u304D\u307E\u305B\u3093\u3067\u3057\u305F",unsupported:"\u30B3\u30D4\u30FC\u306F\u5229\u7528\u3067\u304D\u307E\u305B\u3093",copyValue:"\u5024\u3092\u30B3\u30D4\u30FC"},ko:{idle:"\uBCF5\uC0AC",copying:"\uBCF5\uC0AC \uC911",copied:"\uBCF5\uC0AC\uB428",failed:"\uBCF5\uC0AC \uC2E4\uD328",unsupported:"\uBCF5\uC0AC\uD560 \uC218 \uC5C6\uC74C",copyValue:"\uAC12 \uBCF5\uC0AC"},fr:{idle:"Copier",copying:"Copie en cours",copied:"Copi\xE9",failed:"\xC9chec de la copie",unsupported:"Copie indisponible",copyValue:"Copier la valeur"}};function id(e){return jx[dn(e)]}var od=2e3;function cd(){if(typeof navigator>"u")return null;let e=navigator.clipboard?.writeText;return typeof e=="function"?e.bind(navigator.clipboard):null}function sd(e,t,n){let r=Ce(e,n),a=t.trim();return a&&r.includes(a)?n:r}var Pa=V(W(),1),Yx=[["idle","copy"],["copied","check"],["failed","alert-triangle"],["unsupported","info"]],oc=(0,lt.forwardRef)(function({text:t,ariaLabel:n,idleLabel:r,copyingLabel:a,copiedLabel:l,failedLabel:i,unsupportedLabel:o,locale:c,disabled:s,disabledReason:f,children:h,onClick:u,resetDelayMs:p=od,type:b,value:y,onCopyStateChange:L,className:m,...d},g){let[v,x]=(0,lt.useState)("idle"),w=(0,lt.useId)(),S=(0,lt.useRef)(null),k=(0,lt.useRef)(!0),D=(0,lt.useRef)(!1);(0,lt.useEffect)(()=>(k.current=!0,()=>{k.current=!1,S.current!==null&&(clearTimeout(S.current),S.current=null)}),[]);let E=(0,lt.useCallback)(z=>{x(z),L?.(z)},[L]),I=(0,lt.useCallback)(()=>{S.current!==null&&clearTimeout(S.current),S.current=setTimeout(()=>{S.current=null,k.current&&E("idle")},p)},[E,p]),j=(0,lt.useCallback)(async z=>{let U=z.currentTarget;if(s||f||D.current)return;S.current!==null&&(clearTimeout(S.current),S.current=null);let $=cd();if(!$){E("unsupported"),I();return}D.current=!0,E("copying");let xe;try{await $(t),xe="copied"}catch{xe="failed"}D.current=!1,k.current&&(E(xe),I(),U.ownerDocument.activeElement===U&&U.focus({preventScroll:!0}))},[s,f,E,I,t]),X=id(c),ve=sd(n,t,X.copyValue),H=!!(s||f),C=v==="copying"?a??X.copying:v==="copied"?l??X.copied:v==="failed"?i??X.failed:v==="unsupported"?o??X.unsupported:"",M=C||(r??X.idle),N=He(d["aria-describedby"],w);return(0,Pa.jsxs)(Ct,{...d,ref:g,type:"button","aria-busy":v==="copying"?!0:void 0,"aria-describedby":N,"aria-label":ve,className:m,"data-clipboard-copy-state":v,disabled:H,disabledReason:f,onClick:j,children:[(0,Pa.jsx)(ee,{name:"loader-circle",className:"tcrn-button__spinner"}),Yx.map(([z,U])=>(0,Pa.jsx)(ee,{name:U,"data-clipboard-state-icon":z},z)),M,(0,Pa.jsx)("span",{id:w,"aria-live":"polite",role:"status",className:"tcrn-sr-only",children:f||C})]})});var sv=V(Ae(),1);var dd=V(W(),1);function uv(e){let t=ud(e).trim();return t===""?void 0:t}function ud(e){return e==null||typeof e=="boolean"?"":typeof e=="string"||typeof e=="number"||typeof e=="bigint"?String(e):Array.isArray(e)?e.map(ud).join(""):(0,sv.isValidElement)(e)?ud(e.props.children):""}function dr({size:e,tone:t,variant:n,title:r,className:a,children:l,...i}){return(0,dd.jsx)("p",{...i,title:r??(n?uv(l):void 0),className:O("tcrn-text",e&&`tcrn-text--${e}`,t==="strong"&&"tcrn-text--strong",n&&`tcrn-text--${n}`,a),children:l})}function fn({level:e=2,visualLevel:t=e,title:n,className:r,children:a,...l}){let i=`h${e}`;return(0,dd.jsx)(i,{...l,title:n??uv(a),className:O("tcrn-heading",`tcrn-heading--${t}`,r),children:a})}var ge=V(Ae(),1);var pd=V(Ai(),1),ue=V(Ae(),1);var ut=V(W(),1);function Kx(e,t,n=0){let r=Number.parseFloat(window.getComputedStyle(e).getPropertyValue(t));return Number.isFinite(r)?r:n}function dv(e,t,n){return Math.min(Math.max(e,t),Math.max(t,n))}function cc(e){let t=e.getBoundingClientRect();return{left:t.left,top:t.top,right:t.right,bottom:t.bottom,width:t.width,height:t.height}}function fd(e,t,n,r,a,l){let i=Math.max(t.width,0),o=Math.max(t.height,0),c=Math.max(l,0),s=e.top-o-c>=c,f=e.bottom+o+c<=a-c,h=e.left-i-c>=c,u=e.right+i+c<=r-c,p=n,b=n.split("-")[0];b==="top"&&!s&&f&&(p=n.replace(/^top/u,"bottom")),b==="bottom"&&!f&&s&&(p=n.replace(/^bottom/u,"top")),b==="left"&&!h&&u&&(p="right"),b==="right"&&!u&&h&&(p="left");let y=e.left,L=e.bottom+c;p==="top"||p==="top-start"||p==="top-end"?L=e.top-o-c:p==="bottom"||p==="bottom-start"||p==="bottom-end"?L=e.bottom+c:p==="left"?(y=e.left-i-c,L=e.top+(e.height-o)/2):p==="right"&&(y=e.right+c,L=e.top+(e.height-o)/2);let m=p==="top-end"||p==="bottom-end";m&&(y=e.right-i),(p==="top"||p==="bottom")&&(y=e.left+(e.width-i)/2),(p==="top-start"||p==="bottom-start")&&(y=e.left);let d=m&&e.right<=r?Math.max(r-i-c,e.right-i):r-i-c;return{left:dv(y,c,d),top:dv(L,c,a-o-c),placement:p}}function hd({trigger:e,layer:t,kind:n,placement:r,gap:a}){if(typeof document>"u"||typeof window>"u"||!(e instanceof HTMLElement)||!(t instanceof HTMLElement))return{open:()=>{},close:()=>{},reposition:()=>{},destroy:()=>{}};let l=t.parentNode,i=t.nextSibling,o=t.getAttribute("style"),c=t.hidden,s=t.getAttribute("data-overlay-boundary"),f=t.getAttribute("data-overlay-positioning"),h=t.getAttribute("data-overlay-placement-resolved"),u=t.getAttribute("data-overlay-open"),p=t.getAttribute("data-tooltip-open"),b=e.getAttribute("aria-expanded"),y=t.getAttribute("data-overlay-open")==="true"||t.getAttribute("data-overlay-open")===null&&!t.hidden,L=a??8,m=n==="popover"||n==="menu",d=y,g=!1,v=()=>[...t.querySelectorAll('[role="menuitem"]')].filter(N=>!N.matches(":disabled, [aria-disabled='true']")),x=N=>{if(n!=="menu")return;let z=[...t.querySelectorAll('[role="menuitem"]')],U=v(),$=N??U.find(xe=>xe.tabIndex===0)??U[0];for(let xe of z){let oe=xe===$;xe.tabIndex=oe?0:-1,oe?xe.setAttribute("data-menu-item-active","true"):xe.removeAttribute("data-menu-item-active")}($??t).focus()},w=N=>{d=N,t.hidden=!N,t.setAttribute("data-overlay-open",N?"true":"false"),n==="tooltip"&&t.setAttribute("data-tooltip-open",N?"true":"false"),m&&e.setAttribute("aria-expanded",N?"true":"false")},S=()=>{if(g||!d)return;t.hidden=!1,t.style.visibility="hidden";let N=fd(cc(e),cc(t),r,window.innerWidth,window.innerHeight,L);t.style.left=`${N.left}px`,t.style.top=`${N.top}px`,t.setAttribute("data-overlay-placement-resolved",N.placement),t.style.visibility="visible"},k=()=>{g||(w(!0),S(),n==="menu"&&x())},D=({restoreFocus:N=!1}={})=>{g||(w(!1),t.style.visibility="hidden",N&&e.focus())},E=()=>{n==="tooltip"&&k()},I=N=>{let z=N.relatedTarget;z instanceof Node&&(e.contains(z)||t.contains(z))||n==="tooltip"&&D()},j=()=>{n==="tooltip"&&k()},X=()=>{n==="tooltip"&&D()},ve=()=>{m&&(d?D:k)()},H=N=>{if(n!=="menu"||!d)return;let z=N.target instanceof Element?N.target.closest('[role="menuitem"]'):null;!z||z.matches(":disabled, [aria-disabled='true']")||D({restoreFocus:!0})},C=N=>{if(!d||N.defaultPrevented)return;if(N.key==="Escape"){N.preventDefault(),D({restoreFocus:m});return}if(n!=="menu"||!(N.target instanceof Node)||!t.contains(N.target)||!["ArrowDown","ArrowUp","Home","End"].includes(N.key))return;let z=v();if(z.length===0)return;N.preventDefault();let U=Math.max(z.indexOf(document.activeElement),0),$=N.key==="Home"?0:N.key==="End"?z.length-1:(U+(N.key==="ArrowDown"?1:-1)+z.length)%z.length;x(z[$])},M=N=>{let z=N.target;m&&d&&(!(z instanceof Node)||!e.contains(z)&&!t.contains(z))&&D()};return document.body.append(t),t.setAttribute("data-overlay-boundary","document-body"),t.setAttribute("data-overlay-positioning","static-fixed"),t.style.position="fixed",e.addEventListener("focusin",E),e.addEventListener("focusout",I),e.addEventListener("mouseenter",j),e.addEventListener("mouseleave",X),e.addEventListener("click",ve),t.addEventListener("click",H),document.addEventListener("keydown",C),document.addEventListener("pointerdown",M),window.addEventListener("resize",S),window.addEventListener("scroll",S,!0),d?k():D(),{open:k,close:D,reposition:S,destroy(){g||(g=!0,e.removeEventListener("focusin",E),e.removeEventListener("focusout",I),e.removeEventListener("mouseenter",j),e.removeEventListener("mouseleave",X),e.removeEventListener("click",ve),t.removeEventListener("click",H),document.removeEventListener("keydown",C),document.removeEventListener("pointerdown",M),window.removeEventListener("resize",S),window.removeEventListener("scroll",S,!0),l&&(i?.parentNode===l?l.insertBefore(t,i):l.appendChild(t)),o===null?t.removeAttribute("style"):t.setAttribute("style",o),c?t.hidden=!0:t.removeAttribute("hidden"),s===null?t.removeAttribute("data-overlay-boundary"):t.setAttribute("data-overlay-boundary",s),f===null?t.removeAttribute("data-overlay-positioning"):t.setAttribute("data-overlay-positioning",f),h===null?t.removeAttribute("data-overlay-placement-resolved"):t.setAttribute("data-overlay-placement-resolved",h),u===null?t.removeAttribute("data-overlay-open"):t.setAttribute("data-overlay-open",u),p===null?t.removeAttribute("data-tooltip-open"):t.setAttribute("data-tooltip-open",p),m&&(b===null?e.removeAttribute("aria-expanded"):e.setAttribute("aria-expanded",b)))}}}function pv({enabled:e,placement:t,triggerRef:n,layerRef:r}){let[a,l]=(0,ue.useState)(null),[i,o]=(0,ue.useState)(null);(0,ue.useEffect)(()=>{typeof document<"u"&&l(document.body)},[]);let c=!!(e&&a&&n?.current);return(0,ue.useEffect)(()=>{if(!c||!n?.current||!r.current){o(null);return}let s=n.current,f=r.current,h=()=>{let p=fd(cc(s),cc(f),t,window.innerWidth,window.innerHeight,Kx(f,"--tcrn-space-2"));o(p)};h(),window.addEventListener("resize",h),window.addEventListener("scroll",h,!0);let u=typeof ResizeObserver>"u"?null:new ResizeObserver(h);return u?.observe(s),u?.observe(f),()=>{window.removeEventListener("resize",h),window.removeEventListener("scroll",h,!0),u?.disconnect()}},[e,r,t,c,n]),{portalRoot:a,position:i,shouldPortal:c}}function fv({content:e,children:t,placement:n="top",staticPreview:r=!1,className:a,...l}){let i=(0,ue.useId)(),o=(0,ue.useRef)(null),c=(0,ue.useRef)(null),[s,f]=(0,ue.useState)(!1),h=r||s,u=pv({enabled:!0,placement:n,triggerRef:o,layerRef:c}),p=rd(t),b={...p,"aria-describedby":He(p["aria-describedby"],i)},y=w=>{l.onFocus?.(w),f(!0)},L=w=>{l.onBlur?.(w),f(!1)},m=w=>{l.onMouseEnter?.(w),f(!0)},d=w=>{l.onMouseLeave?.(w),f(!1)},g=w=>{l.onKeyDown?.(w),!(r||w.defaultPrevented||w.key!=="Escape")&&(w.preventDefault(),f(!1))},v=u.shouldPortal?{position:"fixed",left:`${u.position?.left??0}px`,top:`${u.position?.top??0}px`,visibility:u.position?"visible":"hidden",transform:"none"}:void 0,x=(0,ut.jsx)("span",{ref:c,id:i,role:"tooltip",className:"tcrn-tooltip__content","data-tooltip-portal":u.shouldPortal?"true":void 0,"data-tooltip-open":h?"true":void 0,"data-tooltip-placement":u.position?.placement??n,style:v,children:Ce(e,"Supplemental information unavailable")});return(0,ut.jsxs)("span",{ref:o,...l,onFocus:y,onBlur:L,onMouseEnter:m,onMouseLeave:d,onKeyDown:g,className:O("tcrn-tooltip",a),"data-tooltip-scope":"supplemental","data-tooltip-interactive-content":"forbidden","data-placement":n,"data-tooltip-open":h?"true":void 0,"data-overlay-boundary":u.shouldPortal?"document-body":"inline-static",children:[(0,ue.cloneElement)(t,b),u.shouldPortal&&u.portalRoot?(0,pd.createPortal)(x,u.portalRoot):x]})}function hv({title:e,open:t,children:n,className:r,placement:a="bottom-start",triggerRef:l,initialFocusRef:i,onOpenChange:o}){let c=(0,ue.useId)(),s=(0,ue.useRef)(null),f=(0,ue.useRef)(!1),h=pv({enabled:t,placement:a,triggerRef:l,layerRef:s}),u=!!o,p=!!l,b=(0,ue.useRef)(o);if(b.current=o,(0,ue.useEffect)(()=>{if(!t)return;f.current=!0,(i?.current??s.current)?.focus();let m=g=>{g.key==="Escape"&&!g.defaultPrevented&&b.current&&(g.preventDefault(),b.current(!1))},d=g=>{let v=g.target;!(v instanceof Node)||s.current?.contains(v)||l?.current?.contains(v)||b.current?.(!1)};return document.addEventListener("keydown",m),document.addEventListener("pointerdown",d),()=>{document.removeEventListener("keydown",m),document.removeEventListener("pointerdown",d)}},[i,t,l,h.shouldPortal]),(0,ue.useEffect)(()=>{t||!f.current||(f.current=!1,l?.current?.focus())},[t,l]),!t)return null;let y=(0,ut.jsxs)("section",{ref:s,role:"dialog","aria-modal":"false","aria-labelledby":c,className:O("tcrn-popover",r),"data-overlay-scope":"popover","data-placement":a,"data-focus-entry":"implemented","data-tab-containment":"not-implemented","data-escape-close":u?"implemented":"requires-on-open-change","data-focus-return":p?"implemented":"requires-trigger-ref","data-overlay-boundary":h.shouldPortal?"document-body":"inline-static","data-overlay-positioning":h.shouldPortal?"portal-fixed":"inline-static","data-overlay-placement-resolved":h.position?.placement??a,style:h.shouldPortal?{position:"fixed",left:`${h.position?.left??0}px`,top:`${h.position?.top??0}px`,visibility:h.position?"visible":"hidden"}:void 0,tabIndex:-1,children:[(0,ut.jsx)(fn,{id:c,level:3,children:e}),n]});return h.shouldPortal&&h.portalRoot?(0,pd.createPortal)(y,h.portalRoot):y}var Qx='a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])';function md({title:e,open:t,children:n,className:r,triggerRef:a,initialFocusRef:l,onOpenChange:i}){let o=(0,ue.useId)(),c=(0,ue.useRef)(null),s=(0,ue.useRef)(!1),f=!!i,h=!!a,u=(0,ue.useRef)(i);return u.current=i,(0,ue.useEffect)(()=>{if(!t)return;s.current=!0,(l?.current??c.current)?.focus();let b=y=>{if(y.defaultPrevented)return;let L=y.target,m=typeof L?.closest=="function"?L.closest('[role="dialog"]'):null;if(m&&m!==c.current)return;if(y.key==="Escape"){u.current&&(y.preventDefault(),u.current(!1));return}if(y.key!=="Tab")return;let d=c.current;if(!d)return;let g=[...d.querySelectorAll(Qx)].filter(S=>S.tabIndex>=0&&!S.matches(":disabled, input[type=hidden]")&&!S.closest('[hidden], [inert], [aria-hidden="true"]'));if(g.length===0){y.preventDefault(),d.focus();return}let v=g[0],x=g[g.length-1],w=document.activeElement;y.shiftKey&&(w===v||w===d)?(y.preventDefault(),x.focus()):!y.shiftKey&&w===x?(y.preventDefault(),v.focus()):d.contains(w)||(y.preventDefault(),v.focus())};return document.addEventListener("keydown",b),()=>document.removeEventListener("keydown",b)},[l,t,a]),(0,ue.useEffect)(()=>{t||!s.current||(s.current=!1,a?.current?.focus())},[t,a]),t?(0,ut.jsxs)("section",{ref:c,role:"dialog","aria-modal":"true","aria-labelledby":o,className:O("tcrn-dialog",r),"data-focus-entry":"implemented","data-tab-containment":"implemented","data-escape-close":f?"implemented":"requires-on-open-change","data-focus-return":h?"implemented":"requires-trigger-ref",tabIndex:-1,children:[(0,ut.jsx)(fn,{id:o,level:3,className:"tcrn-dialog__title",children:e}),n]}):null}function mv({title:e,message:t,confirmLabel:n,cancelLabel:r,open:a=!0,tone:l="danger",disabled:i,disabledReason:o,className:c,triggerRef:s,onOpenChange:f,onConfirm:h,onCancel:u}){let p=(0,ue.useRef)(null),b=(0,ue.useRef)(f);b.current=f;let y=(0,ue.useRef)(u);y.current=u;let L=!!(f||u),m=(0,ue.useCallback)(v=>{v||y.current?.(),b.current?.(v)},[]),d=()=>{u?.(),f?.(!1),s?.current?.focus()},g=()=>{i||h?.()};return(0,ut.jsxs)(md,{title:e,open:a,className:O("tcrn-confirm-dialog",c),initialFocusRef:p,triggerRef:s,onOpenChange:L?m:void 0,children:[(0,ut.jsx)("div",{className:"tcrn-dialog__body",children:(0,ut.jsx)(dr,{children:t})}),(0,ut.jsxs)("div",{className:"tcrn-dialog__actions",children:[(0,ut.jsx)(Ct,{ref:p,type:"button",variant:"secondary",onClick:d,children:r}),(0,ut.jsx)(Ct,{type:"button",disabled:i,disabledReason:i?o??"Action is blocked until an authorized route clears it":void 0,variant:l==="warning"?"primary":"danger",onClick:g,children:n})]})]})}function gd({root:e,getValue:t,onChange:n,onReset:r}){let a=e.querySelector(".tcrn-multi-select-dropdown__value"),l=e.querySelector(".tcrn-multi-select-dropdown__trigger"),i=e.querySelector(".tcrn-multi-select-dropdown__list"),o=e.querySelector(".tcrn-multi-select-dropdown__validation"),c=l?.querySelector("[data-multi-select-summary]");if(!a||!l||!i||!c)throw new Error("MultiSelect dropdown needs its value, trigger, listbox, and summary");let s=()=>Array.from(i.querySelectorAll("[role=option]")),f=()=>s().filter(C=>!C.disabled),h=()=>Array.from(a.selectedOptions,C=>C.value),u=()=>[...new Set(t?t():h())].filter(C=>Array.from(a.options).some(M=>M.value===C)),p=!1,b,y=hd({trigger:l,layer:i,kind:"popover",placement:"bottom-start"});i.setAttribute("role","listbox");let L="data-tcrn-theme",m=i.hasAttribute(L),d=()=>{if(m)return;let C=e.closest('[data-tcrn-theme="light"], [data-tcrn-theme="dark"], [data-tcrn-theme="halloween"]'),M=C&&!C.contains(i)?C.getAttribute(L):null;M===null?i.removeAttribute(L):i.setAttribute(L,M)},g=new MutationObserver(d);if(!m)for(let C=e;C&&C!==document.body;C=C.parentElement)g.observe(C,{attributes:!0,attributeFilter:[L]});let v=()=>{if(p)return;d();let C=u();for(let N of a.options)N.selected=C.includes(N.value);o&&(o.checked=Array.from(a.options).some(N=>N.selected&&!N.disabled));for(let N of s()){let z=C.includes(N.dataset.multiSelectValue??"");N.setAttribute("aria-selected",String(z)),N.dataset.selected=String(z),N.querySelector("[data-multi-select-check]")?.setAttribute("data-selected",String(z));let U=N.querySelector("[data-multi-select-label]"),$=Array.from(a.options).find(xe=>xe.value===N.dataset.multiSelectValue);U&&$&&U.textContent!==$.label&&(U.textContent=$.label)}let M=Array.from(a.options).filter(N=>C.includes(N.value)).map(N=>N.label).join(", ")||e.dataset.emptySelectionLabel||"";c.textContent=M,M&&!l.matches(":disabled")?c.title=M:c.removeAttribute("title"),i.style.width=`${l.getBoundingClientRect().width}px`,l.matches(":disabled")&&y.close(),y.reposition()},x=C=>{let M=f();M.length?M[(C+M.length)%M.length]?.focus():i.focus()},w=(C=!1)=>{if(l.matches(":disabled"))return;v(),y.open();let M=f(),N=M.findIndex(z=>z.getAttribute("aria-selected")==="true");x(C?M.length-1:Math.max(N,0))},S=()=>{i.hidden||w()},k=C=>{if(JSON.stringify(C)!==JSON.stringify(u())){if(!t)for(let M of a.options)M.selected=C.includes(M.value);v(),n?n(C):a.dispatchEvent(new Event("change",{bubbles:!0}))}},D=C=>{let M=C.target?.closest("[role=option]");if(!M||M.disabled||l.matches(":disabled"))return;let N=M.dataset.multiSelectValue;if(N===void 0)return;let z=u();k(z.includes(N)?z.filter(U=>U!==N):[...z,N])},E=C=>{["ArrowDown","ArrowUp"].includes(C.key)&&(C.preventDefault(),w(C.key==="ArrowUp"))},I=C=>{let M=f(),N=M.indexOf(document.activeElement);if(["ArrowDown","ArrowUp","Home","End"].includes(C.key))C.preventDefault(),x(C.key==="Home"?0:C.key==="End"?M.length-1:N+(C.key==="ArrowDown"?1:-1));else if(C.key==="Tab")y.close({restoreFocus:!0});else if(C.key.length===1&&C.key!==" "&&!C.ctrlKey&&!C.metaKey&&!C.altKey){let z=Math.max(N+1,0),$=[...M.slice(z),...M.slice(0,z)].find(xe=>xe.querySelector("[data-multi-select-label]")?.textContent?.trim().toLocaleLowerCase().startsWith(C.key.toLocaleLowerCase()));$&&(C.preventDefault(),$.focus())}},j=()=>l.focus(),X=C=>{b!==void 0&&window.clearTimeout(b),b=window.setTimeout(()=>{b=void 0,!p&&(!C.defaultPrevented&&!t&&r?.(h()),v(),y.close())},0)},ve=new MutationObserver(v);ve.observe(a,{childList:!0,subtree:!0,characterData:!0});let H=a.form;return l.addEventListener("click",S),l.addEventListener("keydown",E),i.addEventListener("click",D),i.addEventListener("keydown",I),a.addEventListener("focus",j),o?.addEventListener("focus",j),a.addEventListener("change",v),H?.addEventListener("reset",X),window.addEventListener("resize",v),v(),{sync:v,close:()=>y.close(),destroy(){p||(p=!0,b!==void 0&&window.clearTimeout(b),ve.disconnect(),g.disconnect(),m||i.removeAttribute(L),l.removeEventListener("click",S),l.removeEventListener("keydown",E),i.removeEventListener("click",D),i.removeEventListener("keydown",I),a.removeEventListener("focus",j),o?.removeEventListener("focus",j),a.removeEventListener("change",v),H?.removeEventListener("reset",X),window.removeEventListener("resize",v),y.destroy())}}}var P=V(W(),1);function gv({className:e,disabled:t,disabledReason:n,title:r,...a}){let l=t?Ce(n,"Input unavailable in this route"):void 0,i=(0,ge.useId)(),o=He(a["aria-describedby"],l?i:void 0);return(0,P.jsxs)(P.Fragment,{children:[(0,P.jsx)("input",{...a,disabled:t,title:l??r,"aria-describedby":o,"data-disabled-reason":l,className:O("tcrn-input",e)}),l?(0,P.jsx)("span",{id:i,className:"tcrn-sr-only",children:l}):null]})}function vv({className:e,disabled:t,disabledReason:n,title:r,...a}){let l=t?Ce(n,"Number input unavailable in this route"):void 0,i=(0,ge.useId)(),o=He(a["aria-describedby"],l?i:void 0);return(0,P.jsxs)(P.Fragment,{children:[(0,P.jsx)("input",{...a,type:"number",inputMode:a.inputMode??"numeric",disabled:t,title:l??r,"aria-describedby":o,"data-disabled-reason":l,"data-number-input":"true","data-number-input-semantic":"numeric-entry","data-number-input-visibility":"full-value",className:O("tcrn-input","tcrn-number-input",e)}),l?(0,P.jsx)("span",{id:i,className:"tcrn-sr-only",children:l}):null]})}function bv({className:e,disabled:t,disabledReason:n,title:r,...a}){let l=t?Ce(n,"Textarea unavailable in this route"):void 0,i=(0,ge.useId)(),o=He(a["aria-describedby"],l?i:void 0);return(0,P.jsxs)(P.Fragment,{children:[(0,P.jsx)("textarea",{...a,disabled:t,title:l??r,"aria-describedby":o,"data-disabled-reason":l,className:O("tcrn-input","tcrn-textarea",e)}),l?(0,P.jsx)("span",{id:i,className:"tcrn-sr-only",children:l}):null]})}function yv({options:e,className:t,disabled:n,disabledReason:r,title:a,...l}){let i=n?Ce(r,"Select unavailable in this route"):void 0,o=(0,ge.useId)(),c=He(l["aria-describedby"],i?o:void 0);return(0,P.jsxs)(P.Fragment,{children:[(0,P.jsxs)("span",{className:"tcrn-select-wrap",children:[(0,P.jsx)("select",{...l,disabled:n,title:i??a,"aria-describedby":c,"data-disabled-reason":i,"data-choice-cardinality":"single","data-choice-value-mode":"closed","data-choice-option-count":e.length,className:O("tcrn-select",t),children:e.map(s=>(0,P.jsx)("option",{value:s.value,disabled:s.disabled,children:s.label},s.value))}),(0,P.jsx)(ee,{name:"chevron-down",size:"sm",className:"tcrn-select-wrap__icon"})]}),i?(0,P.jsx)("span",{id:o,className:"tcrn-sr-only",children:i}):null]})}function Or(e,t){let n=new Set(t.map(r=>r.value));return[...new Set((e??[]).filter(r=>n.has(r)))]}function $x(e,t){return e.length===t.length&&e.every((n,r)=>n===t[r])}function xv({options:e,value:t,defaultValue:n,onChange:r,presentation:a="native",clearSelectionLabel:l,emptySelectionLabel:i,className:o,disabled:c,disabledReason:s,title:f,...h}){let u=t!==void 0,p=(0,ge.useRef)(null),b=(0,ge.useRef)(null),y=(0,ge.useRef)(null),L=(0,ge.useRef)(null),m=(0,ge.useRef)({controlled:!1,value:[],commit:()=>{}}),d=(0,ge.useId)(),g=(0,ge.useRef)(null),[v,x]=(0,ge.useState)(()=>Or(n,e)),w=Or(u?t:v,e),S=Or(n,e),k=e.some(H=>!H.disabled&&w.includes(H.value)),D=e.some(H=>!H.disabled&&S.includes(H.value)),E=c?Ce(s,"Multi-select unavailable in this route"):void 0,I=(0,ge.useId)(),j=He(h["aria-describedby"],E?I:void 0);(0,ge.useEffect)(()=>{if(u||a==="dropdown")return;let H=a!=="checkboxes"?p.current:null,C=a==="checkboxes"?b.current?.querySelector('input[type="checkbox"]'):null,M=H?.form??C?.form??g.current?.form;if(!M)return;let N=!1,z=()=>{if(N)return;let U=Or(H?Array.from(H.options).filter($=>$.defaultSelected).map($=>$.value):n,e);x(U)};return M.addEventListener("reset",z),()=>{N=!0,M.removeEventListener("reset",z)}},[n,u,e,a,h.form]);let X=H=>{$x(H,w)||(u||(x(H),g.current&&(g.current.checked=e.some(C=>!C.disabled&&H.includes(C.value)))),r?.(H))};m.current={controlled:u,value:w,commit:X},(0,ge.useEffect)(()=>{if(!(a!=="dropdown"||!y.current))return L.current=gd({root:y.current,getValue:u?()=>m.current.value:void 0,onChange:H=>m.current.commit(H),onReset:H=>x(H)}),()=>{L.current?.destroy(),L.current=null}},[a,u,h.form]),(0,ge.useEffect)(()=>{L.current?.sync()});let ve=H=>{X(Or(Array.from(H.currentTarget.selectedOptions,C=>C.value),e))};if(a==="dropdown"){let H=Ce(i,"MultiSelect dropdown requires emptySelectionLabel"),C=`${h.id??d}-listbox`,M=[...new Map(e.map(z=>[z.value,z])).values()],N=M.filter(z=>w.includes(z.value)).map(z=>z.label).join(", ")||H;return(0,P.jsxs)("div",{ref:y,className:O("tcrn-multi-select-dropdown",o),"data-choice-cardinality":"collection","data-choice-value-mode":"closed","data-choice-presentation":"dropdown","data-choice-option-count":M.length,"data-empty-selection-label":H,children:[(0,P.jsxs)("button",{type:"button",id:h.id,disabled:c,autoFocus:h.autoFocus,tabIndex:h.tabIndex,title:E??f,"aria-label":h["aria-label"],"aria-labelledby":h["aria-labelledby"],"aria-describedby":j,"aria-invalid":h["aria-invalid"],"aria-required":h.required||void 0,"aria-haspopup":"listbox","aria-expanded":"false","aria-controls":C,className:"tcrn-select tcrn-multi-select-dropdown__trigger",children:[(0,P.jsx)("span",{"data-multi-select-summary":!0,title:c?void 0:N,children:N}),(0,P.jsx)(ee,{name:"chevron-down",size:"sm","aria-hidden":!0,className:"tcrn-multi-select-dropdown__caret"})]}),(0,P.jsx)("select",{ref:p,multiple:!0,name:h.name,form:h.form,disabled:c,tabIndex:-1,"aria-hidden":"true",value:u?w:void 0,defaultValue:u?void 0:S,onChange:ve,className:"tcrn-sr-only tcrn-multi-select-dropdown__value",children:M.map(z=>(0,P.jsx)("option",{value:z.value,disabled:z.disabled,ref:U=>{U&&(U.defaultSelected=u?w.includes(z.value):S.includes(z.value))},children:z.label},z.value))}),h.required?(0,P.jsx)("input",{type:"checkbox",required:!0,disabled:c,form:h.form,checked:k,tabIndex:-1,"aria-hidden":"true",onChange:()=>{},className:"tcrn-sr-only tcrn-multi-select-dropdown__validation",ref:z=>{z&&(z.defaultChecked=u?k:D)}}):null,(0,P.jsx)("div",{id:C,hidden:!0,tabIndex:-1,role:"listbox","aria-multiselectable":"true","aria-label":h["aria-label"],"aria-labelledby":h["aria-labelledby"],className:"tcrn-menu tcrn-multi-select-dropdown__list",children:M.map((z,U)=>(0,P.jsxs)("button",{type:"button",role:"option",id:`${C}-option-${U}`,disabled:z.disabled,"aria-selected":w.includes(z.value),"data-multi-select-value":z.value,"data-selected":w.includes(z.value),className:"tcrn-menu__item tcrn-multi-select-dropdown__option",children:[(0,P.jsx)("span",{"data-multi-select-label":!0,children:z.label}),(0,P.jsx)("span",{"data-multi-select-check":!0,"data-selected":w.includes(z.value),"aria-hidden":"true",children:(0,P.jsx)(ee,{name:"check"})})]},z.value))}),E?(0,P.jsx)("span",{id:I,className:"tcrn-sr-only",children:E}):null]})}if(a==="checkboxes"){if(!l)throw new Error("MultiSelect checkbox presentation requires clearSelectionLabel");let{name:H,id:C,required:M,form:N,autoFocus:z,tabIndex:U,"aria-label":$,"aria-describedby":xe,"aria-invalid":oe,"aria-labelledby":Se}=h;return(0,P.jsxs)("div",{className:O("tcrn-multi-select-group",o),children:[(0,P.jsx)("div",{ref:b,id:C,role:"group",tabIndex:-1,"aria-label":$,"aria-labelledby":Se,"aria-describedby":He(xe,E?I:void 0),"aria-invalid":oe,"aria-required":M||void 0,title:E??f,"data-disabled-reason":E,"data-choice-cardinality":"collection","data-choice-value-mode":"closed","data-choice-presentation":"checkboxes","data-choice-option-count":e.length,className:"tcrn-multi-select-group__options",children:e.map((be,qe)=>{let Pe=w.includes(be.value),B=C?`${C}-option-${qe}`:void 0;return(0,P.jsxs)("label",{className:"tcrn-multi-select-group__option",htmlFor:B,children:[(0,P.jsx)("input",{ref:q=>{q&&(q.defaultChecked=u?Pe:S.includes(be.value))},id:B,type:"checkbox",className:"tcrn-checkbox",name:H,form:N,value:be.value,checked:Pe,disabled:c||be.disabled,autoFocus:z&&qe===0,tabIndex:U,"aria-describedby":He(xe,E?I:void 0),"aria-invalid":oe,onChange:q=>{let re=q.currentTarget.checked?[...w,be.value]:w.filter(ae=>ae!==be.value);X(Or(re,e))}}),(0,P.jsx)("span",{children:be.label})]},`${be.value}-${qe}`)})}),M?(0,P.jsx)("input",{ref:be=>{g.current=be,be&&(be.defaultChecked=u?k:D)},type:"checkbox",required:!0,checked:k,disabled:c,form:N,"aria-hidden":"true",tabIndex:-1,className:"tcrn-sr-only",onChange:()=>{},onFocus:()=>{let be=b.current;(be?.querySelector('input[type="checkbox"]:not(:disabled)')??be)?.focus()}}):null,(0,P.jsx)("div",{className:"tcrn-multi-select-group__actions",children:(0,P.jsx)("button",{type:"button",className:"tcrn-button tcrn-button--quiet tcrn-button--sm tcrn-multi-select-group__clear",disabled:c||w.length===0,onClick:()=>X([]),children:l})}),E?(0,P.jsx)("span",{id:I,className:"tcrn-sr-only",children:E}):null]})}return(0,P.jsxs)(P.Fragment,{children:[(0,P.jsx)("select",{ref:p,...h,multiple:!0,value:u?w:void 0,defaultValue:u?void 0:w,disabled:c,title:E??f,"aria-describedby":j,"data-disabled-reason":E,"data-choice-cardinality":"collection","data-choice-value-mode":"closed","data-choice-option-count":e.length,className:O("tcrn-select","tcrn-multi-select",o),onChange:ve,children:e.map(H=>(0,P.jsx)("option",{value:H.value,disabled:H.disabled,children:H.label},H.value))}),E?(0,P.jsx)("span",{id:I,className:"tcrn-sr-only",children:E}):null]})}function wv({className:e,disabled:t,disabledReason:n,title:r,...a}){let l=t?Ce(n,"Checkbox unavailable in this route"):void 0,i=(0,ge.useId)(),o=He(a["aria-describedby"],l?i:void 0);return(0,P.jsxs)(P.Fragment,{children:[(0,P.jsx)("input",{...a,type:"checkbox",disabled:t,title:l??r,"aria-describedby":o,"data-disabled-reason":l,className:O("tcrn-checkbox",e)}),l?(0,P.jsx)("span",{id:i,className:"tcrn-sr-only",children:l}):null]})}function pi({className:e,shortcut:t=!1,fill:n=!1,disabled:r,disabledReason:a,title:l,...i}){let[o,c]=(0,ge.useState)("Ctrl K");(0,ge.useEffect)(()=>{if(t!=="auto"||typeof navigator>"u")return;let b=navigator.platform||navigator.userAgent;c(/Mac|iPhone|iPad|iPod/i.test(b)?"\u2318K":"Ctrl K")},[t]);let s=t===!1?void 0:t==="auto"?o:t,f=i["aria-keyshortcuts"]??(s?"Control+K Meta+K":void 0),h=r?Ce(a,"Search unavailable in this route"):void 0,u=(0,ge.useId)(),p=He(i["aria-describedby"],h?u:void 0);return(0,P.jsxs)("span",{className:O("tcrn-search-input",n&&"tcrn-search-input--fill"),"data-search-input":"true","data-shortcut-visible":s?"true":void 0,children:[(0,P.jsx)("span",{className:"tcrn-search-input__icon","aria-hidden":"true",children:(0,P.jsx)(ee,{name:"search"})}),(0,P.jsx)("input",{...i,type:"search",disabled:r,title:h??l,"aria-describedby":p,"aria-keyshortcuts":f,"data-disabled-reason":h,className:O("tcrn-input","tcrn-search-input__control",e)}),h?(0,P.jsx)("span",{id:u,className:"tcrn-sr-only",children:h}):null,s?(0,P.jsx)("kbd",{className:"tcrn-search-input__shortcut","data-shortcut-auto":t==="auto"?"search":void 0,"aria-hidden":"true",children:s}):null]})}function kv({label:e,description:t,className:n,controlClassName:r,disabled:a,...l}){let i=(0,ge.useId)(),o=He(l["aria-describedby"],t?i:void 0),c=l.checked??l.defaultChecked??!1;return(0,P.jsxs)("label",{className:O("tcrn-switch",a&&"tcrn-switch--disabled",n),"data-switch-state":c?"on":"off",children:[(0,P.jsx)("input",{...l,type:"checkbox",role:"switch",disabled:a,"aria-describedby":o,className:O("tcrn-switch__control",r)}),(0,P.jsx)("span",{className:"tcrn-switch__label",children:e}),t?(0,P.jsx)("span",{id:i,className:"tcrn-switch__description",children:t}):null]})}var Tv=V(Ae(),1);var _v=V(Ae(),1);var Sv=V(W(),1);var vt=V(W(),1);function Nv(e){if(typeof e=="string"||typeof e=="number")return String(e);if(Array.isArray(e)){let t=e.map(Nv).filter(n=>n!==void 0).join("");return t.length>0?t:void 0}}function bd({tone:e="neutral",className:t,children:n,title:r,"aria-label":a,...l}){let i=Nv(n);return(0,vt.jsx)("span",{...l,title:r??i,"aria-label":a??i,className:O("tcrn-badge",`tcrn-badge--${e}`,t),children:(0,vt.jsx)("span",{className:"tcrn-badge__label",children:n})})}function Mv({tone:e="neutral",label:t,className:n,"aria-label":r,"aria-labelledby":a,...l}){let i=t!=null&&t!=="";return(0,vt.jsxs)("span",{...l,"aria-label":r,"aria-labelledby":a,"aria-hidden":!i&&!r&&!a?!0:l["aria-hidden"],"data-status-dot":"true","data-tone":e,className:O("tcrn-status-dot",`tcrn-status-dot--${e}`,!i&&"tcrn-status-dot--unlabelled",n),children:[(0,vt.jsx)("span",{className:"tcrn-status-dot__dot","aria-hidden":"true"}),i?(0,vt.jsx)("span",{className:"tcrn-status-dot__label",children:t}):null]})}function yd({tone:e="neutral",className:t,...n}){return(0,vt.jsx)("div",{role:e==="danger"?"alert":"status","data-tone":e,...n,className:O("tcrn-inline-alert",`tcrn-inline-alert--${e}`,t)})}function Lv({title:e,description:t,icon:n,action:r,tone:a="neutral",headingLevel:l=3,className:i,children:o,...c}){return(0,vt.jsxs)("section",{...c,className:O("tcrn-state-surface",`tcrn-state-surface--${a}`,i),"data-tone":a,children:[n?(0,vt.jsx)("div",{className:"tcrn-state-surface__icon","aria-hidden":"true",children:n}):null,(0,vt.jsx)(fn,{level:l,className:"tcrn-state-surface__title",children:e}),t?(0,vt.jsx)(dr,{className:"tcrn-state-surface__description",children:t}):null,o,r?(0,vt.jsx)("div",{className:"tcrn-state-surface__action",children:r}):null]})}function xd({tone:e="neutral",...t}){return(0,vt.jsx)(Lv,{...t,tone:e,"data-state-surface-kind":"empty"})}var fi=V(Ae(),1);var bt=V(W(),1);function Xx(e,t){let n=e.id;return String(typeof n=="string"||typeof n=="number"?n:t)}function wd({columns:e,rows:t,emptyState:n,label:r,selectableRows:a=!1,selectedRowIds:l,onSelectedRowIdsChange:i,getRowId:o=Xx,selectAllLabel:c="Select all rows",selectRowLabel:s}){let[f,h]=(0,fi.useState)([]),u=l??f,p=new Set(u),b=t.map((k,D)=>o(k,D)),y=b.length>0&&b.every(k=>p.has(k)),m=b.some(k=>p.has(k))&&!y,d=k=>{l===void 0&&h(k),i?.(k)},g=Math.max(e.length,1),v=a?g+1:g,x=e.map(k=>k.width??"minmax(0, 1fr)"),w=a?["36px",...x].join(" "):x.join(" ");return(0,bt.jsxs)("div",{className:"tcrn-table-shell",role:"table","aria-label":r,"data-mobile-layout":"stacked-cards","data-selectable-rows":a?"true":void 0,style:{"--tcrn-table-column-count":g,"--tcrn-table-shell-columns":w,"--tcrn-table-shell-min-width":"100%"},tabIndex:0,children:[(0,bt.jsxs)("div",{role:"row",className:"tcrn-table-shell__head",children:[a?(0,bt.jsx)("span",{role:"columnheader",className:"tcrn-table-shell__select-header",children:(0,bt.jsx)("input",{type:"checkbox",className:"tcrn-checkbox tcrn-table-shell__checkbox","aria-label":c,checked:y,"aria-checked":m?"mixed":y,ref:k=>{k&&(k.indeterminate=m)},onChange:()=>{d(y?[]:b)}})}):null,e.map(k=>(0,bt.jsx)("span",{role:"columnheader","data-align":k.align,style:k.align?{textAlign:k.align}:void 0,children:k.label},k.key))]}),t.length===0?(0,bt.jsx)("div",{role:"row",className:"tcrn-table-shell__empty-row",children:(0,bt.jsx)("div",{role:"cell","aria-colspan":v,className:"tcrn-table-shell__empty",children:n??"No rows"})}):t.map((k,D)=>{let E=b[D]??String(D),I=a&&p.has(E);return(0,bt.jsxs)("div",{role:"row",className:"tcrn-table-shell__row","data-selected":I||void 0,"aria-selected":a?I:void 0,children:[a?(0,bt.jsx)("span",{role:"cell",className:"tcrn-table-shell__cell tcrn-table-shell__cell--select",children:(0,bt.jsx)("input",{type:"checkbox",className:"tcrn-checkbox tcrn-table-shell__checkbox","aria-label":s?s(k,D):`Select row ${E}`,checked:I,onChange:()=>{let j=I?u.filter(X=>X!==E):[...u,E];d(j)}})}):null,e.map(j=>(0,bt.jsx)("span",{role:"cell","data-label":j.label,"data-align":j.align,className:"tcrn-table-shell__cell",style:j.align?{textAlign:j.align}:void 0,children:k[j.key]},j.key))]},E)})]})}var j1=V(Ae(),1);var de=V(Ae(),1);var kd="0 0 48 48";var _d={sans:{family:"sans",weight:600},serif:{family:"serif",weight:400,byline:"by TCRN"}},hi=[{id:"tms",productId:"tms",name:"TCRN TMS",word:"TCRN",suffix:"TMS",font:"sans",palette:{deep:"#2c63c8",bright:"#7aa0f5",tint:"#e4ecfc"},colorBody:'<path d="M11 23L24 39" fill="none" stroke="#2c63c8" stroke-linecap="round" stroke-width="9"/><path d="M37 23L24 39" fill="none" stroke="#7aa0f5" stroke-linecap="round" stroke-width="9"/><circle cx="24" cy="12.5" fill="#2c63c8" r="8"/>',inkBody:'<path d="M11 23L24 39" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="9"/><path d="M37 23L24 39" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="9"/><circle cx="24" cy="12.5" fill="currentColor" r="8"/>',tileTintBody:'<rect fill="#e4ecfc" height="48" rx="11" width="48"/><g transform="translate(7.2 7.2) scale(0.7)"><path d="M11 23L24 39" fill="none" stroke="#2c63c8" stroke-linecap="round" stroke-width="9"/><path d="M37 23L24 39" fill="none" stroke="#7aa0f5" stroke-linecap="round" stroke-width="9"/><circle cx="24" cy="12.5" fill="#2c63c8" r="8"/></g>',tileDeepBody:'<rect fill="#2c63c8" height="48" rx="11" width="48"/><g transform="translate(7.2 7.2) scale(0.7)"><path d="M11 23L24 39" fill="none" stroke="#ffffff" stroke-linecap="round" stroke-width="9"/><path d="M37 23L24 39" fill="none" stroke="#ffffff" stroke-linecap="round" stroke-width="9"/><circle cx="24" cy="12.5" fill="#ffffff" r="8"/></g>',taglines:{"zh-CN":"\u827A\u4EBA\u7BA1\u7406\u7CFB\u7EDF",en:"Talent Management System",ja:"\u30BF\u30EC\u30F3\u30C8\u30DE\u30CD\u30B8\u30E1\u30F3\u30C8\u30B7\u30B9\u30C6\u30E0",ko:"\uD0E4\uB7F0\uD2B8 \uAD00\uB9AC \uC2DC\uC2A4\uD15C",fr:"Syst\xE8me de gestion des talents"},source:"04-brand/index.dc.html:31"},{id:"einzbern",productId:"einzbern",name:"Einzbern",word:"Einzbern",font:"serif",palette:{deep:"#3b5272",bright:"#8aa6c9",tint:"#e6ecf3"},colorBody:'<circle cx="24" cy="7.5" fill="#8aa6c9" r="3.5"/><path d="M10 14A14 14 0 0 0 38 14Z" fill="#3b5272"/><rect fill="#8aa6c9" height="5" rx="2.5" width="18" x="15" y="31"/><rect fill="#3b5272" height="5" rx="2.5" width="26" x="11" y="39"/>',inkBody:'<circle cx="24" cy="7.5" fill="currentColor" r="3.5"/><path d="M10 14A14 14 0 0 0 38 14Z" fill="currentColor"/><rect fill="currentColor" height="5" rx="2.5" width="18" x="15" y="31"/><rect fill="currentColor" height="5" rx="2.5" width="26" x="11" y="39"/>',tileTintBody:'<rect fill="#e6ecf3" height="48" rx="11" width="48"/><g transform="translate(7.2 7.2) scale(0.7)"><circle cx="24" cy="7.5" fill="#8aa6c9" r="3.5"/><path d="M10 14A14 14 0 0 0 38 14Z" fill="#3b5272"/><rect fill="#8aa6c9" height="5" rx="2.5" width="18" x="15" y="31"/><rect fill="#3b5272" height="5" rx="2.5" width="26" x="11" y="39"/></g>',tileDeepBody:'<rect fill="#3b5272" height="48" rx="11" width="48"/><g transform="translate(7.2 7.2) scale(0.7)"><circle cx="24" cy="7.5" fill="#ffffff" r="3.5"/><path d="M10 14A14 14 0 0 0 38 14Z" fill="#ffffff"/><rect fill="#ffffff" height="5" rx="2.5" width="18" x="15" y="31"/><rect fill="#ffffff" height="5" rx="2.5" width="26" x="11" y="39"/></g>',taglines:{"zh-CN":"\u9879\u76EE\u8BB0\u5FC6\u5F15\u64CE",en:"Project memory engine",ja:"\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8\u8A18\u61B6\u30A8\u30F3\u30B8\u30F3",ko:"\uD504\uB85C\uC81D\uD2B8 \uBA54\uBAA8\uB9AC \uC5D4\uC9C4",fr:"Moteur de m\xE9moire de projet"},source:"04-brand/index.dc.html:31"},{id:"mana",productId:"mana-orchestrate",name:"Mana Orchestrate",word:"Mana Orchestrate",font:"serif",palette:{deep:"#3a9a63",bright:"#9ddc8c",tint:"#e5f5e6"},colorBody:'<path d="M13 13C13 30 35 18 35 35" fill="none" stroke="#9ddc8c" stroke-linecap="round" stroke-width="8"/><circle cx="13" cy="13" fill="#3a9a63" r="7"/><circle cx="35" cy="35" fill="#3a9a63" r="7"/>',inkBody:'<path d="M13 13C13 30 35 18 35 35" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="8"/><circle cx="13" cy="13" fill="currentColor" r="7"/><circle cx="35" cy="35" fill="currentColor" r="7"/>',tileTintBody:'<rect fill="#e5f5e6" height="48" rx="11" width="48"/><g transform="translate(7.2 7.2) scale(0.7)"><path d="M13 13C13 30 35 18 35 35" fill="none" stroke="#9ddc8c" stroke-linecap="round" stroke-width="8"/><circle cx="13" cy="13" fill="#3a9a63" r="7"/><circle cx="35" cy="35" fill="#3a9a63" r="7"/></g>',tileDeepBody:'<rect fill="#3a9a63" height="48" rx="11" width="48"/><g transform="translate(7.2 7.2) scale(0.7)"><path d="M13 13C13 30 35 18 35 35" fill="none" stroke="#ffffff" stroke-linecap="round" stroke-width="8"/><circle cx="13" cy="13" fill="#ffffff" r="7"/><circle cx="35" cy="35" fill="#ffffff" r="7"/></g>',taglines:{"zh-CN":"\u9879\u76EE\u8BB0\u5FC6\u52A9\u624B",en:"Project memory assistant",ja:"\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8\u8A18\u61B6\u30A2\u30B7\u30B9\u30BF\u30F3\u30C8",ko:"\uD504\uB85C\uC81D\uD2B8 \uBA54\uBAA8\uB9AC \uC5B4\uC2DC\uC2A4\uD134\uD2B8",fr:"Assistant m\xE9moire de projet"},source:"04-brand/index.dc.html:31"},{id:"ds",productId:"design-system",name:"TCRN Design System",word:"TCRN",suffix:"Design System",font:"sans",palette:{deep:"#6577f3",bright:"#3096f4",tint:"#eceefc",c3:"#43d4cf",c4:"#78b957"},colorBody:'<rect fill="#6577f3" height="40" rx="4" width="17" x="4" y="4"/><rect fill="#3096f4" height="17" rx="4" width="20" x="24" y="4"/><rect fill="#43d4cf" height="20" rx="3" width="9" x="24" y="24"/><rect fill="#78b957" height="20" rx="3" width="8" x="36" y="24"/>',inkBody:'<rect fill="currentColor" height="40" rx="4" width="17" x="4" y="4"/><rect fill="currentColor" height="17" rx="4" width="20" x="24" y="4"/><rect fill="currentColor" height="20" rx="3" width="9" x="24" y="24"/><rect fill="currentColor" height="20" rx="3" width="8" x="36" y="24"/>',tileTintBody:'<rect fill="#eceefc" height="48" rx="11" width="48"/><g transform="translate(7.2 7.2) scale(0.7)"><rect fill="#6577f3" height="40" rx="4" width="17" x="4" y="4"/><rect fill="#3096f4" height="17" rx="4" width="20" x="24" y="4"/><rect fill="#43d4cf" height="20" rx="3" width="9" x="24" y="24"/><rect fill="#78b957" height="20" rx="3" width="8" x="36" y="24"/></g>',tileDeepBody:'<rect fill="#6577f3" height="48" rx="11" width="48"/><g transform="translate(7.2 7.2) scale(0.7)"><rect fill="#ffffff" height="40" rx="4" width="17" x="4" y="4"/><rect fill="#ffffff" height="17" rx="4" width="20" x="24" y="4"/><rect fill="#ffffff" height="20" rx="3" width="9" x="24" y="24"/><rect fill="#ffffff" height="20" rx="3" width="8" x="36" y="24"/></g>',taglines:{"zh-CN":"\u8BBE\u8BA1\u7CFB\u7EDF",en:"Design System",ja:"\u30C7\u30B6\u30A4\u30F3\u30B7\u30B9\u30C6\u30E0",ko:"\uB514\uC790\uC778 \uC2DC\uC2A4\uD15C",fr:"Syst\xE8me de design"},source:"04-brand/index.dc.html:31"}];var sc="M10.5 12.75L18 12.75L24 30.75L30 12.75L37.5 12.75L27.375 38.25L20.625 38.25Z",uc="M24 9.75L27.75 15L24 20.25L20.25 15Z",dc=[{id:"voxward",productId:"voxward",name:"VoxWard",word:"VoxWard",font:"sans",palette:{deep:"#0b6b65",bright:"#3fc7b7",tint:"#e3f3f1",halloween:"#f58a33"},colorBody:`<rect fill="var(--tcrn-color-acc, #0b6b65)" height="48" rx="12" width="48"/><path d="${sc}" fill="var(--tcrn-color-on-acc, #ffffff)"/><path d="${uc}" fill="var(--tcrn-color-on-acc, #ffffff)"/>`,inkBody:`<rect fill="none" height="45" rx="10.5" stroke="currentColor" stroke-width="3" width="45" x="1.5" y="1.5"/><path d="${sc}" fill="currentColor"/><path d="${uc}" fill="currentColor"/>`,tileTintBody:`<rect fill="#e3f3f1" height="48" rx="12" width="48"/><path d="${sc}" fill="#0b6b65"/><path d="${uc}" fill="#0b6b65"/>`,tileDeepBody:`<rect fill="#0b6b65" height="48" rx="12" width="48"/><path d="${sc}" fill="#ffffff"/><path d="${uc}" fill="#ffffff"/>`,taglines:{"zh-CN":"\u76F4\u64AD\u4E92\u52A8\u5BA1\u6838\u4E0E\u7ED3\u754C\u7CFB\u7EDF",en:"Live chat moderation and ward system",ja:"\u914D\u4FE1\u30C1\u30E3\u30C3\u30C8\u30E2\u30C7\u30EC\u30FC\u30B7\u30E7\u30F3\u30FB\u7D50\u754C\u30B7\u30B9\u30C6\u30E0",ko:"\uB77C\uC774\uBE0C \uCC44\uD305 \uBAA8\uB354\uB808\uC774\uC158 \uBC0F \uACB0\uACC4 \uC2DC\uC2A4\uD15C",fr:"Syst\xE8me de mod\xE9ration et de garde du chat en direct"},source:"minutes:577fa880f7f1b73b76eb2d0e#D1"}];var mi=[...hi,...dc];function pr(e){let t=mi.find(n=>n.productId===e);if(!t)throw new Error(`No product mark is generated for "${e}"`);return t}function Ba(e){return pr(e).id}var fr=V(Ae(),1);var pc=V(Ae(),1);var Zx={"zh-CN":{openNavigationOf:e=>`\u5C55\u5F00\u5BFC\u822A \xB7 ${e}`,closeNavigationOf:e=>`\u6536\u8D77\u5BFC\u822A \xB7 ${e}`,pinnedItems:"\u56FA\u5B9A\u9879",backofficePinnedItems:"\u540E\u53F0\u56FA\u5B9A\u9879",opensInNewWindow:"\u5728\u65B0\u7A97\u53E3\u6253\u5F00",navItemUnavailable:"\u5F53\u524D\u89D2\u8272\u6216\u8DEF\u7531\u4E0B\u65E0\u6743\u8BBF\u95EE\u8BE5\u5165\u53E3",navigation:"\u5BFC\u822A",searchNavigation:"\u641C\u7D22\u9875\u9762\u4E0E\u5185\u5BB9",currentPosition:"\u5F53\u524D\u4F4D\u7F6E",pinnedGroup:"\u5DF2\u56FA\u5B9A",searchWithin:e=>`\u641C\u7D22${e}`,account:"\u8D26\u6237",accountMenuOf:e=>`${e} \xB7 \u8D26\u6237\u3001\u5207\u6362\u4EA7\u54C1\u3001\u4E3B\u9898\u4E0E\u8BED\u8A00`,switchProduct:"\u5207\u6362\u4EA7\u54C1",themeAndLanguage:"\u4E3B\u9898\u4E0E\u8BED\u8A00",notificationsOf:e=>e>0?`\u901A\u77E5 \xB7 ${e} \u6761\u672A\u8BFB`:"\u901A\u77E5",pinnedItemsOf:e=>`\u56FA\u5B9A\u9879 \xB7 ${e}`,allNavigation:"\u5168\u90E8",landmarkOf:(e,t)=>`${e} \xB7 ${t}`},en:{openNavigationOf:e=>`Open navigation \xB7 ${e}`,closeNavigationOf:e=>`Close navigation \xB7 ${e}`,pinnedItems:"Pinned items",backofficePinnedItems:"Backoffice pinned items",opensInNewWindow:"Opens in a new window",navItemUnavailable:"Navigation item unavailable for this role or route",navigation:"Navigation",searchNavigation:"Search pages and content",currentPosition:"Current location",pinnedGroup:"Pinned",searchWithin:e=>`Search ${e}`,account:"Account",accountMenuOf:e=>`${e} \xB7 Account, switch product, theme and language`,switchProduct:"Switch product",themeAndLanguage:"Theme and language",notificationsOf:e=>e>0?`Notifications \xB7 ${e} unread`:"Notifications",pinnedItemsOf:e=>`Pinned items \xB7 ${e}`,allNavigation:"All",landmarkOf:(e,t)=>`${e} \xB7 ${t}`},ja:{openNavigationOf:e=>`\u30CA\u30D3\u30B2\u30FC\u30B7\u30E7\u30F3\u3092\u958B\u304F \xB7 ${e}`,closeNavigationOf:e=>`\u30CA\u30D3\u30B2\u30FC\u30B7\u30E7\u30F3\u3092\u9589\u3058\u308B \xB7 ${e}`,pinnedItems:"\u56FA\u5B9A\u3057\u305F\u9805\u76EE",backofficePinnedItems:"\u7BA1\u7406\u56FA\u5B9A\u9805\u76EE",opensInNewWindow:"\u65B0\u3057\u3044\u30A6\u30A3\u30F3\u30C9\u30A6\u3067\u958B\u304F",navItemUnavailable:"\u73FE\u5728\u306E\u6A29\u9650\u307E\u305F\u306F\u30EB\u30FC\u30C8\u3067\u306F\u3053\u306E\u9805\u76EE\u3092\u5229\u7528\u3067\u304D\u307E\u305B\u3093",navigation:"\u30CA\u30D3\u30B2\u30FC\u30B7\u30E7\u30F3",searchNavigation:"\u30DA\u30FC\u30B8\u3068\u30B3\u30F3\u30C6\u30F3\u30C4\u3092\u691C\u7D22",currentPosition:"\u73FE\u5728\u306E\u4F4D\u7F6E",pinnedGroup:"\u56FA\u5B9A\u6E08\u307F",searchWithin:e=>`${e}\u3092\u691C\u7D22`,account:"\u30A2\u30AB\u30A6\u30F3\u30C8",accountMenuOf:e=>`${e} \xB7 \u30A2\u30AB\u30A6\u30F3\u30C8\u3001\u30D7\u30ED\u30C0\u30AF\u30C8\u306E\u5207\u308A\u66FF\u3048\u3001\u30C6\u30FC\u30DE\u3068\u8A00\u8A9E`,switchProduct:"\u30D7\u30ED\u30C0\u30AF\u30C8\u3092\u5207\u308A\u66FF\u3048",themeAndLanguage:"\u30C6\u30FC\u30DE\u3068\u8A00\u8A9E",notificationsOf:e=>e>0?`\u901A\u77E5 \xB7 \u672A\u8AAD ${e} \u4EF6`:"\u901A\u77E5",pinnedItemsOf:e=>`\u56FA\u5B9A\u3057\u305F\u9805\u76EE \xB7 ${e}`,allNavigation:"\u3059\u3079\u3066",landmarkOf:(e,t)=>`${e} \xB7 ${t}`},ko:{openNavigationOf:e=>`\uB0B4\uBE44\uAC8C\uC774\uC158 \uC5F4\uAE30 \xB7 ${e}`,closeNavigationOf:e=>`\uB0B4\uBE44\uAC8C\uC774\uC158 \uB2EB\uAE30 \xB7 ${e}`,pinnedItems:"\uACE0\uC815\uD55C \uD56D\uBAA9",backofficePinnedItems:"\uAD00\uB9AC \uACE0\uC815 \uD56D\uBAA9",opensInNewWindow:"\uC0C8 \uCC3D\uC5D0\uC11C \uC5F4\uAE30",navItemUnavailable:"\uD604\uC7AC \uC5ED\uD560\uC774\uB098 \uACBD\uB85C\uC5D0\uC11C\uB294 \uC774 \uD56D\uBAA9\uC744 \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4",navigation:"\uB0B4\uBE44\uAC8C\uC774\uC158",searchNavigation:"\uD398\uC774\uC9C0\uC640 \uCF58\uD150\uCE20 \uAC80\uC0C9",currentPosition:"\uD604\uC7AC \uC704\uCE58",pinnedGroup:"\uACE0\uC815\uB428",searchWithin:e=>`${e} \uAC80\uC0C9`,account:"\uACC4\uC815",accountMenuOf:e=>`${e} \xB7 \uACC4\uC815, \uC81C\uD488 \uC804\uD658, \uD14C\uB9C8\uC640 \uC5B8\uC5B4`,switchProduct:"\uC81C\uD488 \uC804\uD658",themeAndLanguage:"\uD14C\uB9C8\uC640 \uC5B8\uC5B4",notificationsOf:e=>e>0?`\uC54C\uB9BC \xB7 \uC77D\uC9C0 \uC54A\uC74C ${e}\uAC1C`:"\uC54C\uB9BC",pinnedItemsOf:e=>`\uACE0\uC815\uD55C \uD56D\uBAA9 \xB7 ${e}`,allNavigation:"\uC804\uCCB4",landmarkOf:(e,t)=>`${e} \xB7 ${t}`},fr:{openNavigationOf:e=>`Ouvrir la navigation \xB7 ${e}`,closeNavigationOf:e=>`Fermer la navigation \xB7 ${e}`,pinnedItems:"\xC9l\xE9ments \xE9pingl\xE9s",backofficePinnedItems:"\xC9l\xE9ments d\u2019administration \xE9pingl\xE9s",opensInNewWindow:"Ouvre dans une nouvelle fen\xEAtre",navItemUnavailable:"\xC9l\xE9ment indisponible pour ce r\xF4le ou cette route",navigation:"Navigation",searchNavigation:"Rechercher des pages et des contenus",currentPosition:"Emplacement actuel",pinnedGroup:"\xC9pingl\xE9s",searchWithin:e=>`Rechercher dans ${e}`,account:"Compte",accountMenuOf:e=>`${e} \xB7 Compte, changer de produit, th\xE8me et langue`,switchProduct:"Changer de produit",themeAndLanguage:"Th\xE8me et langue",notificationsOf:e=>e>0?`Notifications \xB7 ${e} non lues`:"Notifications",pinnedItemsOf:e=>`\xC9l\xE9ments \xE9pingl\xE9s \xB7 ${e}`,allNavigation:"Tout",landmarkOf:(e,t)=>`${e} \xB7 ${t}`}};function gi(e){return Zx[dn(e)]}function Va(e,t,n,r=gi(e)){let a=t?.trim();return a?r.landmarkOf(a,n):n}var Sd=(0,pc.createContext)(void 0);function Dn(e){let t=(0,pc.useContext)(Sd);return e===void 0||e===t?.locale||e===t?.lang?t:void 0}function It(e){return Dn(e)?.copy.shell??gi(e)}var jt=V(W(),1);function Fx(e,t){let[n,r]=(0,fr.useState)(!1);return(0,fr.useLayoutEffect)(()=>{let a=e.current;if(!t||!a)return;let l=a.closest(".tcrn-product-shell"),i=a.ownerDocument.defaultView,o=()=>r((l?l.getBoundingClientRect().width:i?.innerWidth??1024)<1024);o();let c=l&&i?.ResizeObserver?new i.ResizeObserver(o):null;return l&&c?.observe(l),i?.addEventListener("resize",o),()=>{c?.disconnect(),i?.removeEventListener("resize",o)}},[e,t]),t&&n}var Td=(0,fr.forwardRef)(function({productId:t,expanded:n=!1,version:r="auto",locale:a,className:l,...i},o){let c=mi.find(b=>b.productId===t);if(!c)throw new Error(`ShellBrandButton: no product mark is generated for "${t}"`);let s=(0,fr.useRef)(null),f=Fx(s,r==="auto"),h=r==="auto"?f?"v1":"v2":r,u=It(a),p=n?u.closeNavigationOf(c.name):u.openNavigationOf(c.name);return(0,jt.jsxs)("button",{...i,ref:b=>{if(s.current=b,typeof o=="function")return o(b);o&&(o.current=b)},type:"button",className:O("tcrn-shell-brand",c.font==="serif"&&"tcrn-shell-brand--serif",l),"aria-label":i["aria-label"]??p,"aria-expanded":n,"aria-haspopup":"dialog","data-tab":"","data-shell-brand":h,"data-shell-brand-auto":r==="auto"?"":void 0,children:[(0,jt.jsxs)("span",{className:"tcrn-shell-brand__line","data-lockup":"lkr-line",children:[(0,jt.jsx)(qa,{productId:t,className:"tcrn-shell-brand__mark","aria-hidden":"true","data-logo":Ba(t),"data-guide":"tab"}),r==="v1"?null:(0,jt.jsxs)("b",{className:"tcrn-shell-brand__word",children:[c.word,c.suffix?(0,jt.jsxs)(jt.Fragment,{children:[" ",(0,jt.jsx)("em",{className:O("tcrn-shell-brand__suffix",`tcrn-shell-brand__suffix--${t}`),children:c.suffix})]}):null]})]}),(0,jt.jsx)("span",{className:"tcrn-shell-brand__toggle","data-shell-toggle":"",children:(0,jt.jsx)(ee,{name:n?"chevron-up":"chevron-down",size:"md"})})]})});var yt=V(Ae(),1);var Y=V(Ae(),1);var te=V(W(),1);function Jx(){let e=Et.find(n=>n.variable==="--tcrn-shell-chevron"),t=e&&/^\d+(?:\.\d+)?px$/.test(e.value)?Number.parseFloat(e.value):Number.NaN;if(!Number.isFinite(t))throw new Error("ShellMenu: --tcrn-shell-chevron is missing from @tcrn/ui-tokens or is not a pixel length.");return t}var Cv=Jx(),Wx=Number.parseFloat(Et.find(e=>e.variable==="--tcrn-motion-duration-fill")?.value??"0"),hn=4;function Ev(e){return e.normalize("NFKC").toLocaleLowerCase()}function Nd(e,t){let n=Ev(t.trim());if(!n)return[];let r=[],a=(l,i,o,c)=>{for(let s of l){let f=c||Ev(s.label).includes(n);f&&s.href&&r.push({id:s.id,title:s.label,meta:i.join(" \u203A "),href:s.href}),s.children&&o<hn&&a(s.children,[...i,s.label],o+1,f)}};for(let l of e)a(l.items,[l.label],2,!1);return r}var e1=(e,t)=>Nd(t,e);function vi(e,t){if(!t)return null;for(let n of e.querySelectorAll("[aria-controls]"))if((n.getAttribute("aria-controls")??"").split(/\s+/).includes(t))return n;return null}function bi({open:e,layerRef:t,triggerRef:n,controlsId:r,onClose:a,layerKey:l}){let i=(0,Y.useRef)(a);(0,Y.useEffect)(()=>{i.current=a}),(0,Y.useEffect)(()=>{let o=t.current;if(!e||!o)return;let c=o.ownerDocument,s=()=>n?.current??vi(c,r),f=(b,y)=>{y&&s()?.focus(),i.current(b)},h=b=>{if(b.key!=="Escape"||b.defaultPrevented)return;let y=c.activeElement;y&&y!==c.body&&!o.contains(y)&&!s()?.contains(y)||(b.preventDefault(),f("escape",!0))},u=b=>{let y=b.target;!(y instanceof Node)||o.contains(y)||s()?.contains(y)||f("outside-pointer",!1)},p=b=>{if(b.button!==0||b.ctrlKey||b.metaKey||b.shiftKey||b.altKey)return;let y=b.target instanceof Node&&b.target.nodeType===1?b.target:null;if(!y||y.closest("[data-pin-button]"))return;let L=y.closest("a[href]");!L||!o.contains(L)||L.hasAttribute("aria-expanded")||L.getAttribute("aria-disabled")==="true"||f("selection",!0)};return c.addEventListener("keydown",h),c.addEventListener("pointerdown",u),o.addEventListener("click",p),()=>{c.removeEventListener("keydown",h),c.removeEventListener("pointerdown",u),o.removeEventListener("click",p)}},[e,t,n,r,l])}function Md(e,t,n){let r=n.onPinnedChange;return r?{pinned:n.pinnedIds.has(e),onPinnedChange:a=>r(e,a),pinLabel:t}:{}}function Hr(e,t,n,r={}){let a=t<hn&&(e.children?.length??0)>0,l=!!e.disabled,i=n.onToggle,o=a&&i&&n.columnIdOf,c=!l&&o?n.openPath?.[t-(n.firstLevel??2)]===e.id:!1,s=o?{role:"button","aria-expanded":c,"aria-controls":n.columnIdOf?.(e.id),onClick:u=>{u.preventDefault(),l||i(e.id,t)},onKeyDown:u=>{u.key===" "&&(u.preventDefault(),l||i(e.id,t))}}:{href:e.href},f=u=>(0,te.jsxs)(Cd,{selected:!l&&e.id===n.selectedId,disabled:l,disabledReason:e.disabledReason,external:e.external&&!a,iconName:r.iconName,locale:n.locale,title:e.label,"aria-describedby":u,"data-shell-row":"","data-shell-level":t,"data-tcrn-preview-state":n.previewStates?.[e.id],...s,...Md(e.id,e.label,n),children:[(0,te.jsx)("span",{className:"tcrn-shell-menu__text",children:e.label}),a?(0,te.jsx)(ee,{name:"chevron-right",size:Cv,className:"tcrn-shell-menu__sub"}):null]},e.id),h=e.description?.trim();return h?(0,te.jsx)(t1,{description:h,render:f},e.id):f()}function t1({description:e,render:t}){let n=(0,Y.useId)();return(0,te.jsxs)(te.Fragment,{children:[t(n),(0,te.jsx)("span",{id:n,className:"tcrn-sr-only",children:e})]})}function fc(e,t,n){let r=[],a=t.columnIdOf;if(!a)return r;let l=e,i=t.firstLevel??2;for(let[o,c]of(t.openPath??[]).entries()){let s=l.find(u=>u.id===c),f=s?.children??[];if(!s||i>=hn||f.length===0)break;let h=i+1;r.push((0,te.jsx)(Ua,{id:a(s.id),label:s.label,locale:t.locale,role:"group","aria-label":s.label,className:n,"data-drop-col":o+2,"data-shell-col":"",...Md(s.id,s.label,t),children:f.map(u=>Hr(u,h,t))},s.id)),l=f,i=h}return r}function Ld(e,t,n=[]){let[r,a]=(0,Y.useState)(n),l=(0,Y.useRef)(null);(0,Y.useEffect)(()=>{let c=l.current;c&&(l.current=null,e.current?.ownerDocument.getElementById(c)?.querySelector("[data-shell-row]")?.focus())});let i=(0,Y.useCallback)((c,s)=>{let f=s-t;a(h=>h[f]===c?h.slice(0,f):[...h.slice(0,f),c])},[t]),o=(0,Y.useCallback)(c=>{let s=e.current,f=c.target;if(!s||!(f instanceof HTMLElement)||!["ArrowDown","ArrowUp","ArrowRight","ArrowLeft"].includes(c.key))return;let h=[...s.querySelectorAll("[data-shell-col]")],u=v=>v?[...v.querySelectorAll("[data-shell-row]")].filter(x=>x.closest("[data-shell-col]")===v):[],p=v=>!!v?.hasAttribute("data-drop-col"),b=()=>s.querySelector('[data-shell-search] input[type="search"]');if(f.matches('input[type="search"]')){if(c.key!=="ArrowDown")return;let v=s.querySelector("[data-search-result]")??u(h.find(x=>!p(x)))[0];v&&(c.preventDefault(),v.focus());return}if(f.matches("[data-search-result]")){if(c.key!=="ArrowDown"&&c.key!=="ArrowUp")return;c.preventDefault();let v=[...s.querySelectorAll("[data-search-result]")];(v[v.indexOf(f)+(c.key==="ArrowDown"?1:-1)]??(c.key==="ArrowUp"?b():null))?.focus();return}if(!f.matches("[data-shell-row]"))return;let y=f.closest("[data-shell-col]")??void 0,L=u(y),m=L.indexOf(f),d=y?h.indexOf(y):-1;if(c.preventDefault(),c.key==="ArrowDown"||c.key==="ArrowUp"){let v=L[m+(c.key==="ArrowDown"?1:-1)];v?v.focus():c.key==="ArrowUp"&&!p(y)&&b()?.focus();return}if(c.key==="ArrowRight"){let v=f.getAttribute("aria-controls");if(v&&f.hasAttribute("aria-expanded")){let w=f.getAttribute("aria-expanded")==="true"?s.ownerDocument.getElementById(v):null;if(w){w.querySelector("[data-shell-row]")?.focus();return}l.current=v,f.click();return}let x=h[d+1];if(!p(y)&&x&&!p(x)){let w=u(x);w[Math.min(m,w.length-1)]?.focus()}return}if(p(y)&&y){let v=h[d-1],x=[...u(v),...s.querySelectorAll("[data-shell-row]")].filter(k=>k.getAttribute("aria-controls")===y.id),w=x.find(k=>k.getClientRects().length>0)??x[0],S=Number(y.getAttribute("data-drop-col"))-2;a(k=>k.slice(0,S)),w?.focus();return}let g=h[d-1];if(g&&!p(g)){let v=u(g);v[Math.min(m,v.length-1)]?.focus()}},[t,e]);return{openPath:r,setOpenPath:a,toggle:i,onKeyDown:o}}var Rv=(0,Y.createContext)("auto");function hc(e,t){let n=(0,Y.useContext)(Rv),r=e??n,[a,l]=(0,Y.useState)(!1);return(0,Y.useLayoutEffect)(()=>{if(r!=="auto"||typeof window>"u")return;let i=t?.current,o=i?.closest(".tcrn-product-shell"),c=i?.ownerDocument.defaultView??window,s=()=>l((o?o.getBoundingClientRect().width:c.innerWidth)<=390);s();let f=o&&c.ResizeObserver?new c.ResizeObserver(s):null;return o&&f?.observe(o),c.addEventListener("resize",s),()=>{f?.disconnect(),c.removeEventListener("resize",s)}},[r,t]),r==="auto"?a?"sheet":"panel":r}function zd({groups:e,open:t,animateExit:n=!1,showSheetPosition:r=!1,focusOnOpen:a=!0,focusSearchOnOpen:l=!1,onOpenChange:i,triggerRef:o,productId:c,selectedId:s=null,currentPath:f=[],pinnedIds:h=[],onPinnedChange:u,pinnedItems:p=[],searchPlaceholder:b,searchProvider:y=e1,onSearchQueryChange:L,query:m,defaultQuery:d="",onQueryChange:g,shortcut:v=!0,locale:x,previewStates:w,presentation:S,landmarkLabel:k,id:D,className:E,onKeyDown:I,...j}){let X=(0,Y.useId)(),ve=D??`${X}-menu`,H=(0,Y.useRef)(null),C=(0,Y.useRef)(null),[M,N]=(0,Y.useState)(d),z=m??M,U=hc(S,H),$=U==="sheet",[xe,oe]=(0,Y.useState)(!1),Se=n&&!t&&xe;(0,Y.useEffect)(()=>{if(!n)return;let A=H.current,J=A?.querySelector("[data-panel]"),ke=A?.ownerDocument.defaultView,ie=ke?.matchMedia?.("(prefers-reduced-motion: reduce)");if(t){oe(!!ke&&!ie?.matches);return}if(!Se)return;if(!ke||!J||ie?.matches){oe(!1);return}let Kt=()=>oe(!1),Ur=Hn=>{Hn.target===J&&Hn.propertyName==="opacity"&&Kt()};J.addEventListener("transitionend",Ur),ie?.addEventListener?.("change",Kt);let Ti=ke.setTimeout(Kt,2*Wx);return()=>{J.removeEventListener("transitionend",Ur),ie?.removeEventListener?.("change",Kt),ke.clearTimeout(Ti)}},[t,n,Se,U]);let be=$?1:2,qe=Ld(H,be),{setOpenPath:Pe}=qe,B=(0,Y.useRef)(t),q=(0,Y.useRef)(i),re=(0,Y.useRef)(a),ae=(0,Y.useRef)($),Re=(0,Y.useRef)(!1),$e=(0,Y.useRef)(z),it=(0,Y.useRef)(g),Ue=(0,Y.useRef)(m!==void 0),le=(0,Y.useRef)(t);(0,Y.useEffect)(()=>{B.current=t,q.current=i,re.current=a,ae.current=$,$e.current=z,it.current=g,Ue.current=m!==void 0});let Jt=A=>{m===void 0&&N(A),g?.(A)};bi({open:t,layerRef:H,triggerRef:o,controlsId:ve,onClose:A=>q.current?.(!1,A),layerKey:U}),(0,Y.useEffect)(()=>{if(!v||typeof document>"u")return;let A=J=>{J.key.toLowerCase()!=="k"||!(J.metaKey||J.ctrlKey)||J.altKey||J.shiftKey||(J.preventDefault(),B.current?H.current?.querySelector('[data-shell-search] input[type="search"]')?.focus():(Re.current=!0,q.current?.(!0,"shortcut")))};return document.addEventListener("keydown",A),()=>document.removeEventListener("keydown",A)},[v]),(0,Y.useEffect)(()=>{if(t){if(le.current=!0,a){let A=H.current?.querySelector('[data-shell-search] input[type="search"]');(ae.current&&!Re.current&&!l?C.current:A)?.focus()}Re.current=!1;return}Se||(Pe([]),le.current&&(le.current=!1,Ue.current||N(""),$e.current!==""&&it.current?.("")))},[t,Se,a,l,Pe]),(0,Y.useEffect)(()=>{Pe(ke=>ke.length>0?[]:ke);let A=H.current;if(!B.current||!re.current||!A)return;let J=A.ownerDocument.activeElement;J&&J!==A.ownerDocument.body||($?C.current:A.querySelector('[data-shell-search] input[type="search"]'))?.focus()},[$,Pe]);let Wt=qe.openPath[qe.openPath.length-1];(0,Y.useEffect)(()=>{!$||!Wt||H.current?.ownerDocument.getElementById(`${X}-col-${Wt}`)?.scrollIntoView?.({block:"nearest"})},[$,Wt,X]);let ze=It(x);if(!t&&!Se)return null;let xt=A=>Va(x,k,A,ze),On=A=>`${X}-col-${A}`,mn={selectedId:s,pinnedIds:new Set(h),onPinnedChange:u,locale:x,previewStates:w,openPath:qe.openPath,firstLevel:be,columnIdOf:On,onToggle:qe.toggle},gn=z.trim()?y(z,e):[],Vr=z.trim().length>0,$a=(0,te.jsx)(yi,{className:"tcrn-shell-menu__search",locale:x,placeholder:b??ze.searchNavigation,shortcut:$?!1:"auto",query:z,expanded:Vr,results:gn,onQueryChange:A=>{Jt(A),Pe([]),L?.(A)},onDismiss:A=>{if(A!=="escape")return;(o?.current??(H.current&&vi(H.current.ownerDocument,ve)))?.focus(),q.current?.(!1,"escape")},"data-shell-search":""}),qr=A=>{I?.(A),A.defaultPrevented||qe.onKeyDown(A)},hr=e.flatMap(A=>A.items),wi=f.length-1,Xa=(0,te.jsxs)("div",{className:"tcrn-shell-menu__pbar","data-shell-pbar":"",children:[(0,te.jsxs)("nav",{className:"tcrn-shell-menu__crumbs","aria-label":xt(ze.currentPosition),children:[(0,te.jsx)("span",{className:"tcrn-shell-menu__crumbs-label","aria-hidden":"true",title:ze.currentPosition,children:ze.currentPosition}),f.map((A,J)=>{let ke=J===wi,ie=O("tcrn-shell-menu__crumb",ke&&"tcrn-shell-menu__crumb--current");return(0,te.jsxs)(Y.Fragment,{children:[J>0?(0,te.jsx)(ee,{name:"chevron-right",size:Cv,className:"tcrn-shell-menu__crumb-sep"}):null,A.href&&(!ke||A.linkWhenCurrent)?(0,te.jsx)("a",{className:ie,href:A.href,"aria-current":ke?"page":void 0,title:A.label,children:A.label}):ke?(0,te.jsx)("b",{className:ie,"aria-current":"page",title:A.label,children:A.label}):(0,te.jsx)("span",{className:ie,title:A.label,children:A.label})]},`${J}-${A.label}`)})]}),(0,te.jsx)(Ed,{productId:c,locale:x,role:"img",className:"tcrn-shell-menu__lockup","data-lockup":"lkr"})]}),Za={"data-shell-fade":n?"":void 0,"data-shell-closing":Se?"":void 0},Fa=Se?{...Za,inert:!0,"aria-hidden":!0}:Za;if($){let A=e.map(ie=>({id:ie.id,label:ie.label,iconName:ie.iconName,children:ie.items,description:ie.description})),J=p.map(ie=>A.find(Kt=>Kt.id===ie.id)??hr.find(Kt=>Kt.id===ie.id)??{id:ie.id,label:ie.label,href:ie.href}),ke=fc([...A,...J.filter(ie=>!A.includes(ie))],mn,"tcrn-shell-sheet__group");return(0,te.jsxs)(te.Fragment,{children:[(0,te.jsx)("div",{className:"tcrn-shell-sheet__scrim","data-shell-scrim":"","aria-hidden":"true",...Za}),(0,te.jsx)("div",{...j,...Fa,ref:H,className:O("tcrn-shell-menu","tcrn-shell-sheet",E),"data-shell-menu":"",onKeyDown:qr,children:(0,te.jsxs)("section",{ref:C,id:ve,className:"tcrn-shell-sheet__panel",role:"dialog","aria-modal":"false","aria-label":xt(ze.navigation),tabIndex:-1,"data-panel":"sheet",children:[(0,te.jsx)("span",{className:"tcrn-shell-sheet__grab","aria-hidden":"true"}),$a,Vr?null:(0,te.jsxs)("div",{className:"tcrn-shell-sheet__list","data-shell-cols":"",role:"region","aria-label":xt(ze.allNavigation),tabIndex:0,children:[J.length>0?(0,te.jsx)(Ua,{label:ze.pinnedItemsOf(J.length),locale:x,className:"tcrn-shell-sheet__group","data-shell-group":"","data-shell-col":"","data-shell-pinned-group":"",children:J.map(ie=>Hr(ie,be,mn,{iconName:ie.iconName}))}):null,(0,te.jsx)(Ua,{label:ze.allNavigation,locale:x,className:"tcrn-shell-sheet__group","data-shell-group":"","data-shell-col":"",children:A.map(ie=>Hr(ie,be,mn,{iconName:ie.iconName}))}),ke]}),r&&Xa]})})]})}let Ja=p.map(A=>{let J=e.find(ke=>ke.id===A.id);return J?{id:J.id,label:J.label,children:J.items}:hr.find(ke=>ke.id===A.id)??{id:A.id,label:A.label,href:A.href}}),ki=[...hr,...Ja.filter(A=>!hr.includes(A))],_i=fc(ki,mn,"tcrn-shell-menu__cascade"),Si=qe.openPath.map(On).join(" ");return(0,te.jsxs)("div",{...j,...Fa,ref:H,className:O("tcrn-shell-menu",E),"data-shell-menu":"",onKeyDown:qr,children:[(0,te.jsxs)("section",{id:ve,className:"tcrn-shell-menu__panel",role:"dialog","aria-modal":"false","aria-label":xt(ze.navigation),"aria-owns":_i.length>0?Si:void 0,"data-panel":"expanded",children:[$a,Vr?null:(0,te.jsxs)("div",{className:"tcrn-shell-menu__cols","data-shell-cols":"",children:[e.map(A=>(0,te.jsx)(Ua,{label:A.label,description:A.description,locale:x,className:"tcrn-shell-menu__col","data-shell-group":"","data-shell-col":"","data-tcrn-preview-state":w?.[A.id],...Md(A.id,A.label,mn),children:A.items.map(J=>Hr(J,2,mn,{iconName:J.iconName}))},A.id)),Ja.length>0?(0,te.jsx)(Ua,{label:ze.pinnedGroup,locale:x,className:"tcrn-shell-menu__col tcrn-shell-menu__col--pinned","data-shell-group":"","data-shell-col":"","data-shell-pinned-group":"",children:Ja.map(A=>Hr(A,2,mn,{iconName:A.iconName}))}):null]}),Xa]}),_i]})}var Ga=V(W(),1),Av=typeof window>"u"?yt.useEffect:yt.useLayoutEffect,n1=(e,t)=>Nd(t,e);function Dv(e){return"items"in e?e.items:e.children??[]}function r1(e,t,n){let r=[];if(!t)return r;let a=e;for(let l=n;l<hn;l+=1){let i=a.find(o=>(t[o.id]??"").split(/\s+/).includes("open")&&(o.children?.length??0)>0);if(!i)break;r.push(i.id),a=i.children??[]}return r}function a1(e){let t=e?.ownerDocument.defaultView;for(let n=e?.parentElement??null;n&&t;n=n.parentElement){let r=t.getComputedStyle(n),a=o=>{let c=r.getPropertyValue(o).trim();return c!==""&&c!=="none"&&c!=="normal"&&c!=="auto"},l=r.getPropertyValue("contain"),i=r.getPropertyValue("will-change");if(a("transform")||a("perspective")||a("filter")||a("backdrop-filter")||a("container-type")||/\b(layout|paint|strict|content)\b/.test(l)||/\b(transform|perspective|filter)\b/.test(i)){let o=n.getBoundingClientRect(),c=a("transform")&&n.offsetWidth&&o.width>0?o.width/n.offsetWidth:1;return{left:o.left+n.clientLeft*c,top:o.top+n.clientTop*c,scale:c}}}return{left:0,top:0,scale:1}}function l1(e,t){let n=e?.ownerDocument.documentElement.clientWidth||e?.ownerDocument.defaultView?.innerWidth||0,r=e?[...e.children]:[],a=r.find(u=>u.matches('[data-panel="drop"]')),l=r.filter(u=>u.hasAttribute("data-drop-col"));if(!a||l.length===0||!(n>0))return"end";let i=a.getBoundingClientRect(),o=Math.max(...l.map(u=>u.getBoundingClientRect()).map(u=>Math.max(u.right-i.right,i.left-u.left))),c=0,s=n;if(t&&t.clientWidth>0){if(c=t.getBoundingClientRect().left+t.clientLeft,s=c+t.clientWidth,i.left>=c&&i.right<=s){if(i.right+o<=s)return"end";if(i.left-o>=c)return"start"}getComputedStyle(t).overflowX!=="clip"&&(c-=t.scrollLeft,s=c+t.scrollWidth)}let f=i.right+o-s,h=c+o-i.left;return f>0&&h<f?"start":"end"}function Rd({id:e,source:t,level:n,open:r,focusOnOpen:a=!0,onOpenChange:l,triggerRef:i,cascadeBoundaryRef:o,selectedId:c=null,pinnedIds:s=[],onPinnedChange:f,searchPlaceholder:h,searchProvider:u=n1,locale:p,previewStates:b,landmarkLabel:y,className:L,style:m,onKeyDown:d,...g}){let v=Math.min(n??("items"in t?2:3),hn),x=(0,yt.useRef)(null),[w,S]=(0,yt.useState)(""),[k,D]=(0,yt.useState)(null),[E,I]=(0,yt.useState)("end"),j=Ld(x,v,r1(Dv(t),b,v)),{setOpenPath:X}=j,ve=(0,yt.useRef)(l);(0,yt.useEffect)(()=>{ve.current=l}),bi({open:r,layerRef:x,triggerRef:i,controlsId:e,onClose:oe=>ve.current?.(!1,oe)});let H=(0,yt.useRef)(()=>{});Av(()=>{if(!r)return;let oe=()=>i?.current??vi(document,e),Se=()=>{let q=oe()?.getBoundingClientRect();if(!q)return;let re=a1(x.current),ae=(q.left-re.left)/re.scale,Re=(q.bottom-re.top)/re.scale;D($e=>$e&&$e.left===ae&&$e.top===Re?$e:{left:ae,top:Re}),I(l1(x.current,o?.current))};H.current=Se,Se(),window.addEventListener("resize",Se),window.addEventListener("scroll",Se,!0);let be=document.fonts;be?.addEventListener("loadingdone",Se);let qe=oe()?.parentElement,Pe=qe&&typeof ResizeObserver=="function"?new ResizeObserver(Se):null;qe&&Pe?.observe(qe);let B=o?.current;return B&&Pe?.observe(B),()=>{H.current=()=>{},window.removeEventListener("resize",Se),window.removeEventListener("scroll",Se,!0),be?.removeEventListener("loadingdone",Se),Pe?.disconnect()}},[r,e,i,o]),Av(()=>{H.current()}),(0,yt.useEffect)(()=>{if(r){a&&x.current?.querySelector('[data-shell-search] input[type="search"]')?.focus();return}S(""),X([]),I("end")},[r,a,X]);let C=It(p);if(!r)return null;let M=Dv(t),N=oe=>`${e}-col-${oe}`,z={selectedId:c,pinnedIds:new Set(s),onPinnedChange:f,locale:p,previewStates:b,openPath:j.openPath,firstLevel:v,columnIdOf:N,onToggle:j.toggle},U=fc(M,z,"tcrn-shell-menu__cascade tcrn-shell-dropdown__col"),$=w.trim().length>0,xe=$?u(w,[{id:t.id,label:t.label,items:M}]):[];return(0,Ga.jsxs)("div",{...g,ref:x,className:O("tcrn-shell-menu","tcrn-shell-dropdown",L),style:k?{...m,left:`${k.left}px`,top:`${k.top}px`}:{...m,visibility:"hidden"},"data-shell-dropdown":"","data-cascade-side":E==="start"&&U.length>0?"start":void 0,onKeyDown:oe=>{d?.(oe),oe.defaultPrevented||j.onKeyDown(oe)},children:[(0,Ga.jsxs)("section",{id:e,className:"tcrn-shell-dropdown__panel",role:"dialog","aria-modal":"false","aria-label":Va(p,y,t.label,C),"aria-owns":U.length>0?j.openPath.map(N).join(" "):void 0,"data-panel":"drop",children:[(0,Ga.jsx)(yi,{className:"tcrn-shell-menu__search tcrn-shell-dropdown__search",locale:p,placeholder:h??C.searchWithin(t.label),shortcut:"auto",query:w,expanded:$,results:xe,onQueryChange:oe=>{S(oe),X([])},onDismiss:oe=>{if(oe!=="escape")return;(i?.current??(x.current&&vi(x.current.ownerDocument,e)))?.focus(),ve.current?.(!1,"escape")},"data-shell-search":""}),$?null:(0,Ga.jsx)("div",{className:"tcrn-shell-dropdown__list","data-shell-col":"",children:M.map(oe=>Hr(oe,v,z))})]}),U]})}var dt=V(Ae(),1);var Rt=V(W(),1);function mc(){let e=Et.find(n=>n.variable==="--tcrn-shell-pins-max"),t=e?Number(e.value):Number.NaN;if(!Number.isInteger(t)||t<1)throw new Error("ShellPins: --tcrn-shell-pins-max is not a whole count in @tcrn/ui-tokens");return t}function i1(){let e=Et.find(n=>n.variable==="--tcrn-shell-chevron"),t=e&&/^\d+(?:\.\d+)?px$/.test(e.value)?Number.parseFloat(e.value):Number.NaN;if(!Number.isFinite(t))throw new Error("ShellPins: --tcrn-shell-chevron is missing from @tcrn/ui-tokens or is not a pixel length.");return t}var Ov=i1();var o1=4;function Hv(e,t,n){let r=e.indexOf(t);if(r<0)return null;let a=e.filter(i=>i!==t),l=Math.max(0,Math.min(Math.trunc(n),a.length));return l===r?null:[...a.slice(0,l),t,...a.slice(l)]}function Pv(e){return e?Array.from(e.children).filter(t=>t.hasAttribute("data-pin")):[]}function Bv(e){return e.ownerDocument.defaultView?.getComputedStyle(e).direction==="rtl"}function c1(e,t,n){if(!e)return 0;let r=Bv(e);return Pv(e).filter(a=>a.getAttribute("data-pin")!==t).filter(a=>{let l=a.getBoundingClientRect(),i=l.left+l.width/2;return r?n<i:n>i}).length}function gc({items:e,selectedId:t=null,openId:n=null,onOpenChange:r,menuIdOf:a,locale:l,landmarkLabel:i,onPinsReorder:o,align:c="start",className:s,onPointerDown:f,onKeyDown:h,onClickCapture:u,onDragStart:p,...b}){let y=(0,dt.useId)(),L=(0,dt.useRef)(null),[m,d]=(0,dt.useState)(null),[g,v]=(0,dt.useState)(null),x=(0,dt.useRef)(null),w=(0,dt.useRef)(null),S=(0,dt.useRef)(!1),k=(0,dt.useRef)(null),D=JSON.stringify(e.map(B=>B.id)),E=o!==void 0;(0,dt.useEffect)(()=>{w.current?.(),x.current=null,v(null),d(null),S.current=!1},[D,E]),(0,dt.useEffect)(()=>{let B=k.current;if(B===null)return;k.current=null;let re=Pv(L.current).find(ae=>ae.getAttribute("data-pin")===B)?.querySelector(".tcrn-shell-pins__item");re&&re.ownerDocument.activeElement!==re&&re.focus()}),(0,dt.useEffect)(()=>()=>w.current?.(),[]);let I=Dn(l),j=It(l),X=gi(l);if(e.length===0)return null;let ve=mc(),H=e.slice(0,ve).map(B=>B.id),C=e.slice(ve).map(B=>B.id),M=new Map(e.map(B=>[B.id,B])),N=m??H,z=i?.trim(),U=c==="end"?j.backofficePinnedItems??X.backofficePinnedItems??j.pinnedItems:j.pinnedItems,$=I?.copy.chrome.navItemUnavailable??j.navItemUnavailable??X.navItemUnavailable??"",xe=j.opensInNewWindow??X.opensInNewWindow??"",oe=B=>{let q=L.current,re=B?.closest,ae=typeof re=="function"?re.call(B,"[data-pin]"):null,Re=ae?.getAttribute("data-pin");return q&&ae&&Re&&ae.parentElement===q?{id:Re,nav:q}:null},Se=B=>{if(f?.(B),!o||B.defaultPrevented||B.button!==0||B.isPrimary===!1||x.current)return;let q=oe(B.target);if(!q)return;let re=q.nav.ownerDocument,ae=o;x.current={id:q.id,pointerId:B.pointerId,startX:B.clientX,startY:B.clientY,moved:!1,start:N,order:N};let Re=Ue=>{let le=x.current;return le!==null&&(le.pointerId===void 0||Ue.pointerId===void 0||Ue.pointerId===le.pointerId)},$e=Ue=>{let le=x.current;if(!le||!Re(Ue))return;if(!le.moved){if(Math.hypot(Ue.clientX-le.startX,Ue.clientY-le.startY)<o1)return;le.moved=!0,v(le.id)}let Jt=Hv(le.order,le.id,c1(L.current,le.id,Ue.clientX));Jt&&(le.order=Jt,d(Jt))},it=Ue=>{let le=x.current;!le||!Re(Ue)||(w.current?.(),x.current=null,v(null),d(null),le.moved&&(Ue.type==="pointerup"&&(S.current=!0,re.defaultView?.setTimeout(()=>{S.current=!1},0)),!(Ue.type!=="pointerup"||le.order.join(`
`)===le.start.join(`
`))&&(k.current=le.id,ae([...le.order,...C]))))};re.addEventListener("pointermove",$e),re.addEventListener("pointerup",it),re.addEventListener("pointercancel",it),w.current=()=>{re.removeEventListener("pointermove",$e),re.removeEventListener("pointerup",it),re.removeEventListener("pointercancel",it),w.current=null}},be=B=>{if(h?.(B),!o||B.defaultPrevented||!B.altKey||B.ctrlKey||B.metaKey||B.shiftKey||B.key!=="ArrowLeft"&&B.key!=="ArrowRight")return;let q=oe(B.target);if(!q)return;B.preventDefault();let re=B.key==="ArrowRight"!==Bv(q.nav)?1:-1,ae=Hv(N,q.id,N.indexOf(q.id)+re);ae&&(k.current=q.id,o([...ae,...C]))},qe=B=>{u?.(B),S.current&&(S.current=!1,B.preventDefault(),B.stopPropagation())},Pe=B=>{p?.(B),E&&B.preventDefault()};return(0,Rt.jsx)("nav",{...b,ref:L,className:O("tcrn-shell-pins",c==="end"&&"tcrn-shell-pins--end",s),"aria-label":b["aria-label"]??(z?j.landmarkOf(z,U):U),"data-pins":"","data-pins-align":c==="end"?"end":void 0,onPointerDown:Se,onKeyDown:be,onClickCapture:qe,onDragStart:Pe,children:N.map(B=>{let q=M.get(B);if(!q)return null;let re=H.indexOf(B),ae=!!q.disabled,Re=ae?q.disabledReason?.trim()||$:void 0,$e=Re?`${y}-dis-${re}`:void 0,it=!!q.external&&!q.hasMenu,Ue=it&&xe?`${y}-ext-${re}`:void 0,le=He($e,Ue),Jt=!ae&&q.id===t,Wt=E?{"aria-keyshortcuts":"Alt+ArrowLeft Alt+ArrowRight","data-pin-movable":"","data-pin-dragging":q.id===g?"":void 0}:{},ze=(0,Rt.jsx)("span",{className:"tcrn-shell-pins__label",title:q.label,children:q.label});if(!q.hasMenu)return(0,Rt.jsx)("span",{className:"tcrn-shell-pins__pin","data-pin":q.id,children:(0,Rt.jsxs)("a",{className:"tcrn-shell-pins__item",href:ae?void 0:q.href,target:!ae&&it?"_blank":void 0,rel:!ae&&it?"noopener noreferrer":void 0,"aria-current":Jt?"page":void 0,"aria-disabled":ae?"true":void 0,"aria-describedby":le,"data-external":it?"true":void 0,"data-disabled-reason":Re,title:Re,onClick:ae?On=>On.preventDefault():void 0,...Wt,children:[ze,it?(0,Rt.jsx)(ee,{name:"external-link",size:Ov,className:"tcrn-shell-pins__external"}):null,$e?(0,Rt.jsx)("span",{id:$e,className:"tcrn-sr-only",children:Re}):null,Ue?(0,Rt.jsx)("span",{id:Ue,className:"tcrn-sr-only",children:xe}):null]})},q.id);let xt=!ae&&q.id===n;return(0,Rt.jsx)("span",{className:"tcrn-shell-pins__pin","data-pin":q.id,children:(0,Rt.jsxs)("button",{type:"button",className:"tcrn-shell-pins__item","aria-haspopup":"dialog","aria-expanded":xt,"aria-controls":a?a(q.id):`${y}-menu-${re}`,"aria-current":Jt?"true":void 0,"aria-disabled":ae?"true":void 0,"aria-describedby":le,"data-open-pin":xt?"":void 0,"data-disabled-reason":Re,title:Re,...Wt,onClick:On=>{if(ae){On.preventDefault();return}r?.(xt?null:q.id)},children:[ze,(0,Rt.jsx)(ee,{name:"chevron-down",size:Ov,className:"tcrn-shell-pins__chevron"}),$e?(0,Rt.jsx)("span",{id:$e,className:"tcrn-sr-only",children:Re}):null]})},q.id)})})}var Vv=`.tcrn-heading--1,.tcrn-heading--2,.tcrn-heading--3{margin:0;font-family:var(--tcrn-type-family-heading);font-weight:400;color:var(--tcrn-color-ink);letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tcrn-heading--1{font-size:36px;line-height:40px}
.tcrn-heading--2{font-size:26px;line-height:30px;letter-spacing:-.005em}
.tcrn-heading--3{font-size:20px;line-height:26px;letter-spacing:0}
.tcrn-heading--4{margin:0;font-family:var(--tcrn-type-family-ui);font-size:13px;line-height:20px;font-weight:600;color:var(--tcrn-color-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tcrn-text{margin:0;font-size:13px;line-height:20px;color:var(--tcrn-color-ink-2)}
.tcrn-text.tcrn-text--strong{color:var(--tcrn-color-ink);font-weight:600}
.tcrn-text.tcrn-text--reading{font-size:14px;line-height:22px}
.tcrn-text.tcrn-text--meta{font-size:12px;line-height:16px;color:var(--tcrn-color-ink-3)}
.tcrn-text.tcrn-text--caption{font-size:11px;line-height:16px;color:var(--tcrn-color-ink-3)}
.tcrn-text.tcrn-text--numeral{margin:0;font-family:var(--tcrn-type-family-heading);font-weight:300;font-size:26px;line-height:30px;letter-spacing:-.01em;color:var(--tcrn-color-ink);font-variant-numeric:tabular-nums lining-nums;display:inline-flex;align-items:baseline;gap:5px;white-space:nowrap}
.tcrn-text.tcrn-text--numeral small{font-family:var(--tcrn-type-family-ui);font-size:11px;line-height:16px;letter-spacing:.06em;color:var(--tcrn-color-ink-3);font-weight:500}
.tcrn-text.tcrn-text--numeral.tcrn-text--numeral-inline{font-size:16px;line-height:20px;font-weight:400;letter-spacing:0}
.tcrn-text.tcrn-text--numeral.tcrn-text--numeral-large{font-size:44px;line-height:48px}
.tcrn-text.tcrn-text--caps{margin:0;font-family:var(--tcrn-type-family-ui);font-size:11px;line-height:16px;letter-spacing:.14em;text-transform:uppercase;color:var(--tcrn-color-ink-3);font-weight:500;white-space:nowrap}
.tcrn-text.tcrn-text--caps b{font-family:var(--tcrn-type-family-mono);color:var(--tcrn-color-ink);font-weight:500;margin-right:8px;letter-spacing:.04em}
.tcrn-text--mono{font-family:var(--tcrn-type-family-mono);font-size:11.5px;line-height:16px;color:var(--tcrn-color-ink-2)}
.tcrn-link{color:var(--tcrn-color-acc);text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:2px;text-decoration-color:var(--tcrn-color-acc-ul);border-radius:2px}
.tcrn-link:hover,.tcrn-link.is-hover{color:var(--tcrn-color-acc-2);text-decoration-color:var(--tcrn-color-acc-2)}
.tcrn-link:focus-visible,.tcrn-link.is-focus{outline:none;box-shadow:var(--tcrn-focus-ring)}
mark.tcrn-highlight__mark{background:var(--tcrn-color-acc-bg);color:inherit;font:inherit;letter-spacing:inherit;padding:0;margin:0;border-radius:2px;box-shadow:0 0 0 2px var(--tcrn-color-acc-bg);box-decoration-break:clone;-webkit-box-decoration-break:clone}`;var qv=`
/* The icon base class (Icon board, section E). It moved here from the docs layer, which
   now keeps only sample layout (docs/style-scale.md). An icon is an inline-block that
   neither grows nor shrinks in a flex row and sits on the middle of the text line around
   it, as the board draws it; containers that centre their icon (buttons, nav items,
   inputs) do so themselves. The size is the svg width and height: sm 14, md 16 or lg 20
   from the icon size tokens, or a number. The roster line is restated so that a page
   rule aimed at svg cannot fill, thin or recolour an icon: no fill, the current text
   colour, one stroke width at every size, round caps and joins. vector-effect is not
   inherited, so it is set on the shapes. */
.tcrn-icon {
  display: inline-block;
  flex: none;
  color: currentColor;
  fill: none;
  stroke: currentColor;
  stroke-width: ${1.25};
  stroke-linecap: round;
  stroke-linejoin: round;
  vertical-align: middle;
}
.tcrn-icon > * {
  vector-effect: non-scaling-stroke;
}
/* Markup written without size attributes takes the md step rather than the 300 by 150
   default of a replaced element. Zero specificity, so a host rule still wins. */
:where(.tcrn-icon:not([width])) {
  inline-size: var(--tcrn-icon-size-md);
}
:where(.tcrn-icon:not([height])) {
  block-size: var(--tcrn-icon-size-md);
}
/* loader-circle turns on the loading loop token, motion.loading.loop (900ms linear). A
   loop needs visible status copy beside it; published 03 C retains the 900ms linear loop under reduced motion. */
.tcrn-icon[data-icon-name="loader-circle"] {
  transform-origin: 50% 50%;
  animation: tcrn-icon-spin var(--tcrn-motion-loading-loop) infinite;
}
@keyframes tcrn-icon-spin {
  to {
    transform: rotate(360deg);
  }
}
/* ClipboardCopyButton renders one icon for each settled state and shows the one its state
   names: copy while idle, check once copied, alert-triangle when the copy failed, info
   where the browser cannot copy. While it copies, the loader stands in their place and
   none of them shows. The static bridge only switches data-clipboard-copy-state, so the
   static button shows the same icon. The box is the loader's (13, or 15 on a large
   button, as in the Actions board), so the label does not move when the icon changes. */
.tcrn-icon[data-clipboard-state-icon] {
  display: none;
  inline-size: 13px;
  block-size: 13px;
}
.tcrn-button--lg > .tcrn-icon[data-clipboard-state-icon] {
  inline-size: 15px;
  block-size: 15px;
}
[data-clipboard-copy-state="idle"] > .tcrn-icon[data-clipboard-state-icon="idle"],
[data-clipboard-copy-state="copied"] > .tcrn-icon[data-clipboard-state-icon="copied"],
[data-clipboard-copy-state="failed"] > .tcrn-icon[data-clipboard-state-icon="failed"],
[data-clipboard-copy-state="unsupported"] > .tcrn-icon[data-clipboard-state-icon="unsupported"] {
  display: inline-block;
}`;var Ad={};ap(Ad,{actionsCss01:()=>s1,actionsCss02:()=>u1,actionsCss03:()=>d1,actionsCss04:()=>p1,actionsCss05:()=>f1,actionsCss06:()=>h1,actionsCss07:()=>m1,actionsCss08:()=>g1});var Uv=`.tcrn-button,.tcrn-link-button{--tcrn-pair-fill:var(--tcrn-pair-fill-d);--tcrn-pair-ink:var(--tcrn-pair-ink-d);--tcrn-pair-edge:var(--tcrn-pair-edge-d);--tcrn-pair-weight:500}
.tcrn-button.tcrn-button--primary{--tcrn-pair-fill-d:var(--tcrn-color-acc);--tcrn-pair-ink-d:var(--tcrn-color-on-acc);--tcrn-pair-edge-d:0 0 #0000;--tcrn-pair-fill-h:var(--tcrn-color-acc-2);--tcrn-pair-ink-h:var(--tcrn-color-on-acc);--tcrn-pair-edge-h:var(--tcrn-pair-edge-d);--tcrn-pair-fill-a:var(--tcrn-color-acc-3);--tcrn-pair-ink-a:var(--tcrn-color-on-acc);--tcrn-pair-edge-a:var(--tcrn-pair-edge-d);--tcrn-pair-fill-x:var(--tcrn-color-dis);--tcrn-pair-ink-x:var(--tcrn-color-ink-3);--tcrn-pair-edge-x:var(--tcrn-pair-edge-d);--tcrn-pair-fill-s:var(--tcrn-color-acc-3);--tcrn-pair-ink-s:var(--tcrn-color-on-acc);--tcrn-pair-edge-s:var(--tcrn-pair-edge-d);--tcrn-pair-fill-f:var(--tcrn-color-acc);--tcrn-pair-fill-l:var(--tcrn-color-acc);--tcrn-pair-ink-f:var(--tcrn-color-on-acc);--tcrn-pair-ink-l:var(--tcrn-color-on-acc);--tcrn-pair-edge-f:var(--tcrn-focus-ring),0 0 #0000;--tcrn-pair-edge-l:0 0 #0000}
.tcrn-button.tcrn-button--secondary{--tcrn-pair-fill-d:var(--tcrn-color-panel);--tcrn-pair-ink-d:var(--tcrn-color-ink);--tcrn-pair-edge-d:0 1px 1px rgba(22,21,15,.04),0 0 0 1px var(--tcrn-color-line-ctl);--tcrn-pair-fill-h:var(--tcrn-color-panel-2);--tcrn-pair-ink-h:var(--tcrn-color-ink);--tcrn-pair-edge-h:var(--tcrn-pair-edge-d);--tcrn-pair-fill-a:var(--tcrn-color-bg-2);--tcrn-pair-ink-a:var(--tcrn-color-ink);--tcrn-pair-edge-a:var(--tcrn-pair-edge-d);--tcrn-pair-fill-x:var(--tcrn-color-dis);--tcrn-pair-ink-x:var(--tcrn-color-ink-3);--tcrn-pair-edge-x:0 0 0 1px var(--tcrn-color-line-2);--tcrn-pair-fill-s:var(--tcrn-color-wash);--tcrn-pair-ink-s:var(--tcrn-color-ink);--tcrn-pair-edge-s:var(--tcrn-pair-edge-d);--tcrn-pair-fill-f:var(--tcrn-color-panel);--tcrn-pair-fill-l:var(--tcrn-color-panel);--tcrn-pair-ink-f:var(--tcrn-color-ink);--tcrn-pair-ink-l:var(--tcrn-color-ink);--tcrn-pair-edge-f:var(--tcrn-focus-ring),0 1px 1px rgba(22,21,15,.04),0 0 0 1px var(--tcrn-color-line-ctl);--tcrn-pair-edge-l:0 1px 1px rgba(22,21,15,.04),0 0 0 1px var(--tcrn-color-line-ctl)}
.tcrn-button.tcrn-button--quiet{--tcrn-pair-fill-d:#0000;--tcrn-pair-ink-d:var(--tcrn-color-ink-2);--tcrn-pair-edge-d:0 0 #0000;--tcrn-pair-fill-h:var(--tcrn-color-hover);--tcrn-pair-ink-h:var(--tcrn-color-ink);--tcrn-pair-edge-h:var(--tcrn-pair-edge-d);--tcrn-pair-fill-a:var(--tcrn-color-wash);--tcrn-pair-ink-a:var(--tcrn-color-ink);--tcrn-pair-edge-a:var(--tcrn-pair-edge-d);--tcrn-pair-fill-x:#0000;--tcrn-pair-ink-x:var(--tcrn-color-ink-3);--tcrn-pair-edge-x:var(--tcrn-pair-edge-d);--tcrn-pair-fill-s:var(--tcrn-color-wash);--tcrn-pair-ink-s:var(--tcrn-color-ink);--tcrn-pair-edge-s:var(--tcrn-pair-edge-d);--tcrn-pair-fill-f:#0000;--tcrn-pair-fill-l:#0000;--tcrn-pair-ink-f:var(--tcrn-color-ink-2);--tcrn-pair-ink-l:var(--tcrn-color-ink-2);--tcrn-pair-edge-f:var(--tcrn-focus-ring),0 0 #0000;--tcrn-pair-edge-l:0 0 #0000}
.tcrn-button.tcrn-button--danger{--tcrn-pair-fill-d:var(--tcrn-color-panel);--tcrn-pair-ink-d:var(--tcrn-color-red);--tcrn-pair-edge-d:0 1px 1px rgba(22,21,15,.04),0 0 0 1px var(--tcrn-color-line-ctl);--tcrn-pair-fill-h:var(--tcrn-color-red-bg);--tcrn-pair-ink-h:var(--tcrn-color-red);--tcrn-pair-edge-h:var(--tcrn-pair-edge-d);--tcrn-pair-fill-a:var(--tcrn-color-red-bg-2);--tcrn-pair-ink-a:var(--tcrn-color-red);--tcrn-pair-edge-a:var(--tcrn-pair-edge-d);--tcrn-pair-fill-x:var(--tcrn-color-dis);--tcrn-pair-ink-x:var(--tcrn-color-ink-3);--tcrn-pair-edge-x:0 0 0 1px var(--tcrn-color-line-2);--tcrn-pair-fill-s:var(--tcrn-color-red-bg);--tcrn-pair-ink-s:var(--tcrn-color-red);--tcrn-pair-edge-s:var(--tcrn-pair-edge-d);--tcrn-pair-fill-f:var(--tcrn-color-panel);--tcrn-pair-fill-l:var(--tcrn-color-panel);--tcrn-pair-ink-f:var(--tcrn-color-red);--tcrn-pair-ink-l:var(--tcrn-color-red);--tcrn-pair-edge-f:var(--tcrn-focus-ring),0 1px 1px rgba(22,21,15,.04),0 0 0 1px var(--tcrn-color-line-ctl);--tcrn-pair-edge-l:0 1px 1px rgba(22,21,15,.04),0 0 0 1px var(--tcrn-color-line-ctl)}
.tcrn-link-button.tcrn-link-button--primary{--tcrn-pair-fill-d:var(--tcrn-color-acc);--tcrn-pair-ink-d:var(--tcrn-color-on-acc);--tcrn-pair-edge-d:0 0 #0000;--tcrn-pair-fill-h:var(--tcrn-color-acc-2);--tcrn-pair-ink-h:var(--tcrn-color-on-acc);--tcrn-pair-edge-h:var(--tcrn-pair-edge-d);--tcrn-pair-fill-a:var(--tcrn-color-acc-3);--tcrn-pair-ink-a:var(--tcrn-color-on-acc);--tcrn-pair-edge-a:var(--tcrn-pair-edge-d);--tcrn-pair-fill-x:var(--tcrn-color-dis);--tcrn-pair-ink-x:var(--tcrn-color-ink-3);--tcrn-pair-edge-x:var(--tcrn-pair-edge-d);--tcrn-pair-fill-s:var(--tcrn-color-acc-3);--tcrn-pair-ink-s:var(--tcrn-color-on-acc);--tcrn-pair-edge-s:var(--tcrn-pair-edge-d);--tcrn-pair-fill-f:var(--tcrn-color-acc);--tcrn-pair-fill-l:var(--tcrn-color-acc);--tcrn-pair-ink-f:var(--tcrn-color-on-acc);--tcrn-pair-ink-l:var(--tcrn-color-on-acc);--tcrn-pair-edge-f:var(--tcrn-focus-ring),0 0 #0000;--tcrn-pair-edge-l:0 0 #0000}
.tcrn-link-button.tcrn-link-button--secondary{--tcrn-pair-fill-d:var(--tcrn-color-panel);--tcrn-pair-ink-d:var(--tcrn-color-ink);--tcrn-pair-edge-d:0 1px 1px rgba(22,21,15,.04),0 0 0 1px var(--tcrn-color-line-ctl);--tcrn-pair-fill-h:var(--tcrn-color-panel-2);--tcrn-pair-ink-h:var(--tcrn-color-ink);--tcrn-pair-edge-h:var(--tcrn-pair-edge-d);--tcrn-pair-fill-a:var(--tcrn-color-bg-2);--tcrn-pair-ink-a:var(--tcrn-color-ink);--tcrn-pair-edge-a:var(--tcrn-pair-edge-d);--tcrn-pair-fill-x:var(--tcrn-color-dis);--tcrn-pair-ink-x:var(--tcrn-color-ink-3);--tcrn-pair-edge-x:0 0 0 1px var(--tcrn-color-line-2);--tcrn-pair-fill-s:var(--tcrn-color-wash);--tcrn-pair-ink-s:var(--tcrn-color-ink);--tcrn-pair-edge-s:var(--tcrn-pair-edge-d);--tcrn-pair-fill-f:var(--tcrn-color-panel);--tcrn-pair-fill-l:var(--tcrn-color-panel);--tcrn-pair-ink-f:var(--tcrn-color-ink);--tcrn-pair-ink-l:var(--tcrn-color-ink);--tcrn-pair-edge-f:var(--tcrn-focus-ring),0 1px 1px rgba(22,21,15,.04),0 0 0 1px var(--tcrn-color-line-ctl);--tcrn-pair-edge-l:0 1px 1px rgba(22,21,15,.04),0 0 0 1px var(--tcrn-color-line-ctl)}
.tcrn-link-button.tcrn-link-button--quiet{--tcrn-pair-fill-d:#0000;--tcrn-pair-ink-d:var(--tcrn-color-ink-2);--tcrn-pair-edge-d:0 0 #0000;--tcrn-pair-fill-h:var(--tcrn-color-hover);--tcrn-pair-ink-h:var(--tcrn-color-ink);--tcrn-pair-edge-h:var(--tcrn-pair-edge-d);--tcrn-pair-fill-a:var(--tcrn-color-wash);--tcrn-pair-ink-a:var(--tcrn-color-ink);--tcrn-pair-edge-a:var(--tcrn-pair-edge-d);--tcrn-pair-fill-x:#0000;--tcrn-pair-ink-x:var(--tcrn-color-ink-3);--tcrn-pair-edge-x:var(--tcrn-pair-edge-d);--tcrn-pair-fill-s:var(--tcrn-color-wash);--tcrn-pair-ink-s:var(--tcrn-color-ink);--tcrn-pair-edge-s:var(--tcrn-pair-edge-d);--tcrn-pair-fill-f:#0000;--tcrn-pair-fill-l:#0000;--tcrn-pair-ink-f:var(--tcrn-color-ink-2);--tcrn-pair-ink-l:var(--tcrn-color-ink-2);--tcrn-pair-edge-f:var(--tcrn-focus-ring),0 0 #0000;--tcrn-pair-edge-l:0 0 #0000}
.tcrn-button:where(:hover,[data-tcrn-preview-state="hover"]),.tcrn-link-button:where(:hover,[data-tcrn-preview-state="hover"]){--tcrn-pair-fill:var(--tcrn-pair-fill-h);--tcrn-pair-ink:var(--tcrn-pair-ink-h);--tcrn-pair-edge:var(--tcrn-pair-edge-h)}
.tcrn-button:where(:active,[data-tcrn-preview-state="active"]),.tcrn-link-button:where(:active,[data-tcrn-preview-state="active"]){--tcrn-pair-fill:var(--tcrn-pair-fill-a);--tcrn-pair-ink:var(--tcrn-pair-ink-a);--tcrn-pair-edge:var(--tcrn-pair-edge-a)}
.tcrn-button:where(:focus-visible,[data-tcrn-preview-state="focus"]),.tcrn-link-button:where(:focus-visible,[data-tcrn-preview-state="focus"]){--tcrn-pair-edge:var(--tcrn-pair-edge-f)}
.tcrn-button:where([aria-pressed="true"]),.tcrn-link-button:where([aria-pressed="true"]){--tcrn-pair-fill:var(--tcrn-pair-fill-s);--tcrn-pair-ink:var(--tcrn-pair-ink-s);--tcrn-pair-edge:var(--tcrn-pair-edge-s);--tcrn-pair-weight:600}
.tcrn-button:where(:disabled,[aria-disabled="true"]),.tcrn-link-button:where(:disabled,[aria-disabled="true"]){--tcrn-pair-fill:var(--tcrn-pair-fill-x);--tcrn-pair-ink:var(--tcrn-pair-ink-x);--tcrn-pair-edge:var(--tcrn-pair-edge-x)}
.tcrn-button:where([aria-busy="true"]),.tcrn-link-button:where([aria-busy="true"]){--tcrn-pair-fill:var(--tcrn-pair-fill-l);--tcrn-pair-ink:var(--tcrn-pair-ink-l);--tcrn-pair-edge:var(--tcrn-pair-edge-l)}`;var s1=`
.tcrn-button {
  font: inherit;
}`,u1=`
/* Geometry is token by token (sm 28, md 32, lg 40, radius 8). A press neither moves nor
   scales the button: the switch to the active pair is the whole answer, the same under a
   finger as under a pointer. */
.tcrn-button,
.tcrn-link-button {
  position: relative;
  box-sizing: border-box;
  display: inline-flex;
  flex: 0 0 auto;
  inline-size: fit-content;
  min-inline-size: 0;
  align-items: center;
  justify-content: center;
  gap: var(--tcrn-space-1h);
  max-inline-size: 100%;
  block-size: var(--tcrn-control-height-md);
  padding: 0 var(--tcrn-control-padding-md);
  border: 0;
  border-radius: var(--tcrn-radius-control);
  background: var(--tcrn-pair-fill);
  color: var(--tcrn-pair-ink);
  box-shadow: var(--tcrn-pair-edge);
  font-family: var(--tcrn-type-family-ui);
  font-size: var(--tcrn-type-size-control);
  font-weight: var(--tcrn-pair-weight);
  line-height: 1;
  white-space: nowrap;
  text-decoration: none;
  cursor: pointer;
  transition:
    background-color var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease),
    color var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease),
    box-shadow var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease);
}
.tcrn-button--sm,
.tcrn-link-button--sm {
  block-size: var(--tcrn-control-height-sm);
  padding: 0 var(--tcrn-control-padding-sm);
  font-size: var(--tcrn-type-size-control-sm);
}
.tcrn-button--md,
.tcrn-link-button--md {
  block-size: var(--tcrn-control-height-md);
  padding: 0 var(--tcrn-control-padding-md);
  font-size: var(--tcrn-type-size-control);
}
.tcrn-button--lg,
.tcrn-link-button--lg {
  block-size: var(--tcrn-control-height-lg);
  padding: 0 var(--tcrn-control-padding-lg);
  font-size: var(--tcrn-type-size-control-lg);
}
/* One line, cut with an ellipsis; the component repeats the text in title. The label keeps
   a normal line height so the cut never clips ascenders or descenders. */
.tcrn-button__label {
  min-inline-size: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: normal;
}
.tcrn-button__spinner {
  flex: 0 0 auto;
  inline-size: 13px;
  block-size: 13px;
  animation: tcrn-button-spin var(--tcrn-motion-duration-loop) linear infinite;
}
.tcrn-button--lg .tcrn-button__spinner {
  inline-size: 15px;
  block-size: 15px;
}
@keyframes tcrn-button-spin {
  to {
    transform: rotate(360deg);
  }
}`,d1=Uv+`
/* What the disabled and busy states do besides switching the pair. */
.tcrn-button:where(:disabled,[aria-disabled="true"]),
.tcrn-link-button:where([aria-disabled="true"]) {
  cursor: not-allowed;
}
.tcrn-button:where([aria-busy="true"]),
.tcrn-link-button:where([aria-busy="true"]) {
  pointer-events: none;
}
.tcrn-button:where(:not([aria-busy="true"])) > .tcrn-button__spinner {
  display: none;
}
/* The focus ring is part of the edge pair, and forced colours paint no box-shadow. The
   transparent outline is invisible everywhere else; in forced colours the system recolours
   it, so the focused button still shows a ring there. */
.tcrn-button:focus-visible,
.tcrn-link-button:focus-visible {
  outline: 2px solid transparent;
  outline-offset: 2px;
}
/* ClipboardCopyButton says how the copy went with the ink alone: copied ok, failed bad,
   unsupported ink-3. Fill and edge stay the variant's, so the face does not change. The ink
   is given for default, hover, active and focus alike, because the pointer is still over the
   button, and focus is back on it, when the result arrives. */
.tcrn-button[data-clipboard-copy-state="copied"] {
  --tcrn-pair-ink-d: var(--tcrn-color-ok);
  --tcrn-pair-ink-h: var(--tcrn-color-ok);
  --tcrn-pair-ink-a: var(--tcrn-color-ok);
  --tcrn-pair-ink-f: var(--tcrn-color-ok);
}
.tcrn-button[data-clipboard-copy-state="failed"] {
  --tcrn-pair-ink-d: var(--tcrn-color-bad);
  --tcrn-pair-ink-h: var(--tcrn-color-bad);
  --tcrn-pair-ink-a: var(--tcrn-color-bad);
  --tcrn-pair-ink-f: var(--tcrn-color-bad);
}
.tcrn-button[data-clipboard-copy-state="unsupported"] {
  --tcrn-pair-ink-d: var(--tcrn-color-ink-3);
  --tcrn-pair-ink-h: var(--tcrn-color-ink-3);
  --tcrn-pair-ink-a: var(--tcrn-color-ink-3);
  --tcrn-pair-ink-f: var(--tcrn-color-ink-3);
}
/* ButtonGroup: attached buttons share one outline, drawn by the group; the members drop
   their own edges, square their inner corners and sit 1px apart beside a 1px separator.
   The group isolates its stacking, so the focused member, raised by one, draws its whole
   ring above its neighbours; nothing here clips (no overflow), so the ring is never cut.
   The member rules sit after the generated variant declarations they override, at the
   same (0,2,0). */
.tcrn-button-group {
  display: inline-flex;
  flex: 0 0 auto;
  inline-size: fit-content;
  min-inline-size: 0;
  align-items: stretch;
  max-inline-size: 100%;
  border-radius: var(--tcrn-radius-control);
  box-shadow: 0 1px 1px rgba(22, 21, 15, 0.04), 0 0 0 1px var(--tcrn-color-line-ctl);
  isolation: isolate;
}
.tcrn-button-group--quiet {
  box-shadow: none;
}
.tcrn-button-group__separator {
  flex: 0 0 auto;
  inline-size: 1px;
  background: var(--tcrn-color-line-ctl);
}
.tcrn-button-group--quiet > .tcrn-button-group__separator {
  background: var(--tcrn-color-line-2);
}
.tcrn-button-group > .tcrn-button {
  flex: 0 1 auto;
  min-inline-size: 0;
  --tcrn-pair-edge-d: 0 0 #0000;
  --tcrn-pair-edge-h: 0 0 #0000;
  --tcrn-pair-edge-a: 0 0 #0000;
  --tcrn-pair-edge-f: var(--tcrn-focus-ring);
  --tcrn-pair-edge-x: 0 0 #0000;
  --tcrn-pair-edge-l: 0 0 #0000;
  --tcrn-pair-edge-s: 0 0 #0000;
  margin-inline-start: 1px;
  border-radius: 0;
}
.tcrn-button-group > .tcrn-button:first-child {
  margin-inline-start: 0;
  border-start-start-radius: var(--tcrn-radius-control);
  border-end-start-radius: var(--tcrn-radius-control);
}
.tcrn-button-group > .tcrn-button:last-child {
  border-start-end-radius: var(--tcrn-radius-control);
  border-end-end-radius: var(--tcrn-radius-control);
}
:where(.tcrn-button-group) > .tcrn-button:where(:focus-visible,[data-tcrn-preview-state="focus"]) {
  z-index: 1;
}`,p1=`
.tcrn-icon-button:where(:not(.tcrn-icon-button--labelled)) {
  inline-size: var(--tcrn-control-height-md);
  padding: 0;
}
.tcrn-icon-button.tcrn-button--sm:where(:not(.tcrn-icon-button--labelled)) {
  inline-size: var(--tcrn-control-height-sm);
}
.tcrn-icon-button.tcrn-button--lg:where(:not(.tcrn-icon-button--labelled)) {
  inline-size: var(--tcrn-control-height-lg);
}`,f1=`
.tcrn-icon-button__label {
  position: absolute;
  inline-size: 1px;
  block-size: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}`,h1=`
.tcrn-button:where(:active,[data-tcrn-preview-state="active"]),.tcrn-link-button:where(:active,[data-tcrn-preview-state="active"]){transition-duration:var(--tcrn-motion-duration-press)}
.tcrn-icon-button--labelled{inline-size:fit-content}
.tcrn-icon-button--labelled .tcrn-icon-button__label{position:static;inline-size:auto;min-inline-size:0;block-size:auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;clip-path:none}
`,m1="",g1="";var Pd={};ap(Pd,{inputsCss02:()=>v1,inputsCss05:()=>b1,inputsCss06:()=>y1,inputsCss08:()=>x1,inputsCss09:()=>w1,inputsCss10:()=>k1,inputsCss11:()=>_1,inputsCss13:()=>S1,inputsSizesCss:()=>T1,inputsSmallSwitchCss:()=>N1});var Dd=`.tcrn-input,.tcrn-select{--tcrn-pair-fill:var(--tcrn-pair-fill-d);--tcrn-pair-ink:var(--tcrn-pair-ink-d);--tcrn-pair-edge:var(--tcrn-pair-edge-d);--tcrn-pair-fill-d:var(--tcrn-color-panel);--tcrn-pair-ink-d:var(--tcrn-color-ink);--tcrn-pair-edge-d:inset 0 0 0 1px var(--tcrn-color-line-ctl);--tcrn-pair-fill-h:var(--tcrn-color-panel);--tcrn-pair-ink-h:var(--tcrn-color-ink);--tcrn-pair-edge-h:inset 0 0 0 1px var(--tcrn-color-ink-2);--tcrn-pair-fill-f:var(--tcrn-color-panel);--tcrn-pair-ink-f:var(--tcrn-color-ink);--tcrn-pair-edge-f:inset 0 0 0 1px var(--tcrn-color-acc),var(--tcrn-focus-ring);--tcrn-pair-fill-x:var(--tcrn-color-dis);--tcrn-pair-ink-x:var(--tcrn-color-ink-3);--tcrn-pair-edge-x:inset 0 0 0 1px var(--tcrn-color-line-2);--tcrn-pair-fill-r:var(--tcrn-color-panel-2);--tcrn-pair-ink-r:var(--tcrn-color-ink);--tcrn-pair-edge-r:inset 0 0 0 1px var(--tcrn-color-line-2);--tcrn-pair-fill-e:var(--tcrn-color-panel);--tcrn-pair-ink-e:var(--tcrn-color-ink);--tcrn-pair-edge-e:inset 0 0 0 1px var(--tcrn-color-bad);--tcrn-pair-edge-ef:inset 0 0 0 1px var(--tcrn-color-bad),0 0 0 2px var(--tcrn-color-surface),0 0 0 4px var(--tcrn-color-bad)}
.tcrn-input.tcrn-search-input__control{--tcrn-pair-fill-d:var(--tcrn-color-wash);--tcrn-pair-edge-d:0 0 #0000;--tcrn-pair-fill-h:var(--tcrn-color-wash);--tcrn-pair-edge-h:inset 0 0 0 1px var(--tcrn-color-line-2);--tcrn-pair-fill-f:var(--tcrn-color-panel)}
.tcrn-input:where(:hover,[data-tcrn-preview-state="hover"]),.tcrn-select:where(:hover,[data-tcrn-preview-state="hover"]){--tcrn-pair-fill:var(--tcrn-pair-fill-h);--tcrn-pair-ink:var(--tcrn-pair-ink-h);--tcrn-pair-edge:var(--tcrn-pair-edge-h)}
.tcrn-input:where(:focus-visible,[data-tcrn-preview-state="focus"]),.tcrn-select:where(:focus-visible,[data-tcrn-preview-state="focus"]){--tcrn-pair-fill:var(--tcrn-pair-fill-f);--tcrn-pair-ink:var(--tcrn-pair-ink-f);--tcrn-pair-edge:var(--tcrn-pair-edge-f)}
.tcrn-date-picker:where(:focus-within){--tcrn-pair-fill:var(--tcrn-pair-fill-f);--tcrn-pair-ink:var(--tcrn-pair-ink-f);--tcrn-pair-edge:var(--tcrn-pair-edge-f)}
.tcrn-input:where([readonly],[aria-readonly="true"]),.tcrn-select:where([readonly],[aria-readonly="true"]){--tcrn-pair-fill:var(--tcrn-pair-fill-r);--tcrn-pair-ink:var(--tcrn-pair-ink-r);--tcrn-pair-edge:var(--tcrn-pair-edge-r)}
.tcrn-input:where([aria-invalid="true"],[data-tcrn-preview-state="error"]),.tcrn-select:where([aria-invalid="true"],[data-tcrn-preview-state="error"]){--tcrn-pair-fill:var(--tcrn-pair-fill-e);--tcrn-pair-ink:var(--tcrn-pair-ink-e);--tcrn-pair-edge:var(--tcrn-pair-edge-e)}
.tcrn-input:where([aria-invalid="true"]:focus-visible,[data-tcrn-preview-state="error-focus"]),.tcrn-select:where([aria-invalid="true"]:focus-visible,[data-tcrn-preview-state="error-focus"]){--tcrn-pair-edge:var(--tcrn-pair-edge-ef)}
.tcrn-date-picker:where([aria-invalid="true"]:focus-within){--tcrn-pair-edge:var(--tcrn-pair-edge-ef)}
.tcrn-input:where(:disabled),.tcrn-select:where(:disabled){--tcrn-pair-fill:var(--tcrn-pair-fill-x);--tcrn-pair-ink:var(--tcrn-pair-ink-x);--tcrn-pair-edge:var(--tcrn-pair-edge-x)}`,Od=`.tcrn-checkbox,.tcrn-radio-group__control{--tcrn-pair-fill:var(--tcrn-pair-fill-d);--tcrn-pair-edge:var(--tcrn-pair-edge-d);--tcrn-pair-mark:var(--tcrn-pair-mark-d);--tcrn-pair-fill-d:var(--tcrn-color-panel);--tcrn-pair-edge-d:inset 0 0 0 1px var(--tcrn-color-line-ctl);--tcrn-pair-mark-d:transparent;--tcrn-pair-fill-h:var(--tcrn-color-panel);--tcrn-pair-edge-h:inset 0 0 0 1px var(--tcrn-color-ink-2);--tcrn-pair-mark-h:transparent;--tcrn-pair-fill-c:var(--tcrn-color-acc);--tcrn-pair-edge-c:0 0 #0000;--tcrn-pair-mark-c:var(--tcrn-color-on-acc);--tcrn-pair-fill-f:var(--tcrn-color-panel);--tcrn-pair-edge-f:inset 0 0 0 1px var(--tcrn-color-acc),var(--tcrn-focus-ring);--tcrn-pair-mark-f:transparent;--tcrn-pair-fill-cf:var(--tcrn-color-acc);--tcrn-pair-edge-cf:var(--tcrn-focus-ring);--tcrn-pair-mark-cf:var(--tcrn-color-on-acc);--tcrn-pair-fill-x:var(--tcrn-color-dis);--tcrn-pair-edge-x:inset 0 0 0 1px var(--tcrn-color-line-2);--tcrn-pair-mark-x:transparent;--tcrn-pair-fill-cx:var(--tcrn-color-dis);--tcrn-pair-edge-cx:inset 0 0 0 1px var(--tcrn-color-line-2);--tcrn-pair-mark-cx:var(--tcrn-color-ink-3);--tcrn-pair-fill-e:var(--tcrn-color-panel);--tcrn-pair-edge-e:inset 0 0 0 1px var(--tcrn-color-bad);--tcrn-pair-mark-e:transparent}
.tcrn-radio-group__control{--tcrn-pair-fill-c:var(--tcrn-color-panel);--tcrn-pair-edge-c:0 0 #0000;--tcrn-pair-mark-c:var(--tcrn-color-acc);--tcrn-pair-fill-cf:var(--tcrn-color-panel);--tcrn-pair-edge-cf:var(--tcrn-focus-ring);--tcrn-pair-mark-cf:var(--tcrn-color-acc);--tcrn-pair-fill-cx:var(--tcrn-color-dis);--tcrn-pair-edge-cx:inset 0 0 0 1px var(--tcrn-color-line-2);--tcrn-pair-mark-cx:var(--tcrn-color-ink-3)}
.tcrn-checkbox:where(:hover,[data-tcrn-preview-state="hover"]),.tcrn-radio-group__control:where(:hover,[data-tcrn-preview-state="hover"]){--tcrn-pair-fill:var(--tcrn-pair-fill-h);--tcrn-pair-edge:var(--tcrn-pair-edge-h);--tcrn-pair-mark:var(--tcrn-pair-mark-h)}
.tcrn-checkbox:where(:checked,:indeterminate,[data-tcrn-preview-state="indeterminate"]),.tcrn-radio-group__control:where(:checked,:indeterminate,[data-tcrn-preview-state="indeterminate"]){--tcrn-pair-fill:var(--tcrn-pair-fill-c);--tcrn-pair-edge:var(--tcrn-pair-edge-c);--tcrn-pair-mark:var(--tcrn-pair-mark-c)}
.tcrn-checkbox:where(:focus-visible,[data-tcrn-preview-state="focus"]),.tcrn-radio-group__control:where(:focus-visible,[data-tcrn-preview-state="focus"]){--tcrn-pair-fill:var(--tcrn-pair-fill-f);--tcrn-pair-edge:var(--tcrn-pair-edge-f);--tcrn-pair-mark:var(--tcrn-pair-mark-f)}
.tcrn-checkbox:where(:checked:focus-visible,:checked[data-tcrn-preview-state="focus"],[data-tcrn-preview-state="indeterminate"][data-focus="true"]),.tcrn-radio-group__control:where(:checked:focus-visible,:checked[data-tcrn-preview-state="focus"],[data-tcrn-preview-state="indeterminate"][data-focus="true"]){--tcrn-pair-fill:var(--tcrn-pair-fill-cf);--tcrn-pair-edge:var(--tcrn-pair-edge-cf);--tcrn-pair-mark:var(--tcrn-pair-mark-cf)}
.tcrn-checkbox:where([aria-invalid="true"]),.tcrn-radio-group__control:where([aria-invalid="true"]){--tcrn-pair-fill:var(--tcrn-pair-fill-e);--tcrn-pair-edge:var(--tcrn-pair-edge-e);--tcrn-pair-mark:var(--tcrn-pair-mark-e)}
.tcrn-checkbox:where(:disabled),.tcrn-radio-group__control:where(:disabled){--tcrn-pair-fill:var(--tcrn-pair-fill-x);--tcrn-pair-edge:var(--tcrn-pair-edge-x);--tcrn-pair-mark:var(--tcrn-pair-mark-x)}
.tcrn-checkbox:where(:disabled:checked,:disabled:indeterminate),.tcrn-radio-group__control:where(:disabled:checked,:disabled:indeterminate){--tcrn-pair-fill:var(--tcrn-pair-fill-cx);--tcrn-pair-edge:var(--tcrn-pair-edge-cx);--tcrn-pair-mark:var(--tcrn-pair-mark-cx)}`,Hd=`.tcrn-switch__control{--tcrn-pair-fill:var(--tcrn-pair-fill-d);--tcrn-pair-edge:var(--tcrn-pair-edge-d);--tcrn-pair-knob:var(--tcrn-pair-knob-d);--tcrn-pair-knob-edge:var(--tcrn-pair-knob-edge-d);--tcrn-pair-fill-d:var(--tcrn-color-bg-2);--tcrn-pair-edge-d:inset 0 0 0 1px var(--tcrn-color-line-ctl);--tcrn-pair-knob-d:var(--tcrn-color-panel);--tcrn-pair-knob-edge-d:0 0 0 1px var(--tcrn-color-line-ctl);--tcrn-pair-fill-h:var(--tcrn-color-bg-2);--tcrn-pair-edge-h:inset 0 0 0 1px var(--tcrn-color-ink-2);--tcrn-pair-knob-h:var(--tcrn-color-panel);--tcrn-pair-knob-edge-h:0 0 0 1px var(--tcrn-color-ink-2);--tcrn-pair-fill-c:var(--tcrn-color-acc);--tcrn-pair-edge-c:0 0 #0000;--tcrn-pair-knob-c:var(--tcrn-color-on-acc);--tcrn-pair-knob-edge-c:0 0 #0000;--tcrn-pair-fill-f:var(--tcrn-color-bg-2);--tcrn-pair-edge-f:inset 0 0 0 1px var(--tcrn-color-line-ctl),var(--tcrn-focus-ring);--tcrn-pair-knob-f:var(--tcrn-color-panel);--tcrn-pair-knob-edge-f:0 0 0 1px var(--tcrn-color-line-ctl);--tcrn-pair-fill-cf:var(--tcrn-color-acc);--tcrn-pair-edge-cf:var(--tcrn-focus-ring);--tcrn-pair-knob-cf:var(--tcrn-color-on-acc);--tcrn-pair-knob-edge-cf:0 0 #0000;--tcrn-pair-fill-x:var(--tcrn-color-dis);--tcrn-pair-edge-x:inset 0 0 0 1px var(--tcrn-color-line-2);--tcrn-pair-knob-x:var(--tcrn-color-panel);--tcrn-pair-knob-edge-x:0 0 0 1px var(--tcrn-color-line-2);--tcrn-pair-fill-cx:var(--tcrn-color-dis);--tcrn-pair-edge-cx:inset 0 0 0 1px var(--tcrn-color-line-2);--tcrn-pair-knob-cx:var(--tcrn-color-ink-3);--tcrn-pair-knob-edge-cx:0 0 #0000}
.tcrn-switch__control:where(:hover,[data-tcrn-preview-state="hover"]){--tcrn-pair-fill:var(--tcrn-pair-fill-h);--tcrn-pair-edge:var(--tcrn-pair-edge-h);--tcrn-pair-knob:var(--tcrn-pair-knob-h);--tcrn-pair-knob-edge:var(--tcrn-pair-knob-edge-h)}
.tcrn-switch__control:where(:checked,[data-tcrn-preview-state="indeterminate"]){--tcrn-pair-fill:var(--tcrn-pair-fill-c);--tcrn-pair-edge:var(--tcrn-pair-edge-c);--tcrn-pair-knob:var(--tcrn-pair-knob-c);--tcrn-pair-knob-edge:var(--tcrn-pair-knob-edge-c)}
.tcrn-switch__control:where(:focus-visible,[data-tcrn-preview-state="focus"]){--tcrn-pair-fill:var(--tcrn-pair-fill-f);--tcrn-pair-edge:var(--tcrn-pair-edge-f);--tcrn-pair-knob:var(--tcrn-pair-knob-f);--tcrn-pair-knob-edge:var(--tcrn-pair-knob-edge-f)}
.tcrn-switch__control:where(:checked:focus-visible,:checked[data-tcrn-preview-state="focus"],[data-tcrn-preview-state="indeterminate"][data-focus="true"]){--tcrn-pair-fill:var(--tcrn-pair-fill-cf);--tcrn-pair-edge:var(--tcrn-pair-edge-cf);--tcrn-pair-knob:var(--tcrn-pair-knob-cf);--tcrn-pair-knob-edge:var(--tcrn-pair-knob-edge-cf)}
.tcrn-switch__control:where(:disabled){--tcrn-pair-fill:var(--tcrn-pair-fill-x);--tcrn-pair-edge:var(--tcrn-pair-edge-x);--tcrn-pair-knob:var(--tcrn-pair-knob-x);--tcrn-pair-knob-edge:var(--tcrn-pair-knob-edge-x)}
.tcrn-switch__control:where(:disabled:checked,:disabled:indeterminate){--tcrn-pair-fill:var(--tcrn-pair-fill-cx);--tcrn-pair-edge:var(--tcrn-pair-edge-cx);--tcrn-pair-knob:var(--tcrn-pair-knob-cx);--tcrn-pair-knob-edge:var(--tcrn-pair-knob-edge-cx)}`,x_=Dd+Od+Hd;var v1=`
/* SearchInput is a quiet tool, the same in a form and in a top bar: a wash fill with no
   edge, a line-2 edge on hover, and the paper fill with the focus ring once focused. The
   control itself is the box and takes those values from the inputs pair table (the
   search variant of .tcrn-input); the wrapper only positions the icon and the shortcut
   over it, and the control's inline padding keeps the text clear of both. */
.tcrn-search-input {
  --tcrn-search-input-icon-size: var(--tcrn-icon-size-sm);
  --tcrn-search-input-block-size: var(--tcrn-control-height-md);
  --tcrn-search-input-padding-inline: var(--tcrn-space-2h);
  --tcrn-search-input-column-gap: var(--tcrn-space-1h);
  --tcrn-search-input-control-min-inline-size: 9ch;
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: center;
  min-inline-size: var(--tcrn-search-input-min-inline-size, 0);
  max-inline-size: 100%;
}
/* The fill prop: the wrapper takes its container's full inline size. */
.tcrn-search-input--fill {
  inline-size: 100%;
}
.tcrn-search-input__icon {
  position: absolute;
  inset-block-start: 50%;
  inset-inline-start: var(--tcrn-search-input-padding-inline);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  inline-size: var(--tcrn-search-input-icon-size);
  block-size: var(--tcrn-search-input-icon-size);
  color: var(--tcrn-color-ink-3);
  transform: translateY(-50%);
  pointer-events: none;
}
.tcrn-search-input__icon svg {
  inline-size: var(--tcrn-search-input-icon-size);
  block-size: var(--tcrn-search-input-icon-size);
}
.tcrn-search-input .tcrn-search-input__control {
  -webkit-appearance: none;
  appearance: none;
  inline-size: 100%;
  min-inline-size: calc(var(--tcrn-search-input-control-min-inline-size) + var(--tcrn-search-input-icon-size) + var(--tcrn-search-input-column-gap) + 2 * var(--tcrn-search-input-padding-inline));
  max-inline-size: none;
  block-size: var(--tcrn-search-input-block-size);
  padding-block: 0;
  padding-inline: calc(var(--tcrn-search-input-padding-inline) + var(--tcrn-search-input-icon-size) + var(--tcrn-search-input-column-gap)) var(--tcrn-search-input-padding-inline);
}
/* With a shortcut the text stops short of it: the reserve fits the six-character
   automatic label in the shortcut's 10px mono with room to spare. */
.tcrn-search-input[data-shortcut-visible="true"] .tcrn-search-input__control {
  padding-inline-end: calc(var(--tcrn-space-2) + var(--tcrn-search-input-column-gap) + 7ch);
}
.tcrn-input.tcrn-search-input__control::placeholder {
  color: var(--tcrn-color-ink-2);
}
/* Published v2 form and shell shortcut text use ink-2; their typography and carriers remain distinct. */
.tcrn-search-input__shortcut {
  position: absolute;
  inset-block-start: 50%;
  inset-inline-end: var(--tcrn-space-2);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0 var(--tcrn-space-1);
  border: 1px solid var(--tcrn-color-line-2);
  border-radius: 4px;
  color: var(--tcrn-color-ink-2);
  font-family: var(--tcrn-type-family-mono);
  font-size: 10px;
  line-height: 14px;
  letter-spacing: 0;
  transform: translateY(-50%);
  pointer-events: none;
}`,b1=`
.tcrn-input,
.tcrn-select {
  box-sizing: border-box;
  max-width: 100%;
  block-size: var(--tcrn-control-height-md);
  padding: 0 var(--tcrn-space-2h);
  border: 0;
  border-radius: var(--tcrn-radius-control);
  outline: 0;
  background-color: var(--tcrn-pair-fill);
  color: var(--tcrn-pair-ink);
  box-shadow: var(--tcrn-pair-edge);
  font-family: var(--tcrn-type-family-ui);
  font-size: var(--tcrn-type-size-control);
  line-height: 20px;
  font-variant-numeric: tabular-nums;
  transition:
    background-color var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease),
    box-shadow var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease);
}
.tcrn-input {
  -webkit-appearance: none;
  appearance: none;
}
.tcrn-input::placeholder {
  color: var(--tcrn-color-ink-3);
  opacity: 1;
}
.tcrn-select {
  cursor: pointer;
}
/* Forced colours drop box-shadow, so the ring keeps a transparent outline behind it for
   the system to paint; everywhere else the outline is invisible. */
.tcrn-input:where(:focus-visible),
.tcrn-date-picker:where(:focus-within),
.tcrn-select:where(:focus-visible) {
  outline: 2px solid transparent;
  outline-offset: 2px;
}
.tcrn-input:where(:disabled),
.tcrn-select:where(:disabled) {
  cursor: not-allowed;
}
/* Textarea is a modifier on .tcrn-input (pair, radius and font come from the base);
   these deltas give it a multi-line box and a vertical resize handle. */
.tcrn-textarea {
  block-size: auto;
  min-block-size: 76px;
  padding: var(--tcrn-space-1h) var(--tcrn-space-2h);
  resize: vertical;
}`+Dd,y1=`

/* Component-loop primitives: each rule stays package-owned and token-led so the
   exported CSS can be consumed without importing the React implementation. */
.tcrn-switch {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  gap: var(--tcrn-space-1) var(--tcrn-space-2h);
  align-items: center;
  min-width: 0;
  color: var(--tcrn-color-ink);
  cursor: pointer;
}
/* Switch: a 34 by 20 track (fill and edge of the pair) with a 16px knob (knob and
   knob-edge) that travels 14px. Checked, the knob takes on-acc, a dark knob at night. */
.tcrn-switch__control {
  -webkit-appearance: none;
  appearance: none;
  position: relative;
  flex: 0 0 auto;
  box-sizing: border-box;
  inline-size: 34px;
  block-size: 20px;
  margin: 0;
  border: 0;
  border-radius: var(--tcrn-radius-pill);
  outline: 0;
  background-color: var(--tcrn-pair-fill);
  box-shadow: var(--tcrn-pair-edge);
  cursor: pointer;
  transition:
    background-color var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease),
    box-shadow var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease);
}
.tcrn-switch__control::before {
  position: absolute;
  top: 2px;
  left: 2px;
  inline-size: 16px;
  block-size: 16px;
  border-radius: 50%;
  background-color: var(--tcrn-pair-knob);
  box-shadow: var(--tcrn-pair-knob-edge);
  content: "";
  transition:
    transform var(--tcrn-motion-duration-move) var(--tcrn-motion-ease),
    background-color var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease);
}
.tcrn-switch__control:where(:checked)::before {
  transform: translateX(14px);
}
.tcrn-switch__control:where(:focus-visible) {
  outline: 2px solid transparent;
  outline-offset: 2px;
}
.tcrn-switch__control:where(:disabled) {
  cursor: not-allowed;
}
.tcrn-switch__label {
  min-width: 0;
  font-weight: var(--tcrn-type-weight-medium);
}
.tcrn-switch__description {
  grid-column: 2;
  min-width: 0;
  color: var(--tcrn-color-ink-2);
  font-size: var(--tcrn-type-size-meta);
  line-height: var(--tcrn-type-line-caption);
}
.tcrn-switch--disabled {
  color: var(--tcrn-color-ink-3);
  cursor: not-allowed;
}

/* Checkbox and radio draw a 16px box from the pair table (fill, edge and mark). The tick
   is an ::after border and the radio dot an inset 5px ring, never an image. */
.tcrn-checkbox,
.tcrn-radio-group__control {
  -webkit-appearance: none;
  appearance: none;
  position: relative;
  flex: 0 0 auto;
  box-sizing: border-box;
  inline-size: 16px;
  block-size: 16px;
  margin: 0;
  border: 0;
  border-radius: var(--tcrn-radius-check);
  outline: 0;
  background-color: var(--tcrn-pair-fill);
  box-shadow: var(--tcrn-pair-edge);
  cursor: pointer;
  transition:
    background-color var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease),
    box-shadow var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease);
}
.tcrn-checkbox::after {
  position: absolute;
  top: 1.5px;
  left: 5px;
  box-sizing: content-box;
  inline-size: 4px;
  block-size: 8px;
  border: solid var(--tcrn-pair-mark);
  border-width: 0 1.5px 1.5px 0;
  content: "";
  transform: rotate(45deg);
}
.tcrn-checkbox:where(:indeterminate)::after {
  top: 7px;
  left: 4px;
  inline-size: 8px;
  block-size: 0;
  border-width: 0 0 1.5px;
  transform: none;
}
.tcrn-radio-group__control {
  border-radius: 50%;
}
.tcrn-radio-group__control::after {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  box-shadow: inset 0 0 0 5px var(--tcrn-pair-mark);
  content: "";
  transition: box-shadow var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease);
}
.tcrn-checkbox:where(:focus-visible),
.tcrn-radio-group__control:where(:focus-visible) {
  outline: 2px solid transparent;
  outline-offset: 2px;
}
.tcrn-checkbox:where(:disabled),
.tcrn-radio-group__control:where(:disabled) {
  cursor: not-allowed;
}`+Od+Hd,x1=`
@media (prefers-reduced-motion: reduce) {
  /* The knob jumps instead of travelling and keeps its colour change; the radio dot
     appears at once. */
  .tcrn-switch__control::before {
    transition: background-color var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease);
  }
  .tcrn-radio-group__control::after {
    transition: none;
  }
}

@media (forced-colors: active) {
  /* Forced colours drop every box-shadow, which is where the edges, rings, knob and
     radio dot live. Text controls get a real border back, and the checkable controls
     return to the system's own drawing. */
  .tcrn-input,
  .tcrn-select {
    border: 1px solid;
  }
  .tcrn-checkbox,
  .tcrn-radio-group__control,
  .tcrn-switch__control {
    -webkit-appearance: auto;
    appearance: auto;
  }
  .tcrn-switch__control {
    inline-size: auto;
    block-size: auto;
  }
  .tcrn-checkbox::after,
  .tcrn-radio-group__control::after,
  .tcrn-switch__control::before {
    content: none;
  }
}`,w1=`

.tcrn-radio-group { border: 0; margin: 0; padding: 0; display: flex; flex-direction: column; gap: var(--tcrn-space-2); }
.tcrn-radio-group__legend { padding: 0; font-weight: 600; }
.tcrn-radio-group__option {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: var(--tcrn-space-2);
}
.tcrn-radio-group__description { grid-column: 2; font-size: var(--tcrn-type-size-caption); color: var(--tcrn-color-ink-2); }
.tcrn-radio-group__option[data-option-disabled="true"] { color: var(--tcrn-color-ink-3); }`,k1=`

/* DatePicker is a .tcrn-input and shares the text pair table. The native picker
   indicator stays the click target: it is transparent and stretched over the 30px at
   the end of the box, where the calendar icon sits, so a click there still opens the
   system calendar the way the browser's own showPicker does. */
.tcrn-date-picker { position: relative; padding-inline-end: 30px; }
.tcrn-date-picker::-webkit-calendar-picker-indicator { position: absolute; inset-block: 0; inset-inline-end: 0; inline-size: 30px; block-size: 100%; margin: 0; padding: 0; opacity: 0; cursor: pointer; }

/* Select and DatePicker sit in a wrapper that only positions their end icon (Inputs
   board .sw > .chev): chevron-down for Select, calendar for DatePicker, at the sm icon
   size in ink-3, centred in the 30px the control keeps clear at its end. The wrapper
   draws nothing and takes the control's place in the layout: it shrinks to the control
   in a line of text and stretches with it where its container stretches its items. The
   icon is decorative and lets the pointer through, to the native select or to the
   transparent date indicator, which covers the same 30px. */
.tcrn-select-wrap,
.tcrn-date-picker-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
  min-inline-size: 0;
  max-inline-size: 100%;
  vertical-align: middle;
}
.tcrn-select-wrap > .tcrn-select,
.tcrn-date-picker-wrap > .tcrn-date-picker {
  flex: 1 1 auto;
  min-inline-size: 0;
}
/* With the chevron drawn, the native arrow goes and the label stops short of the icon. */
.tcrn-select-wrap > .tcrn-select {
  -webkit-appearance: none;
  appearance: none;
  padding-inline-end: 30px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tcrn-select-wrap__icon,
.tcrn-date-picker-wrap__icon {
  position: absolute;
  inset-block: 0;
  inset-inline-end: calc((30px - var(--tcrn-icon-size-sm)) / 2);
  margin-block: auto;
  inline-size: var(--tcrn-icon-size-sm);
  block-size: var(--tcrn-icon-size-sm);
  color: var(--tcrn-color-ink-3);
  pointer-events: none;
}`,_1=`
.tcrn-multi-select-group{display:grid;gap:var(--tcrn-space-2);min-inline-size:0;max-inline-size:100%}
.tcrn-multi-select-group__options{display:grid;gap:var(--tcrn-space-1);min-inline-size:0;margin:0;padding:0;border:0}
.tcrn-multi-select-group__option{display:flex;align-items:flex-start;gap:var(--tcrn-space-2);min-inline-size:0;overflow-wrap:anywhere}
.tcrn-multi-select-group__option input{flex:0 0 auto;margin-block-start:var(--tcrn-space-0h)}
.tcrn-multi-select-group__actions{display:flex;justify-content:flex-start}
.tcrn-multi-select-group__clear{justify-self:start}


/* The native listbox presentation keeps the Select pair and grows to its rows. */
.tcrn-select.tcrn-multi-select{block-size:auto;padding:var(--tcrn-space-1)}

/* A collection dropdown uses the Select trigger (the .tcrn-select pair table) and Menu
   option families. The summary stays on one line and carries its full text as a title.
   The dropdown stacks its items in one column, each stretched to its width. The trigger
   comes first and keeps the Select geometry: a flex item at the control height, as the
   select wrapper lays out a Select, with the same 30px clear at its end, where the caret
   sits at the sm icon size in ink-3, placed exactly as the Select chevron. A list shown
   in place (a static open state) comes under the trigger at the trigger's width; at run
   time the list moves to a fixed overlay layer sized to the trigger, so the column does
   not place it. */
.tcrn-multi-select-dropdown{position:relative;display:flex;flex-direction:column;align-items:stretch;min-inline-size:0;max-inline-size:100%}
.tcrn-multi-select-dropdown__trigger{-webkit-appearance:none;appearance:none;position:relative;display:flex;align-items:center;justify-content:space-between;gap:var(--tcrn-space-2);inline-size:100%;padding-inline-end:30px;text-align:start;cursor:pointer}
.tcrn-multi-select-dropdown__trigger [data-multi-select-summary]{min-inline-size:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tcrn-multi-select-dropdown__caret{position:absolute;inset-block:0;inset-inline-end:calc((30px - var(--tcrn-icon-size-sm)) / 2);margin-block:auto;inline-size:var(--tcrn-icon-size-sm);block-size:var(--tcrn-icon-size-sm);color:var(--tcrn-color-ink-3);pointer-events:none}
.tcrn-multi-select-dropdown__trigger:disabled{cursor:not-allowed}
.tcrn-multi-select-dropdown__list{z-index:var(--tcrn-z-popover);min-inline-size:0;max-inline-size:calc(100vw - var(--tcrn-space-4));max-block-size:calc(100vh - var(--tcrn-space-4));overflow:auto;box-sizing:border-box;background-color:var(--tcrn-color-panel)}
.tcrn-multi-select-dropdown__list[hidden]{display:none}
/* An option draws its fill and weight from a pair kept on the option itself (Inputs board
   .opt): no fill and the regular weight by default, the hover fill on hover, the wash and
   600 once selected. The base reads the live pair; the two state rules only switch it, and
   the hover rule comes last, so a hovered selected option shows the hover fill and keeps
   its weight. */
.tcrn-multi-select-dropdown__option{--tcrn-pair-fill-d:transparent;--tcrn-pair-fill-h:var(--tcrn-color-hover);--tcrn-pair-fill-s:var(--tcrn-color-wash);--tcrn-pair-fill:var(--tcrn-pair-fill-d);--tcrn-pair-weight:400;display:flex;justify-content:space-between;align-items:center;gap:var(--tcrn-space-2);font:inherit;font-weight:var(--tcrn-pair-weight);background-color:var(--tcrn-pair-fill);color:var(--tcrn-color-ink);overflow-wrap:anywhere}
.tcrn-multi-select-dropdown__option:where([aria-selected="true"]){--tcrn-pair-fill:var(--tcrn-pair-fill-s);--tcrn-pair-weight:600}
.tcrn-multi-select-dropdown__option:where(:not(:disabled):hover,[data-tcrn-preview-state="hover"]){--tcrn-pair-fill:var(--tcrn-pair-fill-h)}
.tcrn-multi-select-dropdown__option [data-multi-select-check]{flex:0 0 auto;visibility:hidden}
.tcrn-multi-select-dropdown__option [data-multi-select-check][data-selected="true"]{visibility:visible}`,S1=`
.tcrn-input.tcrn-number-input{inline-size:100%;min-inline-size:12ch;font-variant-numeric:tabular-nums;text-overflow:clip;-moz-appearance:textfield;appearance:textfield}
.tcrn-number-input::-webkit-inner-spin-button,.tcrn-number-input::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}`,T1=`
.tcrn-input--sm,.tcrn-select--sm{block-size:var(--tcrn-control-height-sm);font-size:var(--tcrn-type-size-control-sm);padding:0 8px}
.tcrn-input--lg,.tcrn-select--lg{block-size:var(--tcrn-control-height-lg);font-size:var(--tcrn-type-size-control-lg);padding:0 12px}
.tcrn-input,.tcrn-select{width:100%;min-width:0}
/* 06 .in.search.sm: the actual control owns the size override, after the wrapper rule. */
.tcrn-search-input .tcrn-search-input__control.tcrn-input--sm{--tcrn-search-input-block-size:var(--tcrn-control-height-sm);font-size:var(--tcrn-type-size-control-sm);padding-inline-start:28px}
.tcrn-search-input .tcrn-search-input__control.tcrn-input--lg{--tcrn-search-input-block-size:var(--tcrn-control-height-lg);font-size:var(--tcrn-type-size-control-lg)}
`,N1=`
.tcrn-switch--sm{grid-template-columns:28px minmax(0,1fr)}
.tcrn-switch--sm .tcrn-switch__control{inline-size:28px;block-size:16px}
.tcrn-switch--sm .tcrn-switch__control::before{inline-size:12px;block-size:12px}
.tcrn-switch--sm .tcrn-switch__control:where(:checked)::before{transform:translateX(12px)}
`;var Gv=`
.tcrn-brand-lockup{min-width:0}
.tcrn-product-logo__line-one-base{font:inherit;color:inherit}
.tcrn-product-symbol{display:inline-block;flex:none;color:var(--tcrn-color-ink)}
.tcrn-brand-mark{display:block;flex:none;width:44px;height:44px}
.tcrn-product-logo{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:14px;align-items:center;min-width:0;color:var(--tcrn-color-ink);font-family:var(--tcrn-type-family-ui)}
.tcrn-product-logo__copy{display:grid;gap:2px;min-width:0}
.tcrn-product-logo__line-one{display:block;font-size:16px;line-height:20px;font-weight:600;letter-spacing:-.005em;white-space:nowrap}
.tcrn-product-logo__line-one-suffix,.tcrn-brand-lockup__suffix{font-style:normal}
.tcrn-brand-wordmark__suffix--tms{color:var(--tcrn-brand-suffix-tms)}
.tcrn-brand-wordmark__suffix--design-system{color:var(--tcrn-brand-suffix-design-system)}
.tcrn-brand-wordmark__suffix--voxward{color:var(--tcrn-brand-suffix-voxward)}
.tcrn-product-logo__line-two{display:block;min-width:0;font-size:11.5px;line-height:16px;color:var(--tcrn-color-ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tcrn-product-logo--serif .tcrn-product-logo__line-one{font-family:var(--tcrn-type-family-heading);font-weight:400;font-size:18px;letter-spacing:.03em}
.tcrn-product-logo__byline{font-size:10px;line-height:16px;letter-spacing:.14em;text-transform:uppercase;color:var(--tcrn-color-ink-3)}
.tcrn-product-logo--rail{grid-template-columns:22px minmax(0,1fr);column-gap:10px;padding:6px 4px;width:210px}
.tcrn-product-logo--rail .tcrn-brand-mark{width:22px;height:22px}
.tcrn-product-logo--rail .tcrn-product-logo__line-one{font-size:12.5px;line-height:1.2;letter-spacing:normal}
.tcrn-product-logo--rail.tcrn-product-logo--serif .tcrn-product-logo__line-one{font-size:13.5px;letter-spacing:.02em}
.tcrn-product-logo--rail .tcrn-product-logo__copy{display:block}
.tcrn-product-logo--rail .tcrn-product-logo__line-two{font-size:10.5px;line-height:1.5}
.tcrn-brand-lockup--line{display:grid;grid-template-columns:44px auto;column-gap:14px;align-items:center;min-width:0;color:var(--tcrn-color-ink)}
.tcrn-brand-lockup__line{display:flex;align-items:center;min-width:0}
.tcrn-brand-lockup__word{display:block;font:600 16px/20px var(--tcrn-type-family-ui);letter-spacing:-.005em;white-space:nowrap}
.tcrn-brand-lockup--line-rail{grid-template-columns:22px auto;column-gap:10px}
.tcrn-brand-lockup--line-rail .tcrn-brand-mark{width:22px;height:22px}
.tcrn-brand-lockup--line-rail .tcrn-brand-lockup__word{font-size:12.5px;line-height:1.2;letter-spacing:normal}
.tcrn-brand-lockup--line-serif .tcrn-brand-lockup__word{font-family:var(--tcrn-type-family-heading);font-weight:400;font-size:18px;letter-spacing:.03em}
.tcrn-brand-lockup--line-rail.tcrn-brand-lockup--line-serif .tcrn-brand-lockup__word{font-size:13.5px;letter-spacing:.02em}
`,Iv=`
.tcrn-shell-brand-lockup{padding:0;width:auto;grid-template-columns:22px minmax(0,1fr);column-gap:10px;color:var(--tcrn-color-ink);pointer-events:none}
.tcrn-shell-brand-lockup .tcrn-brand-mark{width:22px;height:22px}
.tcrn-shell-brand-lockup .tcrn-product-logo__line-one{font-size:12.5px;line-height:1.2;font-weight:600;letter-spacing:normal}
.tcrn-shell-brand-lockup .tcrn-product-logo__line-two{font-size:10.5px;line-height:1.5}
`;var jv=`
/* tcrn:shell-layer-start */
.tcrn-shell-brand {
  --tcrn-pair-fill: var(--tcrn-pair-fill-d);
  --tcrn-pair-ink: var(--tcrn-pair-ink-d);
  --tcrn-pair-edge: var(--tcrn-pair-edge-d);
  --tcrn-pair-fill-d: transparent;
  --tcrn-pair-ink-d: var(--tcrn-color-ink);
  --tcrn-pair-edge-d: 0 0 #0000;
  --tcrn-pair-fill-h: var(--tcrn-color-hover);
  --tcrn-pair-ink-h: var(--tcrn-color-ink);
  --tcrn-pair-edge-h: 0 0 #0000;
  --tcrn-pair-fill-o: var(--tcrn-color-hover);
  --tcrn-pair-ink-o: var(--tcrn-color-ink);
  --tcrn-pair-edge-o: 0 0 #0000;
  --tcrn-pair-edge-f: var(--tcrn-focus-ring);
  display: inline-grid;
  flex: 0 0 auto;
  grid-template-columns: minmax(0, 1fr) var(--tcrn-shell-toggle);
  column-gap: var(--tcrn-space-2h);
  align-items: center;
  inline-size: max-content;
  block-size: var(--tcrn-shell-brand-h);
  min-inline-size: var(--tcrn-shell-brand-w);
  margin: 0;
  padding: 0 var(--tcrn-space-1h);
  overflow: hidden;
  border: 0;
  border-radius: var(--tcrn-radius-control);
  background: var(--tcrn-pair-fill);
  color: var(--tcrn-pair-ink);
  box-shadow: var(--tcrn-pair-edge);
  font-family: var(--tcrn-type-family-ui);
  text-align: start;
  cursor: pointer;
  transition:
    background-color var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease),
    color var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease),
    box-shadow var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease);
}
.tcrn-shell-brand:where(:has([data-logo="tms"])) {
  inline-size: var(--tcrn-shell-brand-w);
}
.tcrn-shell-brand[data-shell-brand="v1"] {
  inline-size: auto;
  min-inline-size: 0;
}
.tcrn-shell-brand__line {
  --tcrn-brand-mark-size: var(--tcrn-shell-mark);
  display: flex;
  align-items: center;
  column-gap: var(--tcrn-space-2h);
  min-inline-size: 0;
}
.tcrn-shell-brand__line > .tcrn-shell-brand__mark {
  inline-size: var(--tcrn-brand-mark-size);
  block-size: var(--tcrn-brand-mark-size);
}
.tcrn-shell-brand__word {
  display: block;
  padding-block: var(--tcrn-space-0h);
  flex: none;
  min-inline-size: 0;
  overflow: hidden;
  font-size: 12.5px;
  font-weight: var(--tcrn-type-weight-strong);
  line-height: 1.2;
  white-space: nowrap;
}
.tcrn-shell-brand.tcrn-shell-brand--serif .tcrn-shell-brand__word {
  font-family: var(--tcrn-type-family-heading);
  font-weight: var(--tcrn-type-weight-regular);
}
.tcrn-shell-brand__suffix {
  font-style: normal;
}
.tcrn-shell-brand__suffix--tms {
  color: var(--tcrn-brand-suffix-tms);
}
.tcrn-shell-brand__suffix--design-system {
  color: var(--tcrn-brand-suffix-design-system);
}
.tcrn-shell-brand__suffix--voxward {
  color: var(--tcrn-brand-suffix-voxward);
}
.tcrn-shell-brand__toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  inline-size: var(--tcrn-shell-toggle);
  block-size: var(--tcrn-shell-toggle);
  color: var(--tcrn-color-ink-2);
}
.tcrn-shell-brand:where(:hover, [data-tcrn-preview-state="hover"]) {
  --tcrn-pair-fill: var(--tcrn-pair-fill-h);
  --tcrn-pair-ink: var(--tcrn-pair-ink-h);
  --tcrn-pair-edge: var(--tcrn-pair-edge-h);
}
.tcrn-shell-brand:where([aria-expanded="true"]) {
  --tcrn-pair-fill: var(--tcrn-pair-fill-o);
  --tcrn-pair-ink: var(--tcrn-pair-ink-o);
  --tcrn-pair-edge: var(--tcrn-pair-edge-o);
}
.tcrn-shell-brand:where(:focus-visible, [data-tcrn-preview-state="focus"]) {
  --tcrn-pair-edge: var(--tcrn-pair-edge-f);
}
/* The focus ring is part of the edge pair, and forced colours paint no box-shadow; the
   transparent outline shows only there, where the system recolours it. */
.tcrn-shell-brand:focus-visible {
  outline: 2px solid transparent;
  outline-offset: 2px;
}
@container tcrn-shell (max-width: 1023px) {
  .tcrn-shell-brand[data-shell-brand-auto] {
    inline-size: auto;
    min-inline-size: 0;
  }
  .tcrn-shell-brand[data-shell-brand-auto] .tcrn-shell-brand__word {
    display: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .tcrn-shell-brand {
    transition: none;
  }
}`,Yv=`
.tcrn-shell-pins {
  display: flex;
  flex: 0 1 auto;
  align-items: center;
  gap: var(--tcrn-shell-pin-gap);
  min-inline-size: 0;
  margin: 0;
  margin-inline-start: var(--tcrn-shell-pin-gap);
}
.tcrn-shell-pins__pin {
  display: inline-flex;
  flex: 0 1 auto;
  min-inline-size: 0;
}
.tcrn-shell-pins__item {
  --tcrn-pair-fill: var(--tcrn-pair-fill-d);
  --tcrn-pair-ink: var(--tcrn-pair-ink-d);
  --tcrn-pair-edge: var(--tcrn-pair-edge-d);
  --tcrn-pair-weight: var(--tcrn-type-weight-medium);
  --tcrn-pair-fill-d: transparent;
  --tcrn-pair-ink-d: var(--tcrn-color-ink-2);
  --tcrn-pair-edge-d: 0 0 #0000;
  --tcrn-pair-fill-h: var(--tcrn-color-hover);
  --tcrn-pair-ink-h: var(--tcrn-color-ink);
  --tcrn-pair-edge-h: 0 0 #0000;
  --tcrn-pair-fill-o: var(--tcrn-color-wash);
  --tcrn-pair-ink-o: var(--tcrn-color-ink);
  --tcrn-pair-edge-o: 0 0 #0000;
  --tcrn-pair-fill-s: var(--tcrn-color-wash);
  --tcrn-pair-ink-s: var(--tcrn-color-ink);
  --tcrn-pair-edge-s: 0 0 #0000;
  --tcrn-pair-fill-x: var(--tcrn-color-dis);
  --tcrn-pair-ink-x: var(--tcrn-color-ink-3);
  --tcrn-pair-edge-x: 0 0 #0000;
  --tcrn-pair-edge-f: var(--tcrn-focus-ring);
  display: inline-flex;
  align-items: center;
  gap: var(--tcrn-space-1h);
  min-inline-size: 0;
  block-size: var(--tcrn-shell-pin-h);
  margin: 0;
  padding: 0 var(--tcrn-space-2h);
  border: 0;
  border-radius: var(--tcrn-radius-control);
  background: var(--tcrn-pair-fill);
  color: var(--tcrn-pair-ink);
  box-shadow: var(--tcrn-pair-edge);
  font-family: var(--tcrn-type-family-ui);
  font-size: 12.5px;
  font-weight: var(--tcrn-pair-weight);
  line-height: var(--tcrn-type-line-control);
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease),
    color var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease),
    box-shadow var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease);
}
.tcrn-shell-pins__label {
  min-inline-size: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tcrn-shell-pins__chevron {
  flex: 0 0 auto;
  color: var(--tcrn-color-ink-3);
}
.tcrn-shell-pins__external {
  flex: 0 0 auto;
  color: var(--tcrn-color-ink-3);
}
.tcrn-shell-pins__item[data-external="true"] {
  --tcrn-pair-edge-d: 0 0 0 1px var(--tcrn-color-line-2);
  --tcrn-pair-edge-h: 0 0 0 1px var(--tcrn-color-line-3);
  --tcrn-pair-edge-s: 0 0 0 1px var(--tcrn-color-line-3);
}
.tcrn-shell-pins__item:where(:hover, [data-tcrn-preview-state="hover"]) {
  --tcrn-pair-fill: var(--tcrn-pair-fill-h);
  --tcrn-pair-ink: var(--tcrn-pair-ink-h);
  --tcrn-pair-edge: var(--tcrn-pair-edge-h);
}
.tcrn-shell-pins__item:where([aria-expanded="true"]) {
  --tcrn-pair-fill: var(--tcrn-pair-fill-o);
  --tcrn-pair-ink: var(--tcrn-pair-ink-o);
  --tcrn-pair-edge: var(--tcrn-pair-edge-o);
}
.tcrn-shell-pins__item:where([aria-current="page"], [aria-current="true"], [data-tcrn-preview-state="selected"]) {
  --tcrn-pair-fill: var(--tcrn-pair-fill-s);
  --tcrn-pair-ink: var(--tcrn-pair-ink-s);
  --tcrn-pair-edge: var(--tcrn-pair-edge-s);
  --tcrn-pair-weight: var(--tcrn-type-weight-strong);
}
.tcrn-shell-pins__item:where([aria-disabled="true"], :disabled, [data-tcrn-preview-state="disabled"]) {
  --tcrn-pair-fill: var(--tcrn-pair-fill-x);
  --tcrn-pair-ink: var(--tcrn-pair-ink-x);
  --tcrn-pair-edge: var(--tcrn-pair-edge-x);
  --tcrn-pair-weight: var(--tcrn-type-weight-medium);
  cursor: not-allowed;
}
.tcrn-shell-pins__item:where(:focus-visible, [data-tcrn-preview-state="focus"]) {
  --tcrn-pair-edge: var(--tcrn-pair-edge-f);
}
.tcrn-shell-pins__item:focus-visible {
  outline: 2px solid transparent;
  outline-offset: 2px;
}
/* Reordering (TCRN-DS-SUB-149): the items move in place and the band draws nothing for it, no
   insertion line, no ghost, no handle. A movable item takes only the pointer's behaviour (a
   sideways drag is the band's while an upward one still scrolls the page, and a drag selects no
   text), and the dragged item shows the grabbing cursor. */
.tcrn-shell-pins__item:where([data-pin-movable]) {
  touch-action: pan-y;
  user-select: none;
}
.tcrn-shell-pins__item:where([data-pin-dragging]) {
  cursor: grabbing;
}
@container tcrn-shell (max-width: 1023px) {
  .tcrn-shell-pins {
    display: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .tcrn-shell-pins__item {
    transition: none;
  }
}`,Kv=`
.tcrn-shell-menu {
  position: absolute;
  top: calc((var(--tcrn-shell-strip-h) - var(--tcrn-shell-brand-h)) / 2 + var(--tcrn-shell-brand-h) + var(--tcrn-shell-menu-gap));
  left: var(--tcrn-space-3);
  z-index: var(--tcrn-z-popover);
  display: grid;
  grid-template-columns: min(var(--tcrn-shell-panel-w-expanded), calc(100vw - 2 * var(--tcrn-space-3)));
  grid-auto-columns: var(--tcrn-shell-drop-w);
  grid-auto-flow: column;
  align-items: stretch;
  column-gap: var(--tcrn-shell-cascade-gap);
  inline-size: min(var(--tcrn-shell-panel-w-expanded), calc(100vw - 2 * var(--tcrn-space-3)));
  margin: 0;
  color: var(--tcrn-color-ink);
  font-family: var(--tcrn-type-family-ui);
}
.tcrn-shell-menu__panel {
  display: flex;
  flex-direction: column;
  gap: var(--tcrn-space-0h);
  min-inline-size: 0;
  max-block-size: calc(100vh - var(--tcrn-shell-strip-h));
  margin: 0;
  padding: var(--tcrn-space-2) var(--tcrn-space-2) 0;
  overflow: hidden;
  border-radius: var(--tcrn-radius-panel);
  background: var(--tcrn-color-panel);
  box-shadow: var(--tcrn-elevation-s3);
  animation: tcrn-shell-menu-enter var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease) both;
}
.tcrn-shell-menu .tcrn-shell-menu__cascade {
  contain: size;
  display: flex;
  flex-direction: column;
  gap: var(--tcrn-space-0h);
  min-inline-size: 0;
  min-block-size: 0;
  margin: 0;
  padding: var(--tcrn-space-1h);
  overflow-x: hidden;
  overflow-y: auto;
  border-radius: var(--tcrn-radius-panel);
  background: var(--tcrn-color-panel);
  box-shadow: var(--tcrn-elevation-s3);
  animation: tcrn-shell-menu-enter var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease) both;
}
@keyframes tcrn-shell-menu-enter {
  from {
    opacity: 0;
  }
}
.tcrn-shell-menu .tcrn-shell-menu__search {
  flex: 0 0 auto;
  inline-size: auto;
  max-inline-size: none;
  margin: 0 0 var(--tcrn-space-1h);
  transition: none;
}
.tcrn-shell-menu__search .tcrn-search-input {
  --tcrn-search-input-block-size: var(--tcrn-shell-srch-h);
  inline-size: 100%;
}
.tcrn-shell-menu__cols {
  display: grid;
  flex: 0 1 auto;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  align-content: start;
  gap: 0 var(--tcrn-space-4);
  min-block-size: 0;
  padding: 0 0 var(--tcrn-space-1);
  overflow-x: hidden;
  overflow-y: auto;
}
.tcrn-shell-menu .tcrn-shell-menu__col {
  display: flex;
  flex-direction: column;
  gap: var(--tcrn-space-0h);
  min-inline-size: 0;
}
.tcrn-shell-menu .tcrn-nav-group__label {
  align-items: center;
  block-size: var(--tcrn-control-height-sm);
  min-inline-size: 0;
  margin: var(--tcrn-space-1h) 0 0;
  padding: 0 var(--tcrn-space-1) 0 var(--tcrn-space-2);
  border-radius: var(--tcrn-radius-control);
  color: var(--tcrn-color-ink-3);
  font-size: 10px;
  font-weight: var(--tcrn-type-weight-medium);
  letter-spacing: 0.14em;
  line-height: var(--tcrn-control-height-sm);
  text-transform: uppercase;
  white-space: nowrap;
}
.tcrn-shell-menu .tcrn-nav-group__label:not([data-nav-pinnable="true"]) {
  overflow: hidden;
  text-overflow: ellipsis;
}
.tcrn-shell-menu .tcrn-shell-menu__cascade > .tcrn-nav-group__label {
  flex: 0 0 auto;
  block-size: var(--tcrn-shell-pinb);
  margin: var(--tcrn-space-0h) 0 0;
  padding: 0 var(--tcrn-space-1) 0 var(--tcrn-space-2h);
  line-height: var(--tcrn-shell-pinb);
}
.tcrn-shell-menu .tcrn-nav-group__items {
  display: flex;
  flex-direction: column;
  gap: var(--tcrn-space-0h);
  min-inline-size: 0;
}
.tcrn-shell-menu .tcrn-nav-item {
  --tcrn-pair-fill-d: transparent;
  --tcrn-pair-ink-d: var(--tcrn-color-ink-2);
  --tcrn-pair-icon-d: var(--tcrn-color-ink-3);
  --tcrn-pair-weight-d: var(--tcrn-type-weight-medium);
  --tcrn-pair-fill-h: var(--tcrn-color-hover);
  --tcrn-pair-ink-h: var(--tcrn-color-ink);
  --tcrn-pair-fill-s: var(--tcrn-color-wash);
  --tcrn-pair-ink-s: var(--tcrn-color-ink);
  --tcrn-pair-icon-s: var(--tcrn-color-ink);
  --tcrn-pair-weight-s: var(--tcrn-type-weight-strong);
  --tcrn-pair-edge-d: 0 0 #0000;
  --tcrn-pair-edge-f: var(--tcrn-focus-ring);
  --tcrn-pair-fill: var(--tcrn-pair-fill-d);
  --tcrn-pair-ink: var(--tcrn-pair-ink-d);
  --tcrn-pair-icon: var(--tcrn-pair-icon-d);
  --tcrn-pair-weight: var(--tcrn-pair-weight-d);
  --tcrn-pair-edge: var(--tcrn-pair-edge-d);
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: center;
  column-gap: var(--tcrn-space-2h);
  min-inline-size: 0;
  min-block-size: 0;
  block-size: var(--tcrn-shell-row-h);
  margin: 0;
  padding: 0 var(--tcrn-space-1) 0 var(--tcrn-space-2h);
  border: 0;
  border-radius: var(--tcrn-radius-control);
  background: var(--tcrn-pair-fill);
  color: var(--tcrn-pair-ink);
  box-shadow: var(--tcrn-pair-edge);
  font-size: 12.5px;
  font-weight: var(--tcrn-pair-weight);
  line-height: var(--tcrn-type-line-control);
  text-decoration: none;
  white-space: nowrap;
  transition:
    background-color var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease),
    color var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease),
    box-shadow var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease);
}
.tcrn-shell-menu__cols .tcrn-nav-item {
  grid-template-columns: calc(var(--tcrn-icon-size-md) + var(--tcrn-space-1h)) minmax(0, 1fr);
  padding-inline-start: var(--tcrn-space-2);
}
.tcrn-shell-menu__cols .tcrn-nav-item[data-nav-item-has-icon="false"] > .tcrn-nav-item__content {
  grid-column: 2;
}
.tcrn-shell-menu .tcrn-nav-item > .tcrn-icon {
  box-sizing: border-box;
  inline-size: calc(var(--tcrn-icon-size-md) + var(--tcrn-space-1h));
  block-size: calc(var(--tcrn-icon-size-md) + var(--tcrn-space-1h));
  padding: calc(var(--tcrn-space-1h) / 2);
  justify-self: center;
  color: var(--tcrn-pair-icon);
}
.tcrn-shell-menu .tcrn-nav-item:where(:hover, [data-tcrn-preview-state~="hover"]) {
  --tcrn-pair-fill: var(--tcrn-pair-fill-h);
  --tcrn-pair-ink: var(--tcrn-pair-ink-h);
}
.tcrn-shell-menu .tcrn-nav-item:where([aria-current="page"], [aria-expanded="true"]) {
  --tcrn-pair-fill: var(--tcrn-pair-fill-s);
  --tcrn-pair-ink: var(--tcrn-pair-ink-s);
  --tcrn-pair-icon: var(--tcrn-pair-icon-s);
  --tcrn-pair-weight: var(--tcrn-pair-weight-s);
}
.tcrn-shell-menu .tcrn-nav-item:where(:focus-visible, [data-tcrn-preview-state~="focus"]) {
  --tcrn-pair-edge: var(--tcrn-pair-edge-f);
}
.tcrn-shell-menu .tcrn-nav-item:where(:focus-visible) {
  outline: 2px solid transparent;
  outline-offset: 2px;
}
.tcrn-shell-menu .tcrn-nav-item[aria-disabled="true"] {
  --tcrn-pair-fill-d: var(--tcrn-color-dis);
  --tcrn-pair-fill-h: var(--tcrn-color-dis);
  --tcrn-pair-ink-d: var(--tcrn-color-ink-3);
  --tcrn-pair-ink-h: var(--tcrn-color-ink-3);
  cursor: not-allowed;
}
.tcrn-shell-menu .tcrn-nav-item-row {
  min-inline-size: 0;
  block-size: var(--tcrn-shell-row-h);
  column-gap: var(--tcrn-space-2h);
}
.tcrn-shell-menu .tcrn-nav-item-row > .tcrn-nav-item {
  block-size: 100%;
  padding-inline-end: 0;
  background: transparent;
  color: inherit;
  font-weight: inherit;
  box-shadow: none;
}
/* 07 focus belongs to the complete row, including its reserved sibling pin slot. */
.tcrn-shell-menu .tcrn-nav-item-row > :where(.tcrn-nav-item,.tcrn-nav-pin):focus-visible {
  outline: none;
  box-shadow: none;
}
:where(.tcrn-shell-menu .tcrn-nav-item-row:has(> [data-tcrn-preview-state~="hover"]), .tcrn-shell-menu .tcrn-nav-group[data-tcrn-preview-state~="hover"] > .tcrn-nav-group__label) > .tcrn-nav-pin {
  opacity: 1;
}
.tcrn-shell-menu .tcrn-nav-item__content {
  display: block;
  min-inline-size: 0;
  overflow: hidden;
}
/* A row's label is one line (C7; TCRN-DS-SUB-154): the cut (nowrap, ellipsis, overflow hidden,
   min-width 0) and the title are the base rule's and NavItem's, as for every item (TCRN-DS-SUB-192).
   Here the label is a flex row, so the next-level mark sits after the text, and the text span
   inside truncates itself. */
.tcrn-shell-menu .tcrn-nav-item__label {
  display: flex;
  align-items: center;
  gap: var(--tcrn-space-1h);
}
.tcrn-shell-menu__text {
  min-inline-size: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tcrn-shell-menu__sub {
  flex: 0 0 auto;
  color: var(--tcrn-color-ink-3);
}
/* Published07 search is a complete carrier: icon track, flexible native text
   track, and independent intrinsic shortcut track. The carrier owns its wash and
   full focus ring; ProductShellSearch forwards clicks in its padding/icon/hint
   to the same native input. Published06 retains its separate full-width input. */
.tcrn-product-shell-search .tcrn-search-input {
  --tcrn-search-input-block-size: var(--tcrn-shell-srch-h);
  --tcrn-search-input-leading-track: var(--tcrn-icon-size-lg);
  --tcrn-search-input-icon-size: var(--tcrn-icon-size-md);
  --tcrn-search-input-column-gap: var(--tcrn-space-2);
  grid-template-columns: var(--tcrn-search-input-leading-track) minmax(0, 1fr) auto;
  box-sizing: border-box;
  column-gap: var(--tcrn-search-input-column-gap);
  block-size: var(--tcrn-search-input-block-size);
  padding: 0 var(--tcrn-search-input-padding-inline);
  border-radius: var(--tcrn-radius-control);
  background: var(--tcrn-color-wash);
  color: var(--tcrn-color-ink-3);
  cursor: text;
}
.tcrn-product-shell-search .tcrn-search-input:where(:focus-within, :has([data-tcrn-preview-state~="focus"])) {
  background: var(--tcrn-color-panel);
  box-shadow: var(--tcrn-focus-ring);
  outline: 2px solid transparent;
  outline-offset: 2px;
}
.tcrn-product-shell-search .tcrn-search-input:has(input:disabled) {
  background: var(--tcrn-color-dis);
  box-shadow: inset 0 0 0 1px var(--tcrn-color-line-2);
  cursor: not-allowed;
}
.tcrn-product-shell-search .tcrn-search-input__icon {
  position: static;
  grid-area: 1 / 1;
  transform: none;
}
.tcrn-product-shell-search .tcrn-search-input .tcrn-search-input__control {
  grid-area: 1 / 2;
  min-inline-size: 0;
  block-size: 100%;
  padding: 0;
  border-radius: 0;
  outline: 0;
  background: transparent;
  box-shadow: none;
  color: var(--tcrn-color-ink-2);
  font-size: 13px;
  font-weight: 400;
  line-height: 1.5;
  letter-spacing: normal;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tcrn-product-shell-search .tcrn-search-input .tcrn-search-input__control:disabled {
  color: var(--tcrn-color-ink-3);
}
.tcrn-product-shell-search .tcrn-search-input__shortcut {
  position: static;
  inset: auto;
  grid-area: 1 / 3;
  display: block;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  color: var(--tcrn-color-ink-2);
  font-family: var(--tcrn-type-family-mono);
  font-size: 10.5px;
  font-weight: 400;
  line-height: 1.5;
  letter-spacing: normal;
  white-space: nowrap;
  transform: none;
}
.tcrn-shell-dropdown__search .tcrn-search-input__shortcut {
  font-size: 10px;
  font-weight: 500;
}
.tcrn-shell-dropdown__search .tcrn-search-input .tcrn-search-input__control {
  font-size: 12.5px;
  font-weight: 500;
}
.tcrn-shell-menu .tcrn-product-shell-search__results {
  position: static;
  display: flex;
  flex-direction: column;
  gap: var(--tcrn-space-0h);
  inline-size: auto;
  max-block-size: none;
  margin: var(--tcrn-space-1h) 0 0;
  padding: 0;
  overflow: visible;
  border: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}
.tcrn-shell-menu .tcrn-product-shell-search__results[hidden] {
  display: none;
}
.tcrn-shell-menu .tcrn-product-shell-search__result {
  --tcrn-pair-fill-d: transparent;
  --tcrn-pair-ink-d: var(--tcrn-color-ink-2);
  --tcrn-pair-fill-h: var(--tcrn-color-hover);
  --tcrn-pair-ink-h: var(--tcrn-color-ink);
  --tcrn-pair-edge-d: 0 0 #0000;
  --tcrn-pair-edge-f: var(--tcrn-focus-ring);
  --tcrn-pair-fill: var(--tcrn-pair-fill-d);
  --tcrn-pair-ink: var(--tcrn-pair-ink-d);
  --tcrn-pair-edge: var(--tcrn-pair-edge-d);
  display: grid;
  grid-template-columns: minmax(0, auto) minmax(0, 1fr);
  align-items: center;
  column-gap: var(--tcrn-space-2h);
  min-inline-size: 0;
  block-size: var(--tcrn-shell-row-h);
  padding: 0 var(--tcrn-space-1) 0 var(--tcrn-space-2);
  border-radius: var(--tcrn-radius-control);
  background: var(--tcrn-pair-fill);
  color: var(--tcrn-pair-ink);
  box-shadow: var(--tcrn-pair-edge);
  font-size: 12.5px;
  white-space: nowrap;
}
.tcrn-shell-menu .tcrn-product-shell-search__result:where(:hover, [data-tcrn-preview-state~="hover"]) {
  --tcrn-pair-fill: var(--tcrn-pair-fill-h);
  --tcrn-pair-ink: var(--tcrn-pair-ink-h);
}
.tcrn-shell-menu .tcrn-product-shell-search__result:where(:focus-visible) {
  --tcrn-pair-edge: var(--tcrn-pair-edge-f);
}
.tcrn-shell-menu .tcrn-product-shell-search__result:where(:focus-visible) {
  outline: 2px solid transparent;
  outline-offset: 2px;
}
.tcrn-shell-menu .tcrn-product-shell-search__result strong,
.tcrn-shell-menu .tcrn-product-shell-search__result span {
  min-inline-size: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tcrn-shell-menu .tcrn-product-shell-search__result strong {
  font-weight: var(--tcrn-type-weight-medium);
}
.tcrn-shell-menu .tcrn-product-shell-search__result span {
  color: var(--tcrn-color-ink-2);
  font-size: 11.5px;
}
.tcrn-shell-menu__pbar {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: var(--tcrn-space-3);
  min-inline-size: 0;
  block-size: calc(var(--tcrn-shell-pbar-h) + var(--tcrn-space-2));
  margin: var(--tcrn-space-1h) 0 0;
  padding: 0 var(--tcrn-space-2);
  border-top: 1px solid var(--tcrn-color-line);
}
.tcrn-shell-menu__crumbs {
  display: flex;
  flex: 0 1 auto;
  align-items: center;
  gap: var(--tcrn-space-1h);
  min-inline-size: 0;
  overflow: hidden;
  color: var(--tcrn-color-ink-2);
  font-size: 11.5px;
  line-height: var(--tcrn-type-line-control);
  white-space: nowrap;
}
.tcrn-shell-menu__crumbs-label {
  flex: 0 1 auto;
  min-inline-size: 0;
  overflow: hidden;
  color: var(--tcrn-color-ink-3);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tcrn-shell-menu__crumb {
  min-inline-size: 0;
  overflow: hidden;
  color: var(--tcrn-color-ink-2);
  font-weight: var(--tcrn-type-weight-medium);
  text-decoration: none;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tcrn-shell-menu__crumb--current {
  color: var(--tcrn-color-ink);
  font-weight: var(--tcrn-type-weight-strong);
}
.tcrn-shell-menu__crumb-sep {
  flex: 0 0 auto;
  color: var(--tcrn-color-ink-3);
}
/* The bar places the lockup; its side-rail sizes are the brand tier of brand.css.ts, which the
   lockup takes through its data-lockup="lkr" hook (TCRN-DS-SUB-144). */
.tcrn-shell-menu__lockup {
  flex: 0 0 auto;
  margin-inline-start: auto;
  padding: var(--tcrn-space-1h) var(--tcrn-space-1);
}
@container tcrn-shell (min-width: 1024px) {
  .tcrn-shell-menu .tcrn-shell-menu__col--pinned {
    display: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .tcrn-shell-menu__panel,
  .tcrn-shell-menu .tcrn-shell-menu__cascade {
    animation: none;
  }
  .tcrn-shell-menu .tcrn-nav-item {
    transition: none;
  }
}`,Qv=`
.tcrn-shell-menu.tcrn-shell-dropdown {
  position: fixed;
  grid-template-columns: var(--tcrn-shell-drop-w);
  inline-size: var(--tcrn-shell-drop-w);
  margin-top: var(--tcrn-shell-menu-gap);
}
.tcrn-shell-dropdown[data-cascade-side="start"] {
  direction: rtl;
}
.tcrn-shell-dropdown__panel,
.tcrn-shell-dropdown__col {
  direction: ltr;
}
.tcrn-shell-dropdown__panel {
  display: flex;
  flex-direction: column;
  gap: var(--tcrn-space-0h);
  min-inline-size: 0;
  max-block-size: calc(100vh - var(--tcrn-shell-strip-h));
  margin: 0;
  padding: var(--tcrn-space-1h);
  overflow: hidden;
  border-radius: var(--tcrn-radius-panel);
  background: var(--tcrn-color-panel);
  box-shadow: var(--tcrn-elevation-s3);
  color: var(--tcrn-color-ink-2);
  animation: tcrn-shell-menu-enter var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease) both;
}
.tcrn-shell-dropdown .tcrn-shell-dropdown__search {
  margin: 0 0 var(--tcrn-space-1);
}
.tcrn-shell-dropdown__search .tcrn-search-input {
  --tcrn-search-input-block-size: var(--tcrn-shell-drop-srch-h);
  --tcrn-search-input-padding-inline: var(--tcrn-space-2);
  --tcrn-search-input-icon-size: var(--tcrn-icon-size-sm);
  --tcrn-search-input-leading-track: var(--tcrn-icon-size-sm);
  --tcrn-search-input-column-gap: var(--tcrn-space-1h);
}
.tcrn-shell-dropdown__list {
  display: flex;
  flex: 0 1 auto;
  flex-direction: column;
  gap: var(--tcrn-space-0h);
  min-inline-size: 0;
  min-block-size: 0;
  overflow-x: hidden;
  overflow-y: auto;
}
.tcrn-shell-dropdown .tcrn-product-shell-search__result {
  padding-inline-start: var(--tcrn-space-2h);
}
@media (prefers-reduced-motion: reduce) {
  .tcrn-shell-dropdown__panel {
    animation: none;
  }
}`,$v=`
.tcrn-product-shell {
  container-type: inline-size;
  container-name: tcrn-shell;
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: var(--tcrn-shell-strip-h) minmax(0, 1fr);
  block-size: 100dvh;
  min-inline-size: 0;
  overflow: clip;
  background: var(--tcrn-color-bg);
  color: var(--tcrn-color-ink);
  font-family: var(--tcrn-type-family-ui);
  font-size: var(--tcrn-type-size-ui);
  line-height: var(--tcrn-type-line-ui);
  letter-spacing: 0;
}
.tcrn-product-shell[data-product-shell-top-banner="present"] {
  grid-template-rows: var(--tcrn-shell-strip-h) auto minmax(0, 1fr);
}
.tcrn-product-shell__top-banner {
  min-inline-size: 0;
  margin: 0 var(--tcrn-space-3) var(--tcrn-space-2);
}
.tcrn-shell-strip {
  display: flex;
  align-items: center;
  min-inline-size: 0;
  block-size: var(--tcrn-shell-strip-h);
  margin: 0;
  padding: 0 var(--tcrn-space-3);
  border: 0;
  background: none;
}
.tcrn-shell-pins--end {
  margin-inline-start: auto;
}
.tcrn-shell-strip__divider {
  flex: 0 0 auto;
  inline-size: 1px;
  block-size: var(--tcrn-space-4);
  margin: 0 var(--tcrn-shell-pin-gap);
  background: var(--tcrn-color-line-2);
}
.tcrn-shell-strip__divider + .tcrn-shell-cluster {
  margin-inline-start: 0;
}
@container tcrn-shell (max-width: 1023px) {
  .tcrn-shell-strip__divider {
    display: none;
  }
  .tcrn-shell-strip__divider + .tcrn-shell-cluster {
    margin-inline-start: auto;
  }
}
.tcrn-nav-item[aria-disabled="true"] {
  background: var(--tcrn-color-dis);
  color: var(--tcrn-color-ink-3);
  cursor: not-allowed;
}
.tcrn-nav-item__disabled-reason {
  min-inline-size: 0;
  overflow: hidden;
  color: var(--tcrn-color-ink-3);
  font-size: var(--tcrn-type-size-meta);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tcrn-nav-item__external {
  flex: 0 0 auto;
  color: var(--tcrn-color-ink-3);
}
.tcrn-shell-theme-toggle:not([data-current-theme="halloween"]) [data-theme-icon="halloween"],
.tcrn-shell-theme-toggle[data-current-theme="halloween"] [data-theme-icon="light"],
.tcrn-shell-theme-toggle[data-current-theme="halloween"] [data-theme-icon="dark"] {
  opacity: 0;
}
.tcrn-shell-cluster {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: var(--tcrn-space-1h);
  block-size: var(--tcrn-control-height-lg);
  min-inline-size: 0;
  margin-inline-start: auto;
}
.tcrn-shell-cluster > .tcrn-product-shell__header-actions {
  flex-wrap: nowrap;
}
.tcrn-shell-bell {
  --tcrn-pair-fill: var(--tcrn-pair-fill-d);
  --tcrn-pair-ink: var(--tcrn-pair-ink-d);
  --tcrn-pair-edge: var(--tcrn-pair-edge-d);
  --tcrn-pair-fill-d: transparent;
  --tcrn-pair-ink-d: var(--tcrn-color-ink-2);
  --tcrn-pair-edge-d: 0 0 #0000;
  --tcrn-pair-fill-h: var(--tcrn-color-wash);
  --tcrn-pair-ink-h: var(--tcrn-color-ink);
  --tcrn-pair-edge-h: 0 0 #0000;
  --tcrn-pair-edge-f: var(--tcrn-focus-ring);
  position: relative;
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  inline-size: var(--tcrn-control-height-md);
  block-size: var(--tcrn-control-height-md);
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: var(--tcrn-radius-control);
  background: var(--tcrn-pair-fill);
  color: var(--tcrn-pair-ink);
  box-shadow: var(--tcrn-pair-edge);
  cursor: pointer;
  transition:
    background-color var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease),
    color var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease),
    box-shadow var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease);
}
.tcrn-shell-bell__dot {
  position: absolute;
  inset-block-start: calc((var(--tcrn-control-height-md) - var(--tcrn-icon-size-lg)) / 2 + 1px);
  inset-inline-end: calc((var(--tcrn-control-height-md) - var(--tcrn-icon-size-lg)) / 2 + 1px);
  inline-size: var(--tcrn-space-1h);
  block-size: var(--tcrn-space-1h);
  border-radius: var(--tcrn-radius-pill);
  background: var(--tcrn-color-red);
  box-shadow: 0 0 0 var(--tcrn-space-0h) var(--tcrn-color-bg);
}
.tcrn-shell-avatar {
  --tcrn-pair-fill: var(--tcrn-pair-fill-d);
  --tcrn-pair-ink: var(--tcrn-pair-ink-d);
  --tcrn-pair-edge: var(--tcrn-pair-edge-d);
  --tcrn-pair-fill-d: var(--tcrn-color-av-bg);
  --tcrn-pair-ink-d: var(--tcrn-color-av-ink);
  --tcrn-pair-edge-d: inset 0 0 0 1px var(--tcrn-color-line);
  --tcrn-pair-edge-f: inset 0 0 0 1px var(--tcrn-color-line), var(--tcrn-focus-ring);
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  inline-size: var(--tcrn-control-height-sm);
  block-size: var(--tcrn-control-height-sm);
  margin: 0;
  padding: 0;
  overflow: hidden;
  border: 0;
  border-radius: var(--tcrn-radius-pill);
  background: var(--tcrn-pair-fill);
  color: var(--tcrn-pair-ink);
  box-shadow: var(--tcrn-pair-edge);
  font-family: var(--tcrn-type-family-ui);
  font-size: var(--tcrn-type-size-caption);
  font-weight: var(--tcrn-type-weight-medium);
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
}
.tcrn-shell-bell:where(:hover, [data-tcrn-preview-state="hover"]) {
  --tcrn-pair-fill: var(--tcrn-pair-fill-h);
  --tcrn-pair-ink: var(--tcrn-pair-ink-h);
  --tcrn-pair-edge: var(--tcrn-pair-edge-h);
}
.tcrn-shell-bell:where(:focus-visible, [data-tcrn-preview-state="focus"]),
.tcrn-shell-avatar:where(:focus-visible, [data-tcrn-preview-state="focus"]) {
  --tcrn-pair-edge: var(--tcrn-pair-edge-f);
}
.tcrn-shell-bell:focus-visible,
.tcrn-shell-avatar:focus-visible {
  outline: 2px solid transparent;
  outline-offset: 2px;
}
.tcrn-shell-account {
  position: relative;
  display: inline-flex;
  flex: 0 0 auto;
}
.tcrn-shell-account__panel {
  position: absolute;
  inset-block-start: calc(100% + var(--tcrn-shell-menu-gap));
  inset-inline-end: 0;
  z-index: var(--tcrn-z-popover);
  display: flex;
  flex-direction: column;
  gap: var(--tcrn-space-1);
  inline-size: var(--tcrn-shell-drop-w);
  max-block-size: calc(100vh - var(--tcrn-shell-strip-h));
  margin: 0;
  padding: var(--tcrn-space-1h);
  overflow-x: hidden;
  overflow-y: auto;
  border-radius: var(--tcrn-radius-panel);
  background: var(--tcrn-color-panel);
  box-shadow: var(--tcrn-elevation-s3);
  color: var(--tcrn-color-ink-2);
}
.tcrn-shell-account__who {
  display: grid;
  gap: var(--tcrn-space-0h);
  min-inline-size: 0;
  margin: 0;
  padding: var(--tcrn-space-1) var(--tcrn-space-2h);
}
.tcrn-shell-account__who b,
.tcrn-shell-account__who span,
.tcrn-shell-account__heading {
  min-inline-size: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tcrn-shell-account__who b {
  color: var(--tcrn-color-ink);
  font-weight: var(--tcrn-type-weight-strong);
}
.tcrn-shell-account__who span,
.tcrn-shell-account__heading {
  color: var(--tcrn-color-ink-3);
  font-size: var(--tcrn-type-size-meta);
}
.tcrn-shell-account__products {
  display: flex;
  flex-direction: column;
  gap: var(--tcrn-space-0h);
  min-inline-size: 0;
  padding-block-start: var(--tcrn-space-1);
  border-block-start: 1px solid var(--tcrn-color-line);
}
.tcrn-shell-account__heading {
  padding: var(--tcrn-space-1) var(--tcrn-space-2h);
}
.tcrn-shell-account__products .tcrn-nav-item {
  min-block-size: var(--tcrn-shell-row-h);
}
.tcrn-shell-account__prefs {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--tcrn-space-2);
  min-inline-size: 0;
  padding: var(--tcrn-space-1) var(--tcrn-space-1) 0;
  border-block-start: 1px solid var(--tcrn-color-line);
}
.tcrn-product-shell__paper {
  display: flex;
  flex-direction: column;
  min-inline-size: 0;
  min-block-size: 0;
  margin: 0 var(--tcrn-space-3) var(--tcrn-space-3);
  overflow: hidden;
  border-radius: var(--tcrn-radius-paper);
  background: var(--tcrn-color-panel);
  box-shadow: var(--tcrn-elevation-s1);
}
/* The paper's scrolling region takes keyboard focus to be scrolled (TCRN-DS-SUB-146), and the paper
   clips its overflow, so an outward ring there is cut whole (TCRN-DS-SUB-182, WCAG 2.4.7). Its focus
   edge pair is the G+ focus ring read inward: the ring's own tokens, a surface gap of space-0h at
   the paper's edge, then the accent ring to space-1, as inset shadows, with a transparent outline
   at a negative offset for forced colours, so the whole ring lies inside the region's border box
   and so inside the paper. The region takes the paper's corners, so the ring follows the paper's
   curve. The focus state switches the pair only and writes no colour (C2). */
.tcrn-product-shell__paper > .tcrn-product-shell__main {
  --tcrn-pair-edge-d: 0 0 #0000;
  --tcrn-pair-edge-f: inset 0 0 0 var(--tcrn-space-0h) var(--tcrn-color-surface), inset 0 0 0 var(--tcrn-space-1) var(--tcrn-color-acc);
  --tcrn-pair-edge: var(--tcrn-pair-edge-d);
  flex: 1 1 auto;
  /* 07b .ts-content: the paper owns the page inset, including its PageHeader. */
  display: flex;
  flex-direction: column;
  gap: var(--tcrn-space-2h);
  padding: var(--tcrn-space-3h) calc(2 * var(--tcrn-space-3h)) var(--tcrn-space-3);
  min-block-size: 0;
  overflow: auto;
  overscroll-behavior: contain;
  border-radius: inherit;
  box-shadow: var(--tcrn-pair-edge);
}
.tcrn-product-shell__paper > .tcrn-product-shell__main:where(:focus-visible) {
  --tcrn-pair-edge: var(--tcrn-pair-edge-f);
}
@container tcrn-shell (max-width: 390px) {
  /* 07b .scr.ts.m .ts-content keeps the phone paper at 12px / 16px. */
  .tcrn-product-shell__paper > .tcrn-product-shell__main {
    padding: var(--tcrn-space-3) var(--tcrn-space-4);
  }
}
.tcrn-product-shell__paper > .tcrn-product-shell__main:where(:focus-visible) {
  outline: 2px solid transparent;
  outline-offset: -2px;
}
/* The published 01/07 --focus is the surface gap plus accent ring. Generic focus
   consumes that actual token; controls and shell parts keep their own state tables. */
.tcrn-product-shell :where(:focus-visible):not(.tcrn-button, .tcrn-link-button, .tcrn-link, .tcrn-input, .tcrn-select, .tcrn-checkbox, .tcrn-radio-group__control, .tcrn-switch__control):not(:where(.tcrn-shell-brand, .tcrn-shell-pins__item, .tcrn-shell-menu .tcrn-nav-item, .tcrn-nav-item-row > .tcrn-nav-pin, .tcrn-shell-menu .tcrn-product-shell-search__result, .tcrn-shell-bell, .tcrn-shell-avatar, .tcrn-product-shell__paper > .tcrn-product-shell__main)) {
  outline: 2px solid transparent;
  outline-offset: 2px;
  box-shadow: var(--tcrn-focus-ring);
}
/* The Sheet's scroll region stays reachable even when it has no navigation rows. Its
   inset focus edge remains inside the scrolling box, including in a standalone Sheet. */
.tcrn-shell-menu .tcrn-shell-sheet__list {
  --tcrn-pair-edge-f: inset 0 0 0 var(--tcrn-space-0h) var(--tcrn-color-surface), inset 0 0 0 var(--tcrn-space-1) var(--tcrn-color-acc);
}
.tcrn-shell-menu .tcrn-shell-sheet__list:where(:focus-visible) {
  box-shadow: var(--tcrn-pair-edge-f);
  outline: 2px solid transparent;
  outline-offset: -2px;
}
@media (prefers-reduced-motion: reduce) {
  .tcrn-shell-bell {
    transition: none;
  }
}`,Xv=`
@media (prefers-reduced-motion: no-preference) {
  .tcrn-shell-menu[data-shell-fade] > :is(.tcrn-shell-menu__panel, .tcrn-shell-menu__cascade) {
    animation: none;
    opacity: 1;
    transition: opacity var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease);
  }
  @starting-style {
    .tcrn-shell-menu[data-shell-fade] > :is(.tcrn-shell-menu__panel, .tcrn-shell-menu__cascade) {
      opacity: 0;
    }
  }
  .tcrn-shell-menu[data-shell-closing] > :is(.tcrn-shell-menu__panel, .tcrn-shell-menu__cascade) {
    opacity: 0;
    pointer-events: none;
  }
}
@media (prefers-reduced-motion:reduce){.tcrn-shell-brand,.tcrn-shell-pins__item,.tcrn-shell-menu,.tcrn-shell-menu *,.tcrn-shell-dropdown,.tcrn-shell-dropdown *,.tcrn-shell-bell,.tcrn-shell-avatar{transition-duration:0s;animation-duration:0s;animation-iteration-count:0}}
@media (prefers-reduced-motion: reduce) {
  .tcrn-shell-menu[data-shell-closing] {
    display: none;
  }
}
`;var Zv=`
.tcrn-shell-intro {
  position: fixed;
  inset: 0;
  z-index: var(--tcrn-z-overlay);
  display: grid;
  place-items: center;
  pointer-events: none;
}
.tcrn-shell-intro:where([data-intro-phase="move"], [data-intro-phase="rise"]) {
  pointer-events: none;
}
.tcrn-shell-intro__card {
  min-inline-size: 0;
  max-inline-size: 100%;
}
.tcrn-shell-intro__mark {
  position: fixed;
  margin: 0;
  transform-origin: 0 0;
}
`;var Fv=`
.tcrn-shell-menu.tcrn-shell-sheet {
  display: contents;
}
.tcrn-shell-sheet__scrim {
  position: fixed;
  inset: 0;
  z-index: var(--tcrn-z-overlay);
  background: color-mix(in srgb, var(--tcrn-color-ink) 20%, transparent);
  animation: tcrn-shell-menu-enter var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease) both;
}
.tcrn-shell-sheet__panel {
  --tcrn-shell-row-h: var(--tcrn-shell-touch);
  --tcrn-shell-srch-h: var(--tcrn-shell-touch);
  position: fixed;
  inset-inline: 0;
  inset-block-end: 0;
  z-index: var(--tcrn-z-overlay);
  display: flex;
  flex-direction: column;
  gap: var(--tcrn-space-0h);
  min-inline-size: 0;
  max-block-size: min(84%, calc(100% - var(--tcrn-shell-strip-h)));
  margin: 0;
  padding: var(--tcrn-space-2) var(--tcrn-space-2) var(--tcrn-space-3);
  overflow: hidden;
  border-radius: var(--tcrn-radius-paper) var(--tcrn-radius-paper) 0 0;
  background: var(--tcrn-color-panel);
  box-shadow: var(--tcrn-elevation-s3);
  color: var(--tcrn-color-ink);
  animation: tcrn-shell-menu-enter var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease) both;
}
.tcrn-shell-sheet__grab {
  flex: 0 0 auto;
  inline-size: calc(3 * var(--tcrn-space-3));
  block-size: var(--tcrn-space-1);
  margin: var(--tcrn-space-0h) auto var(--tcrn-space-2);
  border-radius: var(--tcrn-radius-pill);
  background: var(--tcrn-color-line-2);
}
.tcrn-shell-sheet__list {
  display: flex;
  flex: 0 1 auto;
  flex-direction: column;
  gap: var(--tcrn-space-0h);
  min-block-size: 0;
  margin-inline: calc(-1 * var(--tcrn-space-2));
  padding-inline: var(--tcrn-space-2);
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
}
.tcrn-shell-sheet .tcrn-shell-sheet__group {
  display: flex;
  flex-direction: column;
  gap: var(--tcrn-space-0h);
  min-inline-size: 0;
}
.tcrn-shell-sheet .tcrn-nav-item {
  grid-template-columns: calc(var(--tcrn-icon-size-md) + var(--tcrn-space-1h)) minmax(0, 1fr);
  padding-inline-start: var(--tcrn-space-2);
}
.tcrn-shell-sheet .tcrn-nav-item[data-nav-item-has-icon="false"] > .tcrn-nav-item__content {
  grid-column: 2;
}
.tcrn-shell-sheet .tcrn-nav-pin::after {
  content: "";
  position: absolute;
  inset: calc(-1 * var(--tcrn-space-2h));
}
@media (prefers-reduced-motion: no-preference) {
  .tcrn-shell-menu[data-shell-fade] > .tcrn-shell-sheet__panel,
  .tcrn-shell-sheet__scrim[data-shell-fade] {
    animation: none;
    opacity: 1;
    transition: opacity var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease);
  }
  @starting-style {
    .tcrn-shell-menu[data-shell-fade] > .tcrn-shell-sheet__panel,
    .tcrn-shell-sheet__scrim[data-shell-fade] {
      opacity: 0;
    }
  }
  .tcrn-shell-menu[data-shell-closing] > .tcrn-shell-sheet__panel,
  .tcrn-shell-sheet__scrim[data-shell-closing] {
    opacity: 0;
    pointer-events: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .tcrn-shell-sheet__scrim,
  .tcrn-shell-sheet__panel {
    animation: none;
  }
  .tcrn-shell-sheet__scrim[data-shell-closing] {
    display: none;
  }
}`;var Jv=`
:where([data-tcrn-root]){box-sizing:border-box;color:var(--tcrn-color-ink);font:400 13px/20px var(--tcrn-type-family-ui);font-variant-numeric:tabular-nums;background:var(--tcrn-color-bg)}
:where([data-tcrn-root]) *,:where([data-tcrn-root]) *:before,:where([data-tcrn-root]) *:after{box-sizing:border-box}
.tcrn-heading{min-width:0}
.tcrn-text--body{font-size:13px;line-height:20px}
.tcrn-highlight-text{font:inherit;letter-spacing:inherit;color:inherit}
.tcrn-sr-only,.tcrn-live-region{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.tcrn-product-shell{min-width:0;min-height:100vh;background:var(--tcrn-color-bg);color:var(--tcrn-color-ink);font:400 13px/20px var(--tcrn-type-family-ui)}

.tcrn-shell-grain{position:absolute;inset:0;width:100%;height:100%;opacity:var(--tcrn-texture-grain-opacity);mix-blend-mode:var(--tcrn-texture-grain-blend);pointer-events:none;z-index:0}
.tcrn-skip-link{position:absolute;left:12px;top:6px;padding:4px 10px;border-radius:8px;background:var(--tcrn-color-panel);color:var(--tcrn-color-ink);transform:translateY(-200%);z-index:4}
.tcrn-skip-link:focus{transform:none;box-shadow:var(--tcrn-focus-ring)}
.tcrn-button.tcrn-shell-theme-toggle{position:relative;display:inline-grid;place-items:center}
.tcrn-shell-theme-toggle__icon{grid-area:1/1;display:flex;align-items:center;justify-content:center;transition:opacity var(--tcrn-motion-duration-move) var(--tcrn-motion-ease)}
.tcrn-shell-theme-toggle[data-current-theme="light"] [data-theme-icon="dark"],.tcrn-shell-theme-toggle[data-current-theme="dark"] [data-theme-icon="light"]{opacity:0}
.tcrn-shell-locale-menu{position:relative;min-width:0}
.tcrn-shell-locale-menu__trigger,.tcrn-shell-locale-menu__option{display:flex;align-items:center;gap:8px;height:32px;padding:0 10px;border:0;border-radius:8px;background:transparent;color:var(--tcrn-color-ink-2);font:500 12.5px/20px var(--tcrn-type-family-ui);cursor:pointer;white-space:nowrap}
.tcrn-shell-locale-menu__trigger:hover,.tcrn-shell-locale-menu__option:hover{background:var(--tcrn-color-hover);color:var(--tcrn-color-ink)}
.tcrn-shell-locale-menu__option[aria-selected="true"]{background:var(--tcrn-color-wash);color:var(--tcrn-color-ink);font-weight:600}
.tcrn-shell-locale-menu__panel{position:absolute;right:0;top:calc(100% + 6px);width:240px;padding:6px;background:var(--tcrn-color-panel);border-radius:12px;box-shadow:var(--tcrn-elevation-s3);display:flex;flex-direction:column;gap:2px;z-index:3}
.tcrn-shell-locale-menu__panel[hidden]{display:none}
@media (prefers-reduced-motion:reduce){.tcrn-shell-theme-toggle__icon{transition:none}}
.tcrn-page-header{display:flex;flex-direction:column;gap:10px;min-width:0}
.tcrn-page-header__body{display:flex;align-items:flex-end;gap:14px;min-width:0;border-bottom:1px solid var(--tcrn-color-line-2);padding-bottom:12px}
.tcrn-page-header__description{margin:0}
.tcrn-page-header__meta{padding-bottom:4px;flex:none;white-space:nowrap}
.tcrn-page-header__lead{flex:1;min-width:0}
.tcrn-page-header .tcrn-page-header__title{line-height:1.1;letter-spacing:-.005em}
.tcrn-page-header__content{flex:1;min-width:0}
.tcrn-page-header__actions{display:flex;align-items:center;gap:8px;flex:none}
.tcrn-breadcrumb{display:flex;align-items:center;gap:6px;min-width:0;color:var(--tcrn-color-ink-3);font-size:12px;white-space:nowrap}
.tcrn-breadcrumb ol{display:flex;align-items:center;gap:6px;min-width:0;margin:0;padding:0;list-style:none}
.tcrn-breadcrumb__separator{flex:none}
.tcrn-breadcrumb__item{display:inline-flex;align-items:center;gap:6px;min-width:0}
.tcrn-breadcrumb a{color:var(--tcrn-color-ink-2);text-decoration:none}
.tcrn-breadcrumb__crumb{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.tcrn-nav-group{display:flex;flex-direction:column;gap:2px;min-width:0}
.tcrn-nav-group__items{display:flex;flex-direction:column;gap:2px;min-width:0}
.tcrn-nav-group__label{display:grid;grid-template-columns:minmax(0,1fr) 24px;column-gap:10px;align-items:center;min-width:0;height:28px;padding:0 4px 0 8px;margin-top:6px;color:var(--tcrn-color-ink-3)}
.tcrn-nav-group__label-text{margin:0;font:500 10px/16px var(--tcrn-type-family-ui);letter-spacing:.14em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* 07 .ts-it paints once across the text and reserved pin slot. Its accessible
   package rendition uses sibling link/button nodes, so the wrapper owns that carrier. */
.tcrn-nav-item-row{--tcrn-pair-row-fill-d:transparent;--tcrn-pair-row-fill-h:var(--tcrn-color-hover);--tcrn-pair-row-fill-s:var(--tcrn-color-wash);--tcrn-pair-row-ink-d:var(--tcrn-color-ink-2);--tcrn-pair-row-ink-h:var(--tcrn-color-ink);--tcrn-pair-row-ink-s:var(--tcrn-color-ink);--tcrn-pair-row-edge-d:0 0 #0000;--tcrn-pair-row-edge-f:var(--tcrn-focus-ring);--tcrn-pair-row-edge:var(--tcrn-pair-row-edge-d);--tcrn-pair-row-fill:var(--tcrn-pair-row-fill-d);--tcrn-pair-row-ink:var(--tcrn-pair-row-ink-d);display:grid;grid-template-columns:minmax(0,1fr) 24px;align-items:center;column-gap:0;min-width:0;padding-inline-end:4px;border-radius:8px;box-shadow:var(--tcrn-pair-row-edge);font-weight:500;color:var(--tcrn-pair-row-ink);background:var(--tcrn-pair-row-fill)}
.tcrn-nav-item{display:flex;align-items:center;gap:10px;min-width:0;height:var(--tcrn-shell-row-h);padding:0 4px 0 8px;border:0;border-radius:8px;background:transparent;color:inherit;text-decoration:none;text-align:left;font:500 12.5px/20px var(--tcrn-type-family-ui);white-space:nowrap}
.tcrn-nav-item__content,.tcrn-nav-item__label{display:inline-flex;align-items:center;gap:6px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tcrn-nav-item-row:where(:hover,:has(>.tcrn-nav-item[data-tcrn-preview-state~="hover"])){--tcrn-pair-row-fill:var(--tcrn-pair-row-fill-h);--tcrn-pair-row-ink:var(--tcrn-pair-row-ink-h)}
.tcrn-nav-item-row:where(:has(>[aria-current="page"]),:has(>[aria-expanded="true"])){--tcrn-pair-row-fill:var(--tcrn-pair-row-fill-s);--tcrn-pair-row-ink:var(--tcrn-pair-row-ink-s);font-weight:600}
.tcrn-nav-item-row:where(:has(>.tcrn-nav-item:focus-visible),:has(>.tcrn-nav-pin:focus-visible),:has(>.tcrn-nav-item[data-tcrn-preview-state~="focus"])){--tcrn-pair-row-edge:var(--tcrn-pair-row-edge-f);outline:2px solid transparent;outline-offset:2px}
.tcrn-nav-pin{display:inline-flex;align-items:center;justify-content:center;justify-self:end;width:24px;height:24px;padding:0;border:0;border-radius:6px;background:transparent;color:var(--tcrn-color-ink-3);opacity:0;cursor:pointer}
.tcrn-nav-pin>.tcrn-icon{width:16px;height:16px}
.tcrn-nav-item-row:hover .tcrn-nav-pin,.tcrn-nav-item-row:focus-within .tcrn-nav-pin,.tcrn-nav-group__label:hover .tcrn-nav-pin,.tcrn-nav-group__label:focus-within .tcrn-nav-pin,.tcrn-nav-pin[aria-pressed="true"],.tcrn-nav-pin:focus-visible{opacity:1}
.tcrn-nav-pin[aria-pressed="true"]{color:var(--tcrn-color-acc)}
.tcrn-nav-pin[aria-pressed="true"] .tcrn-icon>path:first-child{fill:currentColor}
.tcrn-nav-pin:hover{background:var(--tcrn-color-wash)}
/* 07a/07b: paper Tabs use a 1px ink underline; selected lists/table rows use wash. */
.tcrn-tabs{display:flex;flex-direction:column;gap:12px;min-width:0}
.tcrn-tabs--panel,.tcrn-tabs__panel{min-width:0}
.tcrn-tabs__list{display:flex;gap:18px;border-bottom:1px solid var(--tcrn-color-line);min-width:0}
.tcrn-tabs__tab{position:relative;display:inline-flex;align-items:center;gap:6px;padding:4px 0 9px;border:0;border-radius:0;background:transparent;color:var(--tcrn-color-ink-3);font:500 12.5px/20px var(--tcrn-type-family-ui);text-decoration:none;white-space:nowrap;cursor:pointer}
.tcrn-tabs__tab[aria-selected="true"],.tcrn-tabs__tab[aria-current="page"]{color:var(--tcrn-color-ink);font-weight:600}
.tcrn-tabs__tab[aria-selected="true"]:after,.tcrn-tabs__tab[aria-current="page"]:after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:1px;background:var(--tcrn-color-rule)}
.tcrn-tabs__label{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
`,Wv=`
.tcrn-shell-menu .tcrn-nav-item-row>.tcrn-nav-item{background:transparent}
.tcrn-doc-content{width:min(100%,1040px);margin-inline:auto;display:flex;flex-direction:column;gap:22px;min-width:0}
.tcrn-doc-section{display:flex;flex-direction:column;gap:14px;min-width:0}
.tcrn-doc-themes{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:24px;align-items:start}
.tcrn-doc-pane{display:flex;flex-direction:column;gap:14px;min-width:0;padding:24px 28px 28px;border-radius:14px;background:var(--tcrn-color-bg);color:var(--tcrn-color-ink);box-shadow:var(--tcrn-elevation-s1)}
.tcrn-doc-paper{display:flex;flex-direction:column;gap:14px;min-width:0;padding:16px 18px;border-radius:var(--tcrn-radius-panel);background:var(--tcrn-color-panel);box-shadow:var(--tcrn-elevation-s1);--tcrn-color-surface:var(--tcrn-color-panel)}
.tcrn-doc-row{display:flex;align-items:center;gap:14px;flex-wrap:wrap;min-width:0}
.tcrn-doc-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:14px 18px;min-width:0}
.tcrn-doc-label{display:flex;flex-direction:column;gap:5px;min-width:0;color:var(--tcrn-color-ink);font-size:12.5px;font-weight:500}
.tcrn-doc-hint{min-width:0;font-size:11.5px;line-height:16px;color:var(--tcrn-color-ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tcrn-doc-table{width:100%;table-layout:fixed;border-collapse:collapse;font-size:12.5px}
.tcrn-doc-table th{height:30px;text-align:left;padding:0 10px;font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--tcrn-color-ink-3);font-weight:500;border-bottom:1px solid var(--tcrn-color-line-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tcrn-doc-table td{height:38px;padding:0 10px;border-bottom:1px solid var(--tcrn-color-line);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--tcrn-color-ink-2)}
.tcrn-doc-table tr[aria-selected="true"] td{background:var(--tcrn-color-wash);color:var(--tcrn-color-ink)}
.tcrn-doc-code{font:400 11.5px/16px var(--tcrn-type-family-mono);color:var(--tcrn-color-ink-2);overflow-wrap:anywhere}
.tcrn-doc-swatch{display:inline-block;width:12px;height:12px;border-radius:3px;vertical-align:middle;margin-right:6px;box-shadow:inset 0 0 0 1px var(--tcrn-color-line-2)}
.tcrn-doc-shell-frame{position:relative;min-width:0;height:640px;overflow:auto;background:var(--tcrn-color-bg);border-radius:14px;box-shadow:var(--tcrn-elevation-s1)}
/* Formal 07 .scr desktop scenes are1240 wide, with scrolling in the specimen host.
   The normal document content keeps its published1040 limit; phone scenes stay390. */
.tcrn-doc-shell-frame>.tcrn-product-shell{width:1240px;min-width:1240px;height:640px;min-height:0}
.tcrn-doc-shell-frame[data-phone]>.tcrn-product-shell{width:390px;min-width:390px}
.tcrn-doc-shell-frame[data-phone]{width:390px;max-width:100%}
.tcrn-doc-source{font:400 11px/16px var(--tcrn-type-family-mono);color:var(--tcrn-color-ink-3);overflow-wrap:anywhere}
 .tcrn-product-shell__paper{--tcrn-color-surface:var(--tcrn-color-panel)}
.tcrn-doc-roster-name{font-size:12.5px;line-height:1.2;font-weight:500;color:var(--tcrn-color-ink)}
.tcrn-doc-status{display:inline-flex;align-items:center;gap:7px;font-size:12px;color:var(--tcrn-color-ink-2);white-space:nowrap}
.tcrn-doc-status i{width:6px;height:6px;border-radius:50%;background:currentColor}
.tcrn-doc-status--ok{color:var(--tcrn-color-ok)}
.tcrn-doc-status--warn{color:var(--tcrn-color-warn)}
.tcrn-doc-handle{font-family:var(--tcrn-type-family-mono);font-size:11.5px;color:var(--tcrn-color-ink-3)}
.tcrn-doc-table .tcrn-doc-date{font-family:var(--tcrn-type-family-mono);font-size:11.5px}
.tcrn-doc-table th:last-child,.tcrn-doc-table td:last-child{text-align:right}
.tcrn-doc-roster-table{width:calc(100% + 16px);margin:0 -8px}
.tcrn-doc-roster-table th:first-child,.tcrn-doc-roster-table td:first-child{padding-left:8px}
.tcrn-doc-roster-table th:last-child,.tcrn-doc-roster-table td:last-child{padding-right:8px}
.tcrn-doc-shell-sub{font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--tcrn-color-ink-3);font-weight:500;white-space:nowrap}
.tcrn-breadcrumb [aria-current="page"]{color:var(--tcrn-color-ink);font-weight:600}
.tcrn-doc-selected-row{display:flex;align-items:center;height:36px;padding:0 10px;background:var(--tcrn-color-wash);color:var(--tcrn-color-ink);font-weight:600;border-radius:6px}
.tcrn-doc-error{display:flex;align-items:center;gap:5px;min-width:0;font:400 11.5px/16px var(--tcrn-type-family-ui);color:var(--tcrn-color-bad)}
/* The message text shrinks beside the decorative icon; its flex parent cannot
   ellipsize an anonymous text item. Keep clipping away from labels/controls. */
.tcrn-doc-error__text{display:block;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tcrn-doc-error>.tcrn-icon{flex-shrink:0}
.tcrn-doc-intro-lockup>.tcrn-brand-mark{width:128px;height:128px}
.tcrn-doc-api pre{white-space:pre-wrap;max-width:100%;margin:0}
.tcrn-doc-api{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;border-bottom:1px solid var(--tcrn-color-line);padding-block:12px}
`;var eb=`
/* Surface and Divider */
.tcrn-surface {
  --tcrn-pair-surface-fill: var(--tcrn-color-panel);
  --tcrn-pair-surface-ink: var(--tcrn-color-ink);
  --tcrn-pair-surface-edge: var(--tcrn-elevation-s1);
  --tcrn-color-surface: var(--tcrn-color-panel);
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: var(--tcrn-space-3h);
  min-inline-size: 0;
  padding: var(--tcrn-space-4);
  border-radius: var(--tcrn-radius-panel);
  background-color: var(--tcrn-pair-surface-fill);
  color: var(--tcrn-pair-surface-ink);
  box-shadow: var(--tcrn-pair-surface-edge);
}
.tcrn-surface__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--tcrn-space-3);
  flex-wrap: wrap;
  min-inline-size: 0;
}
.tcrn-surface__head-content {
  flex: 1 1 auto;
  min-inline-size: 0;
}
.tcrn-surface__head-actions {
  display: inline-flex;
  align-items: center;
  gap: var(--tcrn-space-2);
  flex: 0 0 auto;
  min-inline-size: 0;
}
.tcrn-divider {
  box-sizing: border-box;
  inline-size: 100%;
  block-size: 1px;
  margin: 0;
  border: 0;
  background-color: var(--tcrn-color-line);
}
/* AppStatusBar */
.tcrn-app-status-bar {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--tcrn-space-2h);
  flex-wrap: wrap;
  min-inline-size: 0;
  padding: var(--tcrn-space-2) var(--tcrn-space-3);
  border-radius: var(--tcrn-radius-control);
  background-color: var(--tcrn-color-panel-2);
  color: var(--tcrn-color-ink-2);
  box-shadow: inset 0 0 0 1px var(--tcrn-color-line);
  font-size: var(--tcrn-type-size-meta);
  line-height: var(--tcrn-type-line-caption);
}
.tcrn-app-status-bar__command {
  font-family: var(--tcrn-type-family-mono);
  color: var(--tcrn-color-ink);
}
.tcrn-app-status-bar__state {
  flex: 1 1 auto;
  min-inline-size: 0;
}
.tcrn-app-status-bar__action {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
}
/* CollapsibleRegion and DisclosurePanel */
.tcrn-collapsible-region {
  box-sizing: border-box;
  min-inline-size: 0;
}
.tcrn-collapsible-region[data-expanded="false"],
.tcrn-collapsible-region[hidden] {
  display: none;
}
.tcrn-collapsible-region__inner {
  display: flex;
  flex-direction: column;
  gap: var(--tcrn-space-2h);
  min-inline-size: 0;
}
.tcrn-disclosure-panel {
  display: flex;
  flex-direction: column;
  gap: var(--tcrn-space-2h);
  min-inline-size: 0;
}
.tcrn-disclosure-panel__title {
  margin: 0;
}
/* SettingsLayout: 1040px centred paper composition with container-query collapse */
.tcrn-settings-layout {
  box-sizing: border-box;
  inline-size: min(100%, 1040px);
  margin-inline: auto;
  min-inline-size: 0;
}
.tcrn-settings-layout__frame {
  container-type: inline-size;
  container-name: tcrn-settings-layout;
  inline-size: 100%;
  min-inline-size: 0;
}
.tcrn-settings-layout__grid {
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr);
  gap: var(--tcrn-space-4);
  align-items: start;
  min-inline-size: 0;
}
.tcrn-settings-layout__nav {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: var(--tcrn-space-0h);
  min-inline-size: 0;
  padding: var(--tcrn-space-2);
  border-radius: var(--tcrn-radius-panel);
  background-color: var(--tcrn-color-panel-2);
  box-shadow: inset 0 0 0 1px var(--tcrn-color-line);
}
.tcrn-settings-layout__content {
  container-type: inline-size;
  container-name: tcrn-settings-content;
  display: flex;
  flex-direction: column;
  gap: var(--tcrn-space-4);
  min-inline-size: 0;
}
.tcrn-settings-layout__host-switcher {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--tcrn-space-3);
  flex-wrap: wrap;
  min-inline-size: 0;
  padding: var(--tcrn-space-3) var(--tcrn-space-3h);
  border-radius: var(--tcrn-radius-panel);
  background-color: var(--tcrn-color-panel-2);
  box-shadow: inset 0 0 0 1px var(--tcrn-color-line);
}
.tcrn-settings-layout__form {
  display: flex;
  flex-direction: column;
  gap: var(--tcrn-space-3h);
  min-inline-size: 0;
}
@container tcrn-settings-layout (max-width: 720px) {
  .tcrn-settings-layout__grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
/* PageHierarchy */
.tcrn-page-hierarchy {
  display: flex;
  flex-direction: column;
  gap: var(--tcrn-space-4);
  min-inline-size: 0;
}
.tcrn-page-hierarchy__header,
.tcrn-page-hierarchy__section-tabs,
.tcrn-page-hierarchy__lower-content,
.tcrn-page-hierarchy__content {
  min-inline-size: 0;
}
.tcrn-page-hierarchy__third-level-frame {
  container-type: inline-size;
  container-name: tcrn-page-hierarchy;
  inline-size: 100%;
  min-inline-size: 0;
}
.tcrn-page-hierarchy__third-level {
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr);
  gap: var(--tcrn-space-4);
  align-items: start;
  min-inline-size: 0;
}
.tcrn-page-hierarchy__local-navigation {
  min-inline-size: 0;
}
@container tcrn-page-hierarchy (max-width: 720px) {
  .tcrn-page-hierarchy__third-level {
    grid-template-columns: minmax(0, 1fr);
  }
}
/* SplitView: equal-height dual columns with container-query collapse */
.tcrn-split-view-frame {
  container-type: inline-size;
  container-name: tcrn-split-view;
  inline-size: 100%;
  min-inline-size: 0;
}
.tcrn-split-view {
  display: grid;
  grid-template-columns: minmax(260px, 0.92fr) minmax(0, 1.08fr);
  align-items: stretch;
  gap: var(--tcrn-space-4);
  min-inline-size: 0;
}
.tcrn-split-view--compact {
  gap: var(--tcrn-space-3);
}
.tcrn-split-view--comfortable {
  gap: var(--tcrn-space-4);
}
.tcrn-split-view--dense {
  gap: var(--tcrn-space-2);
}
.tcrn-split-view__list,
.tcrn-split-view__detail {
  display: flex;
  flex-direction: column;
  min-inline-size: 0;
  min-block-size: 100%;
}
.tcrn-split-view__list > :only-child,
.tcrn-split-view__detail > :only-child {
  flex: 1 1 auto;
}
@container tcrn-split-view (max-width: 720px) {
  .tcrn-split-view {
    grid-template-columns: minmax(0, 1fr);
  }
  .tcrn-split-view[data-detail-populated="false"] > .tcrn-split-view__detail {
    display: none;
  }
  .tcrn-split-view[data-detail-populated="true"] > .tcrn-split-view__detail {
    order: -1;
  }
}
/* SegmentedNav: pill track and raised active segment without underline */
.tcrn-tabs.tcrn-tabs--segmented,
.tcrn-segmented-nav {
  box-sizing: border-box;
  display: inline-flex;
  flex-direction: row;
  align-items: center;
  gap: var(--tcrn-space-0h);
  inline-size: fit-content;
  max-inline-size: 100%;
  min-inline-size: 0;
  padding: var(--tcrn-space-0h);
  border: 0;
  border-radius: var(--tcrn-radius-control);
  background-color: var(--tcrn-color-wash);
}
.tcrn-tabs.tcrn-tabs--segmented .tcrn-tabs__tab,
.tcrn-segmented-nav .tcrn-tabs__tab {
  --tcrn-pair-seg-fill-d: transparent;
  --tcrn-pair-seg-fill-h: var(--tcrn-color-hover);
  --tcrn-pair-seg-fill-s: var(--tcrn-color-panel);
  --tcrn-pair-seg-ink-d: var(--tcrn-color-ink-2);
  --tcrn-pair-seg-ink-h: var(--tcrn-color-ink);
  --tcrn-pair-seg-ink-s: var(--tcrn-color-ink);
  --tcrn-pair-seg-edge-d: 0 0 #0000;
  --tcrn-pair-seg-edge-s: var(--tcrn-elevation-s1);
  --tcrn-pair-seg-edge-f: var(--tcrn-focus-ring);
  --tcrn-pair-seg-fill: var(--tcrn-pair-seg-fill-d);
  --tcrn-pair-seg-ink: var(--tcrn-pair-seg-ink-d);
  --tcrn-pair-seg-edge: var(--tcrn-pair-seg-edge-d);
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-inline-size: 0;
  block-size: var(--tcrn-control-height-sm);
  padding: 0 var(--tcrn-control-padding-md);
  border: 0;
  border-radius: var(--tcrn-radius-sm);
  background-color: var(--tcrn-pair-seg-fill);
  color: var(--tcrn-pair-seg-ink);
  box-shadow: var(--tcrn-pair-seg-edge);
  font-family: var(--tcrn-type-family-ui);
  font-size: var(--tcrn-type-size-control-sm);
  font-weight: var(--tcrn-type-weight-medium);
  line-height: var(--tcrn-type-line-ui);
  transition:
    background-color var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease),
    color var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease),
    box-shadow var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease);
}
.tcrn-tabs.tcrn-tabs--segmented .tcrn-tabs__tab:where(:hover, [data-tcrn-preview-state="hover"]),
.tcrn-segmented-nav .tcrn-tabs__tab:where(:hover, [data-tcrn-preview-state="hover"]) {
  --tcrn-pair-seg-fill: var(--tcrn-pair-seg-fill-h);
  --tcrn-pair-seg-ink: var(--tcrn-pair-seg-ink-h);
}
.tcrn-tabs.tcrn-tabs--segmented .tcrn-tabs__tab:where([aria-current="page"], [aria-selected="true"], [data-selected="true"]),
.tcrn-segmented-nav .tcrn-tabs__tab:where([aria-current="page"], [aria-selected="true"], [data-selected="true"]) {
  --tcrn-pair-seg-fill: var(--tcrn-pair-seg-fill-s);
  --tcrn-pair-seg-ink: var(--tcrn-pair-seg-ink-s);
  --tcrn-pair-seg-edge: var(--tcrn-pair-seg-edge-s);
  font-weight: var(--tcrn-type-weight-strong);
}
.tcrn-tabs.tcrn-tabs--segmented .tcrn-tabs__tab:where(:focus-visible, [data-tcrn-preview-state="focus"]),
.tcrn-segmented-nav .tcrn-tabs__tab:where(:focus-visible, [data-tcrn-preview-state="focus"]) {
  --tcrn-pair-seg-edge: var(--tcrn-pair-seg-edge-f);
  outline: 2px solid transparent;
  outline-offset: 2px;
}
.tcrn-tabs.tcrn-tabs--segmented .tcrn-tabs__tab:where([aria-current="page"], [aria-selected="true"], [data-selected="true"]):where(:focus-visible, [data-tcrn-preview-state="focus"]),
.tcrn-segmented-nav .tcrn-tabs__tab:where([aria-current="page"], [aria-selected="true"], [data-selected="true"]):where(:focus-visible, [data-tcrn-preview-state="focus"]) {
  --tcrn-pair-seg-edge: var(--tcrn-focus-ring), var(--tcrn-elevation-s1);
}
.tcrn-tabs.tcrn-tabs--segmented .tcrn-tabs__tab::after,
.tcrn-tabs.tcrn-tabs--segmented .tcrn-tabs__tab[aria-selected="true"]::after,
.tcrn-tabs.tcrn-tabs--segmented .tcrn-tabs__tab[aria-current="page"]::after,
.tcrn-segmented-nav .tcrn-tabs__tab::after,
.tcrn-segmented-nav .tcrn-tabs__tab[aria-selected="true"]::after,
.tcrn-segmented-nav .tcrn-tabs__tab[aria-current="page"]::after {
  display: none;
  content: none;
}
@media (prefers-reduced-motion: reduce) {
  .tcrn-tabs.tcrn-tabs--segmented .tcrn-tabs__tab,
  .tcrn-segmented-nav .tcrn-tabs__tab {
    transition: none;
  }
}
`;var tb=`
.tcrn-badge,
.tcrn-inline-alert,
.tcrn-environment-banner,
.tcrn-state-surface {
  --tcrn-pair-fill: var(--tcrn-color-wash);
  --tcrn-pair-ink: var(--tcrn-color-ink-2);
  --tcrn-pair-edge: inset 0 0 0 1px var(--tcrn-color-line);
}

.tcrn-badge--neutral,
.tcrn-inline-alert--neutral,
.tcrn-environment-banner--neutral,
.tcrn-state-surface--neutral {
  --tcrn-pair-fill: var(--tcrn-color-wash);
  --tcrn-pair-ink: var(--tcrn-color-ink-2);
  --tcrn-pair-edge: inset 0 0 0 1px var(--tcrn-color-line);
}

.tcrn-badge--positive,
.tcrn-inline-alert--positive,
.tcrn-environment-banner--positive,
.tcrn-state-surface--positive {
  --tcrn-pair-fill: var(--tcrn-color-ok-bg);
  --tcrn-pair-ink: var(--tcrn-color-ok);
  --tcrn-pair-edge: inset 0 0 0 1px var(--tcrn-color-line);
}

.tcrn-badge--warning,
.tcrn-inline-alert--warning,
.tcrn-environment-banner--warning,
.tcrn-state-surface--warning {
  --tcrn-pair-fill: var(--tcrn-color-warn-bg);
  --tcrn-pair-ink: var(--tcrn-color-warn);
  --tcrn-pair-edge: inset 0 0 0 1px var(--tcrn-color-line);
}

.tcrn-badge--danger,
.tcrn-inline-alert--danger,
.tcrn-environment-banner--danger,
.tcrn-state-surface--danger {
  --tcrn-pair-fill: var(--tcrn-color-bad-bg);
  --tcrn-pair-ink: var(--tcrn-color-bad);
  --tcrn-pair-edge: inset 0 0 0 1px var(--tcrn-color-line);
}

.tcrn-badge--accent,
.tcrn-inline-alert--accent,
.tcrn-environment-banner--accent,
.tcrn-state-surface--accent {
  --tcrn-pair-fill: var(--tcrn-color-acc-bg);
  --tcrn-pair-ink: var(--tcrn-color-acc);
  --tcrn-pair-edge: inset 0 0 0 1px var(--tcrn-color-line);
}

.tcrn-badge {
  display: inline-flex;
  align-items: center;
  gap: var(--tcrn-space-1);
  max-width: 100%;
  min-width: 0;
  padding: var(--tcrn-space-0h) var(--tcrn-space-2);
  border-radius: var(--tcrn-radius-pill);
  background: var(--tcrn-pair-fill);
  color: var(--tcrn-pair-ink);
  box-shadow: var(--tcrn-pair-edge);
  font-family: var(--tcrn-type-family-ui);
  font-size: var(--tcrn-type-size-meta);
  font-weight: var(--tcrn-type-weight-medium);
  line-height: var(--tcrn-type-line-caption);
  white-space: nowrap;
}

.tcrn-badge__label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tcrn-badge--wrap,
.tcrn-badge--wrap .tcrn-badge__label {
  white-space: normal;
  overflow: visible;
  text-overflow: clip;
}

.tcrn-status-dot {
  --tcrn-pair-ink: var(--tcrn-color-ink-2);
  --tcrn-pair-dot: var(--tcrn-color-ink-3);
  display: inline-flex;
  align-items: center;
  gap: var(--tcrn-space-1h);
  min-width: 0;
  color: var(--tcrn-pair-ink);
  font-family: var(--tcrn-type-family-ui);
  font-size: var(--tcrn-type-size-meta);
  font-weight: var(--tcrn-type-weight-medium);
  line-height: var(--tcrn-type-line-ui);
}

.tcrn-status-dot--neutral {
  --tcrn-pair-ink: var(--tcrn-color-ink-2);
  --tcrn-pair-dot: var(--tcrn-color-ink-3);
}

.tcrn-status-dot--positive {
  --tcrn-pair-ink: var(--tcrn-color-ok);
  --tcrn-pair-dot: var(--tcrn-color-ok);
}

.tcrn-status-dot--warning {
  --tcrn-pair-ink: var(--tcrn-color-warn);
  --tcrn-pair-dot: var(--tcrn-color-warn);
}

.tcrn-status-dot--danger {
  --tcrn-pair-ink: var(--tcrn-color-bad);
  --tcrn-pair-dot: var(--tcrn-color-bad);
}

.tcrn-status-dot--accent {
  --tcrn-pair-ink: var(--tcrn-color-acc);
  --tcrn-pair-dot: var(--tcrn-color-acc);
}

.tcrn-status-dot--unlabelled {
  gap: 0;
}

.tcrn-status-dot__dot {
  flex: 0 0 auto;
  inline-size: var(--tcrn-space-1h);
  block-size: var(--tcrn-space-1h);
  border-radius: var(--tcrn-radius-pill);
  background: var(--tcrn-pair-dot);
}

.tcrn-status-dot__label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tcrn-inline-alert {
  display: flex;
  align-items: flex-start;
  gap: var(--tcrn-space-2);
  min-width: 0;
  padding: var(--tcrn-space-2) var(--tcrn-space-3);
  border-radius: var(--tcrn-radius-control);
  background: var(--tcrn-pair-fill);
  color: var(--tcrn-pair-ink);
  box-shadow: var(--tcrn-pair-edge);
  font-size: var(--tcrn-type-size-ui);
  line-height: var(--tcrn-type-line-ui);
}

.tcrn-environment-banner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--tcrn-space-2);
  min-width: 0;
  padding: var(--tcrn-space-2) var(--tcrn-space-3);
  border-radius: var(--tcrn-radius-control);
  background: var(--tcrn-pair-fill);
  color: var(--tcrn-pair-ink);
  box-shadow: var(--tcrn-pair-edge);
  font-size: var(--tcrn-type-size-meta);
  line-height: var(--tcrn-type-line-ui);
}

.tcrn-state-surface {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--tcrn-space-2);
  min-width: 0;
  padding: var(--tcrn-space-4);
  border-radius: var(--tcrn-radius-panel);
  background: var(--tcrn-pair-fill);
  color: var(--tcrn-pair-ink);
  box-shadow: var(--tcrn-pair-edge);
}

.tcrn-state-surface__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--tcrn-pair-ink);
}

.tcrn-state-surface__title {
  margin: 0;
  color: var(--tcrn-color-ink);
}

.tcrn-state-surface__description {
  margin: 0;
  color: var(--tcrn-color-ink-2);
}

.tcrn-state-surface__action {
  display: flex;
  flex-wrap: wrap;
  gap: var(--tcrn-space-2);
  margin-top: var(--tcrn-space-1);
}
`;var nb=`
.tcrn-card {
  --tcrn-pair-fill: var(--tcrn-color-panel);
  --tcrn-pair-ink: var(--tcrn-color-ink);
  --tcrn-pair-edge: inset 0 0 0 1px var(--tcrn-color-line-2);
  display: flex;
  flex-direction: column;
  gap: var(--tcrn-space-2);
  min-width: 0;
  padding: var(--tcrn-space-3) var(--tcrn-space-4);
  border-radius: var(--tcrn-radius-panel);
  background: var(--tcrn-pair-fill);
  color: var(--tcrn-pair-ink);
  box-shadow: var(--tcrn-pair-edge);
}

.tcrn-card--neutral {
  --tcrn-pair-fill: var(--tcrn-color-panel);
  --tcrn-pair-edge: inset 0 0 0 1px var(--tcrn-color-line-2);
}

.tcrn-card--raised {
  --tcrn-pair-fill: var(--tcrn-color-panel);
  --tcrn-pair-edge: var(--tcrn-elevation-s1);
}

.tcrn-card--quiet {
  --tcrn-pair-fill: var(--tcrn-color-wash);
  --tcrn-pair-edge: 0 0 #0000;
}

.tcrn-card--interactive {
  cursor: pointer;
  transition:
    background-color var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease),
    box-shadow var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease);
}

.tcrn-card--interactive:hover {
  --tcrn-pair-fill: var(--tcrn-color-hover);
}

.tcrn-card--interactive:focus-visible {
  outline: 2px solid transparent;
  outline-offset: 2px;
  box-shadow: var(--tcrn-focus-ring);
}

.tcrn-avatar {
  --tcrn-pair-fill: var(--tcrn-color-av-bg);
  --tcrn-pair-ink: var(--tcrn-color-av-ink);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  inline-size: var(--tcrn-control-height-md);
  block-size: var(--tcrn-control-height-md);
  border-radius: var(--tcrn-radius-pill);
  background: var(--tcrn-pair-fill);
  color: var(--tcrn-pair-ink);
  font-family: var(--tcrn-type-family-ui);
  font-size: var(--tcrn-type-size-meta);
  font-weight: var(--tcrn-type-weight-strong);
  line-height: 1;
  overflow: hidden;
  user-select: none;
}

.tcrn-avatar--sm,
.tcrn-avatar--small {
  inline-size: var(--tcrn-control-height-sm);
  block-size: var(--tcrn-control-height-sm);
  font-size: var(--tcrn-type-size-caption);
}

.tcrn-avatar--md,
.tcrn-avatar--medium {
  inline-size: var(--tcrn-control-height-md);
  block-size: var(--tcrn-control-height-md);
  font-size: var(--tcrn-type-size-meta);
}

.tcrn-avatar--lg,
.tcrn-avatar--large {
  inline-size: var(--tcrn-control-height-lg);
  block-size: var(--tcrn-control-height-lg);
  font-size: var(--tcrn-type-size-ui);
}

.tcrn-avatar__image {
  inline-size: 100%;
  block-size: 100%;
  object-fit: cover;
  display: block;
}

.tcrn-avatar__initials {
  font-weight: var(--tcrn-type-weight-strong);
  line-height: 1;
}

.tcrn-stat-card {
  --tcrn-pair-fill: var(--tcrn-color-panel);
  --tcrn-pair-ink: var(--tcrn-color-ink);
  --tcrn-pair-edge: inset 0 0 0 1px var(--tcrn-color-line-2);
  display: flex;
  flex-direction: column;
  gap: var(--tcrn-space-1);
  min-width: 0;
  padding: var(--tcrn-space-3) var(--tcrn-space-4);
  border-radius: var(--tcrn-radius-panel);
  background: var(--tcrn-pair-fill);
  color: var(--tcrn-pair-ink);
  box-shadow: var(--tcrn-pair-edge);
}

.tcrn-stat-card--neutral {
  --tcrn-pair-fill: var(--tcrn-color-panel);
  --tcrn-pair-ink: var(--tcrn-color-ink);
}

.tcrn-stat-card--positive {
  --tcrn-pair-fill: var(--tcrn-color-ok-bg);
  --tcrn-pair-ink: var(--tcrn-color-ok);
}

.tcrn-stat-card--warning {
  --tcrn-pair-fill: var(--tcrn-color-warn-bg);
  --tcrn-pair-ink: var(--tcrn-color-warn);
}

.tcrn-stat-card--danger {
  --tcrn-pair-fill: var(--tcrn-color-bad-bg);
  --tcrn-pair-ink: var(--tcrn-color-bad);
}

.tcrn-stat-card--accent {
  --tcrn-pair-fill: var(--tcrn-color-acc-bg);
  --tcrn-pair-ink: var(--tcrn-color-acc);
}

.tcrn-stat-card__label {
  color: var(--tcrn-color-ink-3);
  font-size: var(--tcrn-type-size-meta);
  font-weight: var(--tcrn-type-weight-medium);
}

.tcrn-stat-card__value {
  color: var(--tcrn-pair-ink);
  font-size: var(--tcrn-type-size-heading-2);
  font-weight: var(--tcrn-type-weight-strong);
  line-height: var(--tcrn-type-line-heading-2);
  font-variant-numeric: tabular-nums;
}

.tcrn-stat-card__note {
  color: var(--tcrn-color-ink-2);
  font-size: var(--tcrn-type-size-meta);
}

.tcrn-table-shell {
  display: block;
  width: 100%;
  min-width: 0;
  max-width: 100%;
  overflow-x: auto;
  border-radius: var(--tcrn-radius-panel);
  background: var(--tcrn-color-panel);
  box-shadow: inset 0 0 0 1px var(--tcrn-color-line-2);
}

.tcrn-table-shell:focus-visible {
  outline: 2px solid transparent;
  outline-offset: 2px;
  box-shadow: var(--tcrn-focus-ring);
}

.tcrn-table-shell__head,
.tcrn-table-shell__row {
  display: grid;
  grid-template-columns: var(--tcrn-table-shell-columns);
  min-width: var(--tcrn-table-shell-min-width, 100%);
  align-items: center;
  gap: var(--tcrn-space-2);
  padding: var(--tcrn-space-2) var(--tcrn-space-3);
}

.tcrn-table-shell__head {
  border-bottom: 1px solid var(--tcrn-color-line-2);
  color: var(--tcrn-color-ink-3);
  font-size: var(--tcrn-type-size-caption);
  font-weight: var(--tcrn-type-weight-medium);
  letter-spacing: var(--tcrn-type-tracking-caps);
  text-transform: uppercase;
}

.tcrn-table-shell__row {
  border-bottom: 1px solid var(--tcrn-color-line);
  color: var(--tcrn-color-ink-2);
  font-size: var(--tcrn-type-size-ui);
}

.tcrn-table-shell__row:last-child {
  border-bottom: 0;
}

.tcrn-table-shell__row[data-selected="true"] {
  background: var(--tcrn-color-wash);
  color: var(--tcrn-color-ink);
}

.tcrn-table-shell__cell,
.tcrn-table-shell__head > span {
  min-width: 0;
  overflow-wrap: anywhere;
}

.tcrn-table-shell__cell[data-align="center"],
.tcrn-table-shell__head > span[data-align="center"] {
  text-align: center;
  justify-self: center;
}

.tcrn-table-shell__cell[data-align="end"],
.tcrn-table-shell__head > span[data-align="end"] {
  text-align: end;
  justify-self: end;
}

.tcrn-table-shell__select-header,
.tcrn-table-shell__cell--select {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.tcrn-table-shell__empty-row {
  display: block;
}

.tcrn-table-shell__empty {
  padding: var(--tcrn-space-4);
  color: var(--tcrn-color-ink-3);
  text-align: center;
}

.tcrn-table-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--tcrn-space-2);
  min-width: 0;
}

.tcrn-filter-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--tcrn-space-1h);
  min-width: 0;
}

.tcrn-table-toolbar__chip,
.tcrn-table-toolbar__collapse,
.tcrn-table-toolbar__clear-selection {
  display: inline-flex;
  align-items: center;
  height: var(--tcrn-control-height-sm);
  padding: 0 var(--tcrn-control-padding-sm);
  border: 0;
  border-radius: var(--tcrn-radius-pill);
  background: var(--tcrn-color-wash);
  color: var(--tcrn-color-ink-2);
  font-family: var(--tcrn-type-family-ui);
  font-size: var(--tcrn-type-size-control-sm);
  cursor: pointer;
}

.tcrn-table-toolbar__chip[aria-pressed="true"] {
  background: var(--tcrn-color-acc-bg);
  color: var(--tcrn-color-acc);
  font-weight: var(--tcrn-type-weight-medium);
}

.tcrn-table-toolbar__bulk {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--tcrn-space-2);
  padding: var(--tcrn-space-1) var(--tcrn-space-2);
  border-radius: var(--tcrn-radius-control);
  background: var(--tcrn-color-acc-bg);
  color: var(--tcrn-color-acc);
}

.tcrn-table-toolbar__selected-count {
  font-size: var(--tcrn-type-size-meta);
  font-weight: var(--tcrn-type-weight-medium);
}

.tcrn-table-toolbar__count {
  margin-inline-start: auto;
  color: var(--tcrn-color-ink-3);
  font-size: var(--tcrn-type-size-meta);
}

.tcrn-record-table {
  display: flex;
  flex-direction: column;
  min-width: 0;
  max-width: 100%;
  border-radius: var(--tcrn-radius-panel);
  background: var(--tcrn-color-panel);
  box-shadow: inset 0 0 0 1px var(--tcrn-color-line-2);
  overflow: hidden;
}

.tcrn-record-table__head {
  display: flex;
  align-items: center;
  gap: var(--tcrn-space-2);
  padding: var(--tcrn-space-2) var(--tcrn-space-3);
  border-bottom: 1px solid var(--tcrn-color-line-2);
  color: var(--tcrn-color-ink-3);
  font-size: var(--tcrn-type-size-meta);
}

.tcrn-record-table__row-item {
  display: flex;
  align-items: center;
  gap: var(--tcrn-space-2);
  padding-inline-start: var(--tcrn-space-3);
  border-bottom: 1px solid var(--tcrn-color-line);
}

.tcrn-record-table__row-item > .tcrn-record-row {
  flex: 1;
  border-bottom: 0;
}

.tcrn-record-table__row-item[data-selected="true"] {
  background: var(--tcrn-color-wash);
}

.tcrn-record-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--tcrn-space-2) var(--tcrn-space-3);
  min-width: 0;
  padding: var(--tcrn-space-2h) var(--tcrn-space-3);
  border-bottom: 1px solid var(--tcrn-color-line);
  color: var(--tcrn-color-ink);
  text-decoration: none;
}

.tcrn-record-row:last-child {
  border-bottom: 0;
}

.tcrn-record-row[data-selected="true"] {
  background: var(--tcrn-color-wash);
}

.tcrn-record-row__summary {
  display: flex;
  flex-direction: column;
  gap: var(--tcrn-space-0h);
  min-width: 0;
  flex: 1;
}

.tcrn-record-row__meta,
.tcrn-record-row__relationships {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--tcrn-space-1h);
  min-width: 0;
}

.tcrn-record-table--compact,
.tcrn-record-table--comfortable,
.tcrn-record-table--dense {
  min-width: 0;
}

.tcrn-record-table__checkbox {
  flex: 0 0 auto;
}

.tcrn-record-table__select-label {
  color: var(--tcrn-color-ink-2);
  font-size: var(--tcrn-type-size-meta);
}

.tcrn-record-row--compact {
  padding: var(--tcrn-space-2) var(--tcrn-space-3);
}

.tcrn-record-row--comfortable {
  padding: var(--tcrn-space-3) var(--tcrn-space-3h);
}

.tcrn-record-row--dense {
  padding: var(--tcrn-space-1h) var(--tcrn-space-2h);
}

.tcrn-record-row__id {
  display: inline-flex;
  align-items: center;
  gap: var(--tcrn-space-1h);
  min-width: 0;
}

.tcrn-record-row__field {
  display: inline-flex;
  align-items: baseline;
  gap: var(--tcrn-space-1);
  color: var(--tcrn-color-ink-2);
  font-size: var(--tcrn-type-size-meta);
}

.tcrn-relationship-chip {
  display: inline-flex;
  align-items: center;
  gap: var(--tcrn-space-1);
  padding: var(--tcrn-space-0h) var(--tcrn-space-2);
  border-radius: var(--tcrn-radius-pill);
  background: var(--tcrn-color-wash);
  color: var(--tcrn-color-ink-2);
  font-size: var(--tcrn-type-size-caption);
  text-decoration: none;
}

.tcrn-relationship-chip--neutral {
  color: var(--tcrn-color-ink-2);
}

.tcrn-relationship-chip--positive {
  background: var(--tcrn-color-ok-bg);
  color: var(--tcrn-color-ok);
}

.tcrn-relationship-chip--warning {
  background: var(--tcrn-color-warn-bg);
  color: var(--tcrn-color-warn);
}

.tcrn-relationship-chip--danger {
  background: var(--tcrn-color-bad-bg);
  color: var(--tcrn-color-bad);
}

.tcrn-relationship-chip__label {
  color: var(--tcrn-color-ink-3);
}

.tcrn-relationship-chip__target {
  font-family: var(--tcrn-type-family-mono);
}

.tcrn-stage-pipeline--compact {
  gap: var(--tcrn-space-2);
}

.tcrn-stage-pipeline--comfortable {
  gap: var(--tcrn-space-3);
}

.tcrn-stage-pipeline--dense {
  gap: var(--tcrn-space-1h);
}

.tcrn-machine-token-cell {
  display: inline-flex;
  align-items: center;
  min-width: 0;
}

.tcrn-machine-token {
  display: inline-flex;
  align-items: center;
  gap: var(--tcrn-space-1);
  min-width: 0;
  padding: var(--tcrn-space-0h) var(--tcrn-space-1h);
  border-radius: var(--tcrn-radius-sm);
  background: var(--tcrn-color-wash);
  color: var(--tcrn-color-ink-2);
  font-family: var(--tcrn-type-family-mono);
  font-size: var(--tcrn-type-size-caption);
  line-height: var(--tcrn-type-line-caption);
}

.tcrn-machine-token--compact {
  padding: 0 var(--tcrn-space-1);
}

.tcrn-machine-token__value {
  font-family: inherit;
  font-size: inherit;
  color: var(--tcrn-color-ink);
}

.tcrn-machine-token__label {
  color: var(--tcrn-color-ink-3);
  font-family: var(--tcrn-type-family-ui);
}

.tcrn-machine-token__link {
  color: var(--tcrn-color-acc);
  text-decoration: none;
}

.tcrn-machine-token__copy {
  flex: 0 0 auto;
}

.tcrn-key-value-list {
  display: grid;
  gap: var(--tcrn-space-2);
  margin: 0;
  min-width: 0;
}

.tcrn-key-value-list > div {
  display: grid;
  grid-template-columns: minmax(120px, max-content) minmax(0, 1fr);
  gap: var(--tcrn-space-2) var(--tcrn-space-4);
  align-items: baseline;
  padding-bottom: var(--tcrn-space-2);
  border-bottom: 1px solid var(--tcrn-color-line);
  min-width: 0;
}

.tcrn-key-value-list > div:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}

.tcrn-key-value-list dt {
  color: var(--tcrn-color-ink-3);
  font-size: var(--tcrn-type-size-meta);
  font-weight: var(--tcrn-type-weight-medium);
}

.tcrn-key-value-list dd {
  margin: 0;
  min-width: 0;
  color: var(--tcrn-color-ink);
  overflow-wrap: anywhere;
}

.tcrn-stage-pipeline {
  display: flex;
  flex-direction: column;
  gap: var(--tcrn-space-3);
  min-width: 0;
  max-width: 100%;
}

.tcrn-stage-pipeline__references {
  display: flex;
  flex-wrap: wrap;
  gap: var(--tcrn-space-1);
  min-width: 0;
}

.tcrn-raw-payload {
  display: flex;
  flex-direction: column;
  min-width: 0;
  max-width: 100%;
  border-radius: var(--tcrn-radius-panel);
  background: var(--tcrn-color-panel-2);
  box-shadow: inset 0 0 0 1px var(--tcrn-color-line-2);
  overflow: hidden;
}

.tcrn-raw-payload__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--tcrn-space-2);
  padding: var(--tcrn-space-2) var(--tcrn-space-3);
  border-bottom: 1px solid var(--tcrn-color-line);
  min-width: 0;
}

.tcrn-raw-payload__label {
  color: var(--tcrn-color-ink-2);
  font-size: var(--tcrn-type-size-meta);
  font-weight: var(--tcrn-type-weight-medium);
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tcrn-raw-payload__actions {
  display: inline-flex;
  align-items: center;
  gap: var(--tcrn-space-1h);
  flex: 0 0 auto;
}

.tcrn-raw-payload__pre {
  margin: 0;
  padding: var(--tcrn-space-3);
  min-width: 0;
  max-width: 100%;
  overflow: auto;
  white-space: pre;
  font-family: var(--tcrn-type-family-mono);
  font-size: var(--tcrn-type-size-meta);
  line-height: var(--tcrn-type-line-ui);
  color: var(--tcrn-color-ink);
}
`;var rb=`
/* Menu: floating command list with state-pair items, subtitles and danger tone */
.tcrn-menu {
  --tcrn-color-surface: var(--tcrn-color-panel);
  box-sizing: border-box;
  z-index: var(--tcrn-z-popover);
  display: flex;
  flex-direction: column;
  gap: var(--tcrn-space-0h);
  min-inline-size: 200px;
  max-inline-size: min(360px, calc(100vw - var(--tcrn-space-4)));
  max-block-size: calc(100vh - var(--tcrn-space-4));
  padding: var(--tcrn-space-1h);
  margin: 0;
  overflow: auto;
  border-radius: var(--tcrn-radius-panel);
  background-color: var(--tcrn-color-panel);
  color: var(--tcrn-color-ink);
  box-shadow: var(--tcrn-elevation-s2);
}
.tcrn-menu.tcrn-multi-select-dropdown__list {
  min-inline-size: 0;
  max-inline-size: calc(100vw - var(--tcrn-space-4));
}
.tcrn-menu[hidden] {
  display: none;
}
.tcrn-menu[data-overlay-positioning="portal-fixed"],
.tcrn-menu[data-overlay-positioning="static-fixed"] {
  position: fixed;
}
.tcrn-menu__item {
  box-sizing: border-box;
  min-inline-size: 0;
  padding: var(--tcrn-space-1h) var(--tcrn-space-2h);
  border: 0;
  border-radius: var(--tcrn-radius-control);
  cursor: pointer;
}
.tcrn-menu__item:where(:not(.tcrn-multi-select-dropdown__option)) {
  --tcrn-pair-menu-fill-d: transparent;
  --tcrn-pair-menu-fill-h: var(--tcrn-color-hover);
  --tcrn-pair-menu-fill-a: var(--tcrn-color-wash);
  --tcrn-pair-menu-fill-x: transparent;
  --tcrn-pair-menu-ink-d: var(--tcrn-color-ink);
  --tcrn-pair-menu-ink-h: var(--tcrn-color-ink);
  --tcrn-pair-menu-ink-a: var(--tcrn-color-ink);
  --tcrn-pair-menu-ink-x: var(--tcrn-color-ink-3);
  --tcrn-pair-menu-edge-d: 0 0 #0000;
  --tcrn-pair-menu-edge-f: var(--tcrn-focus-ring);
  --tcrn-pair-menu-fill: var(--tcrn-pair-menu-fill-d);
  --tcrn-pair-menu-ink: var(--tcrn-pair-menu-ink-d);
  --tcrn-pair-menu-edge: var(--tcrn-pair-menu-edge-d);
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: var(--tcrn-space-2);
  inline-size: 100%;
  min-block-size: var(--tcrn-control-height-md);
  background-color: var(--tcrn-pair-menu-fill);
  color: var(--tcrn-pair-menu-ink);
  box-shadow: var(--tcrn-pair-menu-edge);
  font-family: var(--tcrn-type-family-ui);
  font-size: var(--tcrn-type-size-control);
  font-weight: var(--tcrn-type-weight-medium);
  line-height: var(--tcrn-type-line-ui);
  text-align: start;
  transition:
    background-color var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease),
    color var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease),
    box-shadow var(--tcrn-motion-duration-fill) var(--tcrn-motion-ease);
}
.tcrn-menu__item--danger:where(:not(.tcrn-multi-select-dropdown__option)) {
  --tcrn-pair-menu-ink-d: var(--tcrn-color-bad);
  --tcrn-pair-menu-ink-h: var(--tcrn-color-bad);
  --tcrn-pair-menu-ink-a: var(--tcrn-color-bad);
  --tcrn-pair-menu-fill-h: var(--tcrn-color-bad-bg);
  --tcrn-pair-menu-fill-a: var(--tcrn-color-red-bg-2);
}
.tcrn-menu__item--active:where(:not(.tcrn-multi-select-dropdown__option)) {
  --tcrn-pair-menu-fill-d: transparent;
}
.tcrn-menu__item:where(:not(.tcrn-multi-select-dropdown__option)):where(:not(:disabled):hover, [data-tcrn-preview-state="hover"]) {
  --tcrn-pair-menu-fill: var(--tcrn-pair-menu-fill-h);
  --tcrn-pair-menu-ink: var(--tcrn-pair-menu-ink-h);
}
.tcrn-menu__item:where(:not(.tcrn-multi-select-dropdown__option)):where(:not(:disabled):active, [data-tcrn-preview-state="active"]) {
  --tcrn-pair-menu-fill: var(--tcrn-pair-menu-fill-a);
  --tcrn-pair-menu-ink: var(--tcrn-pair-menu-ink-a);
}
.tcrn-menu__item:where(:not(.tcrn-multi-select-dropdown__option)):where(:focus-visible, [data-tcrn-preview-state="focus"]) {
  --tcrn-pair-menu-fill: var(--tcrn-pair-menu-fill-h);
  --tcrn-pair-menu-ink: var(--tcrn-pair-menu-ink-h);
  --tcrn-pair-menu-edge: var(--tcrn-pair-menu-edge-f);
  outline: 2px solid transparent;
  outline-offset: 2px;
}
.tcrn-menu__item:where(:disabled, [aria-disabled="true"]) {
  cursor: not-allowed;
}
.tcrn-menu__item:where(:not(.tcrn-multi-select-dropdown__option)):where(:disabled, [aria-disabled="true"]) {
  --tcrn-pair-menu-fill: var(--tcrn-pair-menu-fill-x);
  --tcrn-pair-menu-ink: var(--tcrn-pair-menu-ink-x);
}
.tcrn-menu__item--described:where(:not(.tcrn-multi-select-dropdown__option)) {
  flex-direction: column;
  align-items: flex-start;
  gap: var(--tcrn-space-0h);
  padding-block: var(--tcrn-space-2);
}
.tcrn-menu__item-label {
  min-inline-size: 0;
  font-size: var(--tcrn-type-size-control);
  font-weight: var(--tcrn-type-weight-medium);
  line-height: var(--tcrn-type-line-ui);
}
.tcrn-menu__item-description {
  min-inline-size: 0;
  color: var(--tcrn-color-ink-3);
  font-size: var(--tcrn-type-size-meta);
  font-weight: var(--tcrn-type-weight-regular);
  line-height: var(--tcrn-type-line-caption);
  white-space: normal;
}
.tcrn-menu__item--danger .tcrn-menu__item-description {
  color: var(--tcrn-color-bad);
}
/* Popover */
.tcrn-popover {
  --tcrn-pair-popover-fill: var(--tcrn-color-panel);
  --tcrn-pair-popover-ink: var(--tcrn-color-ink);
  --tcrn-pair-popover-edge: var(--tcrn-elevation-s3);
  --tcrn-color-surface: var(--tcrn-color-panel);
  box-sizing: border-box;
  z-index: var(--tcrn-z-popover);
  display: flex;
  flex-direction: column;
  gap: var(--tcrn-space-2h);
  min-inline-size: 220px;
  max-inline-size: min(380px, calc(100vw - var(--tcrn-space-4)));
  max-block-size: calc(100vh - var(--tcrn-space-4));
  padding: var(--tcrn-space-3h) var(--tcrn-space-4);
  margin: 0;
  overflow: auto;
  border-radius: var(--tcrn-radius-panel);
  background-color: var(--tcrn-pair-popover-fill);
  color: var(--tcrn-pair-popover-ink);
  box-shadow: var(--tcrn-pair-popover-edge);
}
.tcrn-popover[hidden] {
  display: none;
}
.tcrn-popover[data-overlay-positioning="portal-fixed"],
.tcrn-popover[data-overlay-positioning="static-fixed"] {
  position: fixed;
}
.tcrn-popover:focus-visible {
  --tcrn-pair-popover-edge: var(--tcrn-focus-ring), var(--tcrn-elevation-s3);
  outline: 2px solid transparent;
  outline-offset: 2px;
}
/* Tooltip */
.tcrn-tooltip {
  position: relative;
  display: inline-flex;
  align-items: center;
  min-inline-size: 0;
}
.tcrn-tooltip__content {
  --tcrn-pair-tooltip-fill: var(--tcrn-color-panel);
  --tcrn-pair-tooltip-ink: var(--tcrn-color-ink);
  --tcrn-pair-tooltip-edge: var(--tcrn-elevation-s2);
  box-sizing: border-box;
  z-index: var(--tcrn-z-popover);
  display: none;
  max-inline-size: 280px;
  padding: var(--tcrn-space-1h) var(--tcrn-space-2h);
  border-radius: var(--tcrn-radius-control);
  background-color: var(--tcrn-pair-tooltip-fill);
  color: var(--tcrn-pair-tooltip-ink);
  box-shadow: var(--tcrn-pair-tooltip-edge);
  font-family: var(--tcrn-type-family-ui);
  font-size: var(--tcrn-type-size-meta);
  font-weight: var(--tcrn-type-weight-regular);
  line-height: var(--tcrn-type-line-caption);
  pointer-events: none;
  overflow-wrap: anywhere;
}
.tcrn-tooltip__content[data-tooltip-open="true"] {
  display: inline-block;
}
.tcrn-tooltip[data-overlay-boundary="inline-static"] > .tcrn-tooltip__content[data-tooltip-open="true"] {
  position: absolute;
  inline-size: max-content;
}
.tcrn-tooltip[data-overlay-boundary="inline-static"] > .tcrn-tooltip__content[data-tooltip-placement="top"] {
  inset-block-end: calc(100% + var(--tcrn-space-1h));
  inset-inline-start: 50%;
  transform: translateX(-50%);
}
.tcrn-tooltip[data-overlay-boundary="inline-static"] > .tcrn-tooltip__content[data-tooltip-placement="bottom"] {
  inset-block-start: calc(100% + var(--tcrn-space-1h));
  inset-inline-start: 50%;
  transform: translateX(-50%);
}
.tcrn-tooltip[data-overlay-boundary="inline-static"] > .tcrn-tooltip__content[data-tooltip-placement="left"] {
  inset-inline-end: calc(100% + var(--tcrn-space-1h));
  inset-block-start: 50%;
  transform: translateY(-50%);
}
.tcrn-tooltip[data-overlay-boundary="inline-static"] > .tcrn-tooltip__content[data-tooltip-placement="right"] {
  inset-inline-start: calc(100% + var(--tcrn-space-1h));
  inset-block-start: 50%;
  transform: translateY(-50%);
}
/* Dialog, ConfirmActionDialog and Structural Drawers */
.tcrn-dialog {
  --tcrn-pair-dialog-fill: var(--tcrn-color-panel);
  --tcrn-pair-dialog-ink: var(--tcrn-color-ink);
  --tcrn-pair-dialog-edge: var(--tcrn-elevation-s3);
  --tcrn-color-surface: var(--tcrn-color-panel);
  box-sizing: border-box;
  z-index: var(--tcrn-z-overlay);
  display: flex;
  flex-direction: column;
  gap: var(--tcrn-space-3h);
  inline-size: min(480px, calc(100vw - 2 * var(--tcrn-space-4)));
  max-inline-size: 100%;
  max-block-size: calc(100vh - 2 * var(--tcrn-space-4));
  padding: var(--tcrn-space-4);
  margin: 0;
  overflow: auto;
  border-radius: var(--tcrn-radius-paper);
  background-color: var(--tcrn-pair-dialog-fill);
  color: var(--tcrn-pair-dialog-ink);
  box-shadow: var(--tcrn-pair-dialog-edge);
}
.tcrn-dialog:focus-visible {
  --tcrn-pair-dialog-edge: var(--tcrn-focus-ring), var(--tcrn-elevation-s3);
  outline: 2px solid transparent;
  outline-offset: 2px;
}
.tcrn-dialog__title {
  margin: 0;
}
.tcrn-dialog__body {
  display: flex;
  flex-direction: column;
  gap: var(--tcrn-space-2h);
  min-inline-size: 0;
  color: var(--tcrn-color-ink-2);
}
.tcrn-dialog__actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--tcrn-space-2);
  flex-wrap: wrap;
  padding-block-start: var(--tcrn-space-1);
}
.tcrn-confirm-dialog {
  inline-size: min(440px, calc(100vw - 2 * var(--tcrn-space-4)));
}
.tcrn-detail-drawer,
.tcrn-action-drawer {
  --tcrn-color-surface: var(--tcrn-color-panel);
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: var(--tcrn-space-3h);
  min-inline-size: 0;
  padding: var(--tcrn-space-4);
  border-radius: var(--tcrn-radius-panel);
  background-color: var(--tcrn-color-panel);
  color: var(--tcrn-color-ink);
  box-shadow: var(--tcrn-elevation-s2);
}
.tcrn-detail-drawer[aria-hidden="true"],
.tcrn-action-drawer[aria-hidden="true"] {
  display: none;
}
/* InlineConfirmBar: two-stage in-flow confirmation bar */
.tcrn-inline-confirm-bar {
  --tcrn-pair-confirm-fill: var(--tcrn-color-bad-bg);
  --tcrn-pair-confirm-ink: var(--tcrn-color-ink);
  --tcrn-pair-confirm-accent: var(--tcrn-color-bad);
  --tcrn-pair-confirm-edge: inset 0 0 0 1px var(--tcrn-color-bad);
  --tcrn-color-surface: var(--tcrn-color-panel);
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--tcrn-space-3);
  flex-wrap: wrap;
  min-inline-size: 0;
  padding: var(--tcrn-space-3) var(--tcrn-space-3h);
  border-radius: var(--tcrn-radius-panel);
  background-color: var(--tcrn-pair-confirm-fill);
  color: var(--tcrn-pair-confirm-ink);
  box-shadow: var(--tcrn-pair-confirm-edge);
}
.tcrn-inline-confirm-bar--warning {
  --tcrn-pair-confirm-fill: var(--tcrn-color-warn-bg);
  --tcrn-pair-confirm-accent: var(--tcrn-color-warn);
  --tcrn-pair-confirm-edge: inset 0 0 0 1px var(--tcrn-color-warn);
}
.tcrn-inline-confirm-bar--danger {
  --tcrn-pair-confirm-fill: var(--tcrn-color-bad-bg);
  --tcrn-pair-confirm-accent: var(--tcrn-color-bad);
  --tcrn-pair-confirm-edge: inset 0 0 0 1px var(--tcrn-color-bad);
}
.tcrn-inline-confirm-bar__content {
  display: flex;
  flex-direction: column;
  gap: var(--tcrn-space-0h);
  flex: 1 1 240px;
  min-inline-size: 0;
}
.tcrn-inline-confirm-bar__title {
  margin: 0;
  color: var(--tcrn-pair-confirm-accent);
  font-family: var(--tcrn-type-family-ui);
  font-size: var(--tcrn-type-size-ui);
  font-weight: var(--tcrn-type-weight-strong);
  line-height: var(--tcrn-type-line-ui);
}
.tcrn-inline-confirm-bar__message {
  margin: 0;
  min-inline-size: 0;
  color: var(--tcrn-color-ink);
  font-family: var(--tcrn-type-family-ui);
  font-size: var(--tcrn-type-size-ui);
  line-height: var(--tcrn-type-line-ui);
}
.tcrn-inline-confirm-bar__actions {
  display: inline-flex;
  align-items: center;
  gap: var(--tcrn-space-2);
  flex: 0 0 auto;
  flex-wrap: wrap;
}
@media (prefers-reduced-motion: reduce) {
  .tcrn-menu__item:where(:not(.tcrn-multi-select-dropdown__option)) {
    transition: none;
  }
}
`;var ab=[Jv,eb,qv,...Object.values(Ad),...Object.values(Pd),Vv,Gv,Iv,jv,Yv,Kv,Qv,$v,Zv,Fv,Xv,tb,nb,rb,Wv].join(`
`);var _=V(W(),1);var L1={"zh-CN":{switchToLight:"\u5207\u6362\u5230\u65E5\u95F4\u6A21\u5F0F",switchToDark:"\u5207\u6362\u5230\u591C\u95F4\u6A21\u5F0F",switchToHalloween:"\u5207\u6362\u5230\u4E07\u5723\u8282\u4E3B\u9898",language:"\u8BED\u8A00",collapseSideNav:"\u6536\u8D77\u4FA7\u8FB9\u5BFC\u822A",expandSideNav:"\u5C55\u5F00\u4FA7\u8FB9\u5BFC\u822A",showNavigation:"\u663E\u793A\u5BFC\u822A",hideNavigation:"\u9690\u85CF\u5BFC\u822A",breadcrumb:"\u9762\u5305\u5C51\u5BFC\u822A",searchShell:"\u68C0\u7D22\u4EA7\u54C1\u5916\u58F3",searchPlaceholder:"\u68C0\u7D22",searchResults:"\u68C0\u7D22\u7ED3\u679C",searchEmpty:"\u6CA1\u6709\u7ED3\u679C",currentLocation:"\u5F53\u524D\u4F4D\u7F6E",shellWorkspace:"\u4EA7\u54C1\u5916\u58F3\u5DE5\u4F5C\u533A",skipToContent:"\u8DF3\u5230\u5916\u58F3\u5185\u5BB9",navItemUnavailable:"\u8BE5\u5BFC\u822A\u9879\u5728\u6B64\u8DEF\u7531\u4E0B\u4E0D\u53EF\u7528",moduleSections:"\u6A21\u5757\u5206\u533A",sectionNavigation:"\u5206\u533A\u5BFC\u822A",productLauncher:"\u4EA7\u54C1\u542F\u52A8\u5668",productSwitcher:"\u4EA7\u54C1\u5207\u6362\u5668",brandHomeOf:e=>`${e}\u9996\u9875`,shellControlsOf:e=>`${e}\u5916\u58F3\u63A7\u4EF6`,pinToStrip:e=>`\u56FA\u5B9A\u5230\u9876\u5E26\uFF1A${e}`,unpinFromStrip:e=>`\u4ECE\u9876\u5E26\u53D6\u4E0B\uFF1A${e}`},en:{switchToLight:"Switch to light mode",switchToDark:"Switch to dark mode",switchToHalloween:"Switch to Halloween mode",language:"Language",collapseSideNav:"Collapse side navigation",expandSideNav:"Expand side navigation",showNavigation:"Show navigation",hideNavigation:"Hide navigation",breadcrumb:"Breadcrumb",searchShell:"Search product shell",searchPlaceholder:"Search",searchResults:"Search results",searchEmpty:"No results",currentLocation:"Current location",shellWorkspace:"Product shell workspace",skipToContent:"Skip to shell content",navItemUnavailable:"Navigation item unavailable in this route",moduleSections:"Module sections",sectionNavigation:"Section navigation",productLauncher:"Product launcher",productSwitcher:"Product switcher",brandHomeOf:e=>`${e} home`,shellControlsOf:e=>`${e} shell controls`,pinToStrip:e=>`Pin to top bar: ${e}`,unpinFromStrip:e=>`Unpin from top bar: ${e}`},ja:{switchToLight:"\u30E9\u30A4\u30C8\u30E2\u30FC\u30C9\u306B\u5207\u308A\u66FF\u3048",switchToDark:"\u30C0\u30FC\u30AF\u30E2\u30FC\u30C9\u306B\u5207\u308A\u66FF\u3048",switchToHalloween:"\u30CF\u30ED\u30A6\u30A3\u30F3\u30E2\u30FC\u30C9\u306B\u5207\u308A\u66FF\u3048",language:"\u8A00\u8A9E",collapseSideNav:"\u30B5\u30A4\u30C9\u30CA\u30D3\u30B2\u30FC\u30B7\u30E7\u30F3\u3092\u6298\u308A\u305F\u305F\u3080",expandSideNav:"\u30B5\u30A4\u30C9\u30CA\u30D3\u30B2\u30FC\u30B7\u30E7\u30F3\u3092\u5C55\u958B\u3059\u308B",showNavigation:"\u30CA\u30D3\u30B2\u30FC\u30B7\u30E7\u30F3\u3092\u8868\u793A\u3059\u308B",hideNavigation:"\u30CA\u30D3\u30B2\u30FC\u30B7\u30E7\u30F3\u3092\u96A0\u3059",breadcrumb:"\u30D1\u30F3\u304F\u305A\u30EA\u30B9\u30C8",searchShell:"\u88FD\u54C1\u30B7\u30A7\u30EB\u3092\u691C\u7D22",searchPlaceholder:"\u691C\u7D22",searchResults:"\u691C\u7D22\u7D50\u679C",searchEmpty:"\u7D50\u679C\u306F\u3042\u308A\u307E\u305B\u3093",currentLocation:"\u73FE\u5728\u306E\u4F4D\u7F6E",shellWorkspace:"\u88FD\u54C1\u30B7\u30A7\u30EB\u306E\u30EF\u30FC\u30AF\u30B9\u30DA\u30FC\u30B9",skipToContent:"\u30B7\u30A7\u30EB\u306E\u672C\u6587\u3078\u30B9\u30AD\u30C3\u30D7",navItemUnavailable:"\u3053\u306E\u30EB\u30FC\u30C8\u3067\u306F\u3053\u306E\u30CA\u30D3\u30B2\u30FC\u30B7\u30E7\u30F3\u9805\u76EE\u3092\u4F7F\u7528\u3067\u304D\u307E\u305B\u3093",moduleSections:"\u30E2\u30B8\u30E5\u30FC\u30EB\u306E\u30BB\u30AF\u30B7\u30E7\u30F3",sectionNavigation:"\u30BB\u30AF\u30B7\u30E7\u30F3\u306E\u30CA\u30D3\u30B2\u30FC\u30B7\u30E7\u30F3",productLauncher:"\u88FD\u54C1\u30E9\u30F3\u30C1\u30E3\u30FC",productSwitcher:"\u88FD\u54C1\u306E\u5207\u308A\u66FF\u3048",brandHomeOf:e=>`${e}\u306E\u30DB\u30FC\u30E0`,shellControlsOf:e=>`${e}\u306E\u30B7\u30A7\u30EB\u64CD\u4F5C`,pinToStrip:e=>`\u30C8\u30C3\u30D7\u30D0\u30FC\u306B\u56FA\u5B9A\uFF1A${e}`,unpinFromStrip:e=>`\u30C8\u30C3\u30D7\u30D0\u30FC\u304B\u3089\u5916\u3059\uFF1A${e}`},ko:{switchToLight:"\uB77C\uC774\uD2B8 \uBAA8\uB4DC\uB85C \uC804\uD658",switchToDark:"\uB2E4\uD06C \uBAA8\uB4DC\uB85C \uC804\uD658",switchToHalloween:"\uD560\uB85C\uC708 \uBAA8\uB4DC\uB85C \uC804\uD658",language:"\uC5B8\uC5B4",collapseSideNav:"\uC0AC\uC774\uB4DC \uB0B4\uBE44\uAC8C\uC774\uC158 \uC811\uAE30",expandSideNav:"\uC0AC\uC774\uB4DC \uB0B4\uBE44\uAC8C\uC774\uC158 \uD3BC\uCE58\uAE30",showNavigation:"\uB0B4\uBE44\uAC8C\uC774\uC158 \uD45C\uC2DC",hideNavigation:"\uB0B4\uBE44\uAC8C\uC774\uC158 \uC228\uAE30\uAE30",breadcrumb:"\uC774\uB3D9 \uACBD\uB85C",searchShell:"\uC81C\uD488 \uC178 \uAC80\uC0C9",searchPlaceholder:"\uAC80\uC0C9",searchResults:"\uAC80\uC0C9 \uACB0\uACFC",searchEmpty:"\uACB0\uACFC \uC5C6\uC74C",currentLocation:"\uD604\uC7AC \uC704\uCE58",shellWorkspace:"\uC81C\uD488 \uC178 \uC791\uC5C5 \uACF5\uAC04",skipToContent:"\uC178 \uBCF8\uBB38\uC73C\uB85C \uC774\uB3D9",navItemUnavailable:"\uC774 \uACBD\uB85C\uC5D0\uC11C\uB294 \uC774 \uB0B4\uBE44\uAC8C\uC774\uC158 \uD56D\uBAA9\uC744 \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4",moduleSections:"\uBAA8\uB4C8 \uC139\uC158",sectionNavigation:"\uC139\uC158 \uB0B4\uBE44\uAC8C\uC774\uC158",productLauncher:"\uC81C\uD488 \uC2E4\uD589\uAE30",productSwitcher:"\uC81C\uD488 \uC804\uD658\uAE30",brandHomeOf:e=>`${e} \uD648`,shellControlsOf:e=>`${e} \uC178 \uCEE8\uD2B8\uB864`,pinToStrip:e=>`\uC0C1\uB2E8 \uBC14\uC5D0 \uACE0\uC815: ${e}`,unpinFromStrip:e=>`\uC0C1\uB2E8 \uBC14\uC5D0\uC11C \uD574\uC81C: ${e}`},fr:{switchToLight:"Passer en mode clair",switchToDark:"Passer en mode sombre",switchToHalloween:"Passer en mode Halloween",language:"Langue",collapseSideNav:"Replier la navigation lat\xE9rale",expandSideNav:"D\xE9plier la navigation lat\xE9rale",showNavigation:"Afficher la navigation",hideNavigation:"Masquer la navigation",breadcrumb:"Fil d\u2019Ariane",searchShell:"Rechercher dans la coque produit",searchPlaceholder:"Rechercher",searchResults:"R\xE9sultats de recherche",searchEmpty:"Aucun r\xE9sultat",currentLocation:"Emplacement actuel",shellWorkspace:"Espace de travail de la coque produit",skipToContent:"Aller au contenu de la coque",navItemUnavailable:"\xC9l\xE9ment de navigation indisponible sur cette route",moduleSections:"Sections du module",sectionNavigation:"Navigation des sections",productLauncher:"Lanceur de produits",productSwitcher:"S\xE9lecteur de produit",brandHomeOf:e=>`Accueil : ${e}`,shellControlsOf:e=>`Commandes de la coque : ${e}`,pinToStrip:e=>`\xC9pingler \xE0 la barre sup\xE9rieure : ${e}`,unpinFromStrip:e=>`Retirer de la barre sup\xE9rieure : ${e}`}};function lb(e){return L1[dn(e)]}function Pr(e){return Dn(e)?.copy.chrome??lb(e)}var lS=Number(kd.split(" ")[2]);function z1(e,t){return t==="currentColor"?e.inkBody:e.inkBody.replaceAll("currentColor",t)}function E1(e,t,n="currentColor"){switch(t){case"mono":return z1(e,n);case"tile-tint":return e.tileTintBody;case"tile-deep":return e.tileDeepBody;default:return e.colorBody}}function qa({alt:e,locale:t,productId:n,variant:r="color",className:a,...l}){let i=pr(n);return(0,_.jsx)("svg",{...l,className:O("tcrn-brand-mark",a),viewBox:kd,role:"img","aria-label":Ce(e,i.name),focusable:"false","data-component-source":"@tcrn/ui-react","data-brand-asset":`tcrn-product-mark-${n}`,"data-tcrn-brand-mark":"registered","data-brand-asset-registration":"design-system","data-product-mark":n,"data-product-mark-variant":r,dangerouslySetInnerHTML:{__html:E1(i,r)}})}var Ia=pr("tms"),ja=pr("einzbern"),Ya=pr("mana-orchestrate"),Ka=pr("design-system"),Qa=pr("voxward"),qd={"design-system":{productId:"design-system",assetId:"tcrn-design-system-two-line",markId:"design-system",wordmark:Ka.font,lineOne:Ka.name,lineOneBase:Ka.word,lineOneSuffix:Ka.suffix??null,suffixClassName:"tcrn-brand-wordmark__suffix--design-system",byline:null,lineTwo:Ka.taglines,alt:Ka.name},tms:{productId:"tms",assetId:"tcrn-tms-two-line",markId:"tms",wordmark:Ia.font,lineOne:Ia.name,lineOneBase:Ia.word,lineOneSuffix:Ia.suffix??null,suffixClassName:"tcrn-brand-wordmark__suffix--tms",byline:null,lineTwo:Ia.taglines,alt:Ia.name},einzbern:{productId:"einzbern",assetId:"tcrn-einzbern-two-line",markId:"einzbern",wordmark:ja.font,lineOne:ja.name,lineOneBase:ja.word,lineOneSuffix:ja.suffix??null,suffixClassName:null,byline:_d.serif.byline,lineTwo:ja.taglines,alt:ja.name},"mana-orchestrate":{productId:"mana-orchestrate",assetId:"tcrn-mana-orchestrate-two-line",markId:"mana-orchestrate",wordmark:Ya.font,lineOne:Ya.name,lineOneBase:Ya.word,lineOneSuffix:Ya.suffix??null,suffixClassName:null,byline:_d.serif.byline,lineTwo:Ya.taglines,alt:Ya.name},voxward:{productId:"voxward",assetId:"tcrn-voxward-two-line",markId:"voxward",wordmark:Qa.font,lineOne:Qa.name,lineOneBase:Qa.word,lineOneSuffix:Qa.suffix??null,suffixClassName:"tcrn-brand-wordmark__suffix--voxward",byline:null,lineTwo:Qa.taglines,alt:Qa.name}};function Ud(e){return qd[e]}function ib(e,t){return qd[e].lineTwo[ur(t)]}function C1({productId:e,markVariant:t="color",scale:n="lockup",locale:r,className:a,...l}){let i=Ud(e);if(!i)throw new Error(`Unregistered product logo ${e}`);let o=Dn(r),c=o?o.copy.productTagline(e):ib(e,r);return(0,_.jsxs)("div",{...l,className:O("tcrn-product-logo",n==="rail"&&"tcrn-product-logo--rail",i.wordmark==="serif"&&"tcrn-product-logo--serif",a),role:"img","aria-label":`${i.lineOne} ${c}`,"data-component-source":"@tcrn/ui-react","data-registered-product-logo":"@tcrn/ui-react/ProductLogo","data-product-id":i.productId,"data-product-logo-asset-id":i.assetId,"data-product-wordmark":i.wordmark,children:[(0,_.jsx)(qa,{productId:i.markId,variant:t,"aria-hidden":"true","data-logo":Ba(i.markId)}),(0,_.jsxs)("span",{className:"tcrn-product-logo__copy","aria-hidden":"true",children:[(0,_.jsxs)("b",{className:"tcrn-product-logo__line-one",title:i.lineOne,children:[(0,_.jsx)("span",{className:"tcrn-product-logo__line-one-base",children:i.lineOneBase}),i.lineOneSuffix?(0,_.jsxs)(_.Fragment,{children:[" ",(0,_.jsx)("em",{className:O("tcrn-product-logo__line-one-suffix",i.suffixClassName??void 0),children:i.lineOneSuffix})]}):null]}),(0,_.jsx)("small",{className:"tcrn-product-logo__line-two",title:c,children:c}),n==="lockup"&&i.byline?(0,_.jsx)("span",{className:"tcrn-product-logo__byline",children:i.byline}):null]})]})}function ob({productId:e,markVariant:t,locale:n,firstLine:r,scale:a,className:l,...i}){let o=Ud(e);if(!o)throw new Error(`Unregistered product lockup ${e}`);return r?(0,_.jsxs)("div",{...i,className:O("tcrn-brand-lockup","tcrn-brand-lockup--line",r==="rail"&&"tcrn-brand-lockup--line-rail",o.wordmark==="serif"&&"tcrn-brand-lockup--line-serif",l),role:"img","aria-label":o.lineOne,"data-component-source":"@tcrn/ui-react","data-brand-lockup":"line","data-lockup":r==="rail"?"lkr-line":"lk-line","data-product-id":e,children:[(0,_.jsx)(qa,{productId:o.markId,variant:"color","aria-hidden":"true","data-logo":Ba(o.markId)}),(0,_.jsx)("span",{className:"tcrn-brand-lockup__line","aria-hidden":"true",children:(0,_.jsxs)("b",{className:"tcrn-brand-lockup__word",title:o.lineOne,children:[o.lineOneBase,o.lineOneSuffix?(0,_.jsxs)(_.Fragment,{children:[" ",(0,_.jsx)("em",{className:O("tcrn-brand-lockup__suffix",o.suffixClassName??void 0),children:o.lineOneSuffix})]}):null]})})]}):(0,_.jsx)(C1,{...i,productId:e,markVariant:t,locale:n,scale:a,className:O("tcrn-brand-lockup",l)})}function Ed({productId:e,locale:t,className:n,...r}){return(0,_.jsx)(ob,{...r,productId:e,locale:t,scale:"rail",markVariant:"color",className:O("tcrn-shell-brand-lockup",n)})}var R1=["light","dark"],A1=new Set(["light","dark","halloween"]);function Gd(e){if(e?.availableThemes&&e.availableThemes.length>0){let t=[...new Set(e.availableThemes.filter(n=>A1.has(n)))];if(t.length>0)return t}if(e?.seasonalThemes&&e.seasonalThemes.length>0){let t=e.seasonalThemes.filter(n=>n==="halloween");if(t.length>0)return[...new Set(["light","dark",...t])]}return R1}function D1(e,t){return e&&t.includes(e)?e:e==="dark"&&t.includes("dark")?"dark":t.includes("light")?"light":t[0]??"light"}function Id({currentTheme:e,lightLabel:t,darkLabel:n,halloweenLabel:r,seasonalThemes:a,availableThemes:l,locale:i,onThemeChange:o,className:c,onClick:s,...f}){let h=Pr(i),u=lb(i),p=Gd({seasonalThemes:a,availableThemes:l}),b=p.includes("halloween"),y=t??h.switchToLight,L=n??h.switchToDark,m=r??h.switchToHalloween??u.switchToHalloween??"Switch to Halloween mode",d=D1(e,p),g=p.indexOf(d),v=p[(g+1)%p.length]??"light",x=v==="light"?y:v==="halloween"?m:L;return(0,_.jsx)(Ha,{...f,onClick:S=>{s?.(S),S.defaultPrevented||o?.(v)},ariaLabel:x,title:x,className:O("tcrn-shell-theme-toggle",c),"data-shell-control":"theme-toggle","data-package-backed-shell-control":"theme-toggle","data-theme-toggle":"true","data-current-theme":d,"data-theme-next":v,"data-theme-transition-contract":"whole-page-view-transition-or-token-wash",icon:(0,_.jsxs)(_.Fragment,{children:[(0,_.jsx)("span",{className:"tcrn-shell-theme-toggle__icon","data-theme-icon":"light",children:(0,_.jsx)(ee,{name:"sun"})}),(0,_.jsx)("span",{className:"tcrn-shell-theme-toggle__icon","data-theme-icon":"dark",children:(0,_.jsx)(ee,{name:"moon"})}),b?(0,_.jsx)("span",{className:"tcrn-shell-theme-toggle__icon","data-theme-icon":"halloween",children:(0,_.jsx)(ee,{name:"palette"})}):null]})})}function jd({locales:e,currentLocale:t,label:n,open:r=!1,menuId:a,triggerId:l,onOpenChange:i,onLocaleChange:o,className:c,...s}){let f=Dn(t),h=e.find(w=>w.locale===t)??(f?void 0:e[0]),u=Ce(h?.nativeName,t),p=Pr(t),b=n??p.language,y=(0,de.useId)(),L=a??y,m=(0,de.useRef)(null),d=(0,de.useRef)(null),g=(0,de.useCallback)((w,S,k=!1)=>{i?.(w,S),!w&&k&&d.current?.focus()},[i]);(0,de.useEffect)(()=>{if(!r)return;let w=m.current?.ownerDocument??document,S=D=>{let E=D.target instanceof Node?D.target:null;E&&!m.current?.contains(E)&&g(!1,"outside-pointer")},k=D=>{if(D.key!=="Escape"||D.defaultPrevented)return;let E=w.activeElement;E&&E!==w.body&&!m.current?.contains(E)||(D.preventDefault(),g(!1,"escape",!0))};return w.addEventListener("mousedown",S),w.addEventListener("keydown",k,!0),()=>{w.removeEventListener("mousedown",S),w.removeEventListener("keydown",k,!0)}},[r,g]);let v=()=>{g(!r,"trigger")},x=w=>{o?.(w),g(!1,"selection",!0)};return(0,_.jsxs)("div",{...s,ref:m,className:O("tcrn-shell-locale-menu",c),"data-shell-control":"locale-menu","data-package-backed-shell-control":"locale-menu","data-locale-control":"native-name-menu","data-locale-menu-open":r?"true":"false","data-locale-dismissal-contract":"selection-outside-pointer-escape-focus-return","data-locale-semantic-api":"onOpenChange-onLocaleChange",children:[(0,_.jsxs)("button",{ref:d,id:l,className:"tcrn-shell-locale-menu__trigger",type:"button",onClick:v,"data-locale-menu-toggle":!0,"aria-haspopup":"listbox","aria-expanded":r?"true":"false","aria-controls":L,"aria-label":b,title:b,children:[(0,_.jsx)(ee,{name:"globe-2"}),(0,_.jsx)("span",{className:"tcrn-shell-locale-menu__current","data-locale-current":!0,"data-locale-current-name":!0,lang:h?.lang??f?.lang??h?.locale,children:u}),(0,_.jsx)(ee,{name:"chevron-down",className:"tcrn-shell-locale-menu__chevron"})]}),(0,_.jsx)("div",{id:L,className:"tcrn-shell-locale-menu__panel",role:"listbox","aria-label":b,"data-locale-menu":!0,hidden:!r,"aria-hidden":!r||void 0,children:e.map(w=>(0,_.jsx)("button",{className:"tcrn-shell-locale-menu__option",type:"button",role:"option",disabled:!r,lang:w.lang??(w.locale===f?.locale?f.lang:w.locale),onClick:()=>x(w.locale),"data-locale":w.locale,"data-locale-name":w.nativeName,"data-locale-option":w.locale,"data-locale-menu-option":!0,"aria-current":w.locale===t?"true":void 0,"aria-selected":w.locale===t?"true":"false",children:(0,_.jsx)("span",{className:"tcrn-shell-locale-menu__name",children:w.nativeName})},w.locale))})]})}function O1(){let e=Et.find(n=>n.variable==="--tcrn-shell-crumb-icon"),t=e&&/^\d+(?:\.\d+)?px$/.test(e.value)?Number.parseFloat(e.value):Number.NaN;if(!Number.isFinite(t))throw new Error("Breadcrumb: --tcrn-shell-crumb-icon is missing from @tcrn/ui-tokens or is not a pixel length.");return t}var H1=O1();function cb({items:e,label:t,locale:n}){let r=Pr(n);return(0,_.jsx)("nav",{className:"tcrn-breadcrumb","aria-label":t??r.breadcrumb,children:e.map((a,l)=>(0,_.jsxs)("span",{className:"tcrn-breadcrumb__item",children:[l>0?(0,_.jsx)(ee,{name:"chevron-right",size:H1,className:"tcrn-breadcrumb__separator"}):null,a.selected?(0,_.jsx)("b",{className:"tcrn-breadcrumb__crumb",title:a.label,"aria-current":"page",children:a.label}):a.href?(0,_.jsx)("a",{className:"tcrn-breadcrumb__crumb",href:a.href,title:a.label,children:a.label}):(0,_.jsx)("span",{className:"tcrn-breadcrumb__crumb",title:a.label,children:a.label})]},a.id))})}function sb({items:e,selectedId:t,onSelect:n,label:r,children:a}){let l=(0,de.useId)(),i=(0,de.useRef)(null),o=`${l}-tabpanel`,c=u=>{n(u),Array.from(i.current?.querySelectorAll('button[role="tab"]')??[]).find(p=>p.dataset.tabId===u)?.focus()},s=e.filter(u=>!u.disabled),f=u=>{if(s.length===0)return;let p=s.findIndex(y=>y.id===t),b=s[(((p<0?0:p)+u)%s.length+s.length)%s.length];b&&c(b.id)};return(0,_.jsxs)("div",{className:"tcrn-tabs tcrn-tabs--panel","data-tabs":"true",children:[(0,_.jsx)("div",{className:"tcrn-tabs__list",ref:i,role:"tablist","aria-label":r,onKeyDown:u=>{if(u.key==="ArrowRight"||u.key==="ArrowDown")u.preventDefault(),f(1);else if(u.key==="ArrowLeft"||u.key==="ArrowUp")u.preventDefault(),f(-1);else if(u.key==="Home")u.preventDefault(),s[0]&&c(s[0].id);else if(u.key==="End"){u.preventDefault();let p=s[s.length-1];p&&c(p.id)}},children:e.map(u=>{let p=u.id===t;return(0,_.jsx)("button",{type:"button",id:`${l}-tab-${u.id}`,"data-tab-id":u.id,role:"tab",className:"tcrn-tabs__tab","data-selected":p?"true":void 0,"aria-selected":p,"aria-controls":o,disabled:u.disabled,tabIndex:p?0:-1,title:typeof u.label=="string"?u.label:void 0,onClick:()=>n(u.id),children:(0,_.jsx)("span",{className:"tcrn-tabs__label",children:u.label})},u.id)})}),(0,_.jsx)("div",{className:"tcrn-tabs__panel",role:"tabpanel",id:o,"aria-labelledby":`${l}-tab-${t}`,tabIndex:0,children:a})]})}function ub({pinned:e,label:t,locale:n,onPinnedChange:r}){let a=Pr(n);return(0,_.jsx)("button",{type:"button",className:"tcrn-nav-pin","aria-pressed":e,"aria-label":e?a.unpinFromStrip(t):a.pinToStrip(t),"data-pin-button":"","data-navigation-primitive":"nav-pin",onClick:()=>r(!e),children:(0,_.jsx)(ee,{name:"pin"})})}function P1(e){return typeof e=="string"||typeof e=="number"?String(e):void 0}function B1(e){let t=[],n=a=>{if(typeof a=="string"||typeof a=="number")t.push(String(a));else if(Array.isArray(a))for(let l of a)n(l);else(0,de.isValidElement)(a)&&n(a.props.children)};return n(e),t.join("").replace(/\s+/g," ").trim()||void 0}function Ua({label:e,selected:t=!1,pinned:n=!1,onPinnedChange:r,pinLabel:a,locale:l,description:i,className:o,children:c,...s}){let f=u=>r?(0,_.jsxs)("div",{className:"tcrn-nav-group__label","data-nav-pinnable":"true","aria-describedby":u,children:[(0,_.jsx)("span",{className:"tcrn-nav-group__label-text",title:e,children:e}),(0,_.jsx)(ub,{pinned:n,label:a??e,locale:l,onPinnedChange:r})]}):(0,_.jsx)("div",{className:"tcrn-nav-group__label","aria-describedby":u,children:(0,_.jsx)("span",{className:"tcrn-nav-group__label-text",title:e,children:e})}),h=i?.trim();return(0,_.jsxs)("div",{...s,className:O("tcrn-nav-group",o),"data-selected":t?"true":void 0,"data-navigation-primitive":"nav-group",children:[h?(0,_.jsx)(V1,{description:h,render:f}):f(),(0,_.jsx)("div",{className:"tcrn-nav-group__items",children:c})]})}function V1({description:e,render:t}){let n=(0,de.useId)();return(0,_.jsxs)(_.Fragment,{children:[t(n),(0,_.jsx)("span",{id:n,className:"tcrn-sr-only",children:e})]})}var q1=(()=>{let e=Et.find(n=>n.variable==="--tcrn-shell-chevron"),t=e&&/^\d+(?:\.\d+)?px$/.test(e.value)?Number.parseFloat(e.value):12;return Number.isFinite(t)?t:12})();function Cd({selected:e=!1,disabled:t=!1,disabledReason:n,external:r=!1,locale:a,iconName:l,depth:i=0,pinned:o=!1,onPinnedChange:c,pinLabel:s,className:f,style:h,children:u,href:p="#",onClick:b,...y}){let L=Pr(a),m=t?Ce(n,L.navItemUnavailable):void 0,d=(0,de.useId)(),g=He(y["aria-describedby"],m?d:void 0),v=Number.isInteger(i)&&i>=0?i:0,x={...h,"--tcrn-nav-item-depth":v},w=B1(u)??(typeof y.title=="string"&&y.title.trim()?y.title:void 0),S=(0,_.jsxs)("a",{...y,href:t?void 0:p,target:!t&&r?y.target??"_blank":y.target,rel:!t&&r?y.rel??"noopener noreferrer":y.rel,"aria-current":e?"page":void 0,"aria-disabled":t?!0:void 0,"aria-describedby":g,"data-selected":e?"true":void 0,"data-external":r?"true":void 0,"data-disabled-reason":m,tabIndex:t?-1:y.tabIndex,title:m??y.title,onClick:D=>{if(t){D.preventDefault();return}b?.(D)},className:O("tcrn-nav-item",f),style:x,"data-navigation-primitive":"nav-item","data-nav-item-has-icon":l?"true":"false","data-nav-depth":v,children:[l?(0,_.jsx)(ee,{name:l,"data-guide":"prail"}):null,(0,_.jsxs)("span",{className:"tcrn-nav-item__content",children:[(0,_.jsxs)("span",{className:"tcrn-nav-item__label",title:w,"data-text":"prail",children:[u,r?(0,_.jsx)(ee,{name:"external-link",size:q1,className:"tcrn-nav-item__external"}):null]}),m?(0,_.jsx)("span",{id:d,className:"tcrn-nav-item__disabled-reason",children:m}):null]})]});if(!c)return S;let k=s??P1(u)??y["aria-label"]??"";return(0,_.jsxs)("div",{className:"tcrn-nav-item-row","data-navigation-primitive":"nav-item-row","data-nav-pinnable":"true","data-selected":e?"true":void 0,children:[S,(0,_.jsx)(ub,{pinned:o,label:k,locale:a,onPinnedChange:c})]})}function db({href:e="#content",className:t,children:n,...r}){return(0,_.jsx)("a",{...r,href:e,className:O("tcrn-skip-link",t),children:n})}function yi({label:e,placeholder:t,locale:n,shortcut:r="auto",query:a="",expanded:l=!1,results:i=[],resultsLabel:o,emptyLabel:c,onQueryChange:s,onExpandedChange:f,onDismiss:h,onResultActivate:u,inputProps:p,className:b,...y}){let L=(0,de.useId)(),m=`${L}-empty`,d=(0,de.useRef)(null),g=l,v=i.length>0,x=Pr(n),w=e??x.searchShell,S=t??x.searchPlaceholder,k=o??x.searchResults,D=c??x.searchEmpty,E=(0,de.useCallback)((M,N)=>{f?.(M,N)},[f]),I=(0,de.useCallback)(M=>{E(!1,M),h?.(M)},[h,E]);(0,de.useEffect)(()=>{if(!g)return;let M=d.current?.ownerDocument??document,N=z=>{let U=z.target instanceof Node?z.target:null;U&&!d.current?.contains(U)&&I("outside-pointer")};return M.addEventListener("mousedown",N),()=>{M.removeEventListener("mousedown",N)}},[I,g]);let j=()=>{E(!0,"focus")},X=M=>{s?.(M.currentTarget.value),E(!0,"input")},ve=M=>{let N=M.relatedTarget instanceof Node?M.relatedTarget:null;(!N||!d.current?.contains(N))&&I("blur")},H=M=>{M.key==="Escape"&&(M.preventDefault(),I("escape"),M.currentTarget.blur()),M.key==="Tab"&&I("tab")},C=(M,N)=>{u?.(M,N),N.defaultPrevented||I("result-activate")};return(0,_.jsxs)("div",{...y,ref:d,className:O("tcrn-product-shell-search",b),"data-shell-control":"product-shell-search","data-package-backed-shell-control":"product-shell-search","data-search-expanded":g?"true":"false","data-search-results-visible":g&&v?"true":"false","data-search-dismissal-contract":"blur-outside-pointer-tab-escape","data-search-semantic-api":"onQueryChange-onExpandedChange-onDismiss-onResultActivate",onPointerDown:M=>{if(y.onPointerDown?.(M),M.defaultPrevented||M.button!==0)return;let N=M.target instanceof Element?M.target:null,z=N?.closest(".tcrn-search-input"),U=z?.querySelector("input");z?.parentElement!==M.currentTarget||!U||U.disabled||N===U||(M.preventDefault(),U.focus())},children:[(0,_.jsx)(pi,{...p,role:"combobox","aria-label":w,"aria-controls":L,"aria-expanded":g&&v?"true":"false","aria-describedby":[p?.["aria-describedby"],g&&!v?m:void 0].filter(Boolean).join(" ")||void 0,"aria-haspopup":"listbox","aria-autocomplete":"list",placeholder:S,shortcut:r,value:a,readOnly:p?.readOnly??!s,onFocus:j,onInput:X,onBlur:ve,onKeyDown:H}),(0,_.jsx)("div",{id:L,className:"tcrn-product-shell-search__results",role:"listbox","aria-label":k,"data-product-shell-search-results":!0,hidden:!g||!v,children:i.map(M=>(0,_.jsxs)("a",{className:"tcrn-product-shell-search__result",href:M.href,title:M.meta?`${M.title} \u2014 ${M.meta}`:M.title,role:"option",onClick:N=>C(M,N),"aria-selected":M.selected?"true":void 0,"data-search-result":!0,"data-selected":M.selected?"true":void 0,"data-search-result-title-key":M.titleKey,"data-search-result-meta-key":M.metaKey,children:[(0,_.jsx)("strong",{children:M.title}),M.meta?(0,_.jsx)("span",{children:M.meta}):null]},M.id))}),(0,_.jsx)("div",{id:m,className:"tcrn-product-shell-search__results",role:"status","data-product-shell-search-empty":!0,hidden:!g||v,children:(0,_.jsx)("span",{className:"tcrn-product-shell-search__empty",children:D})})]})}function Vd(e,t,n){for(let r of e)t.add(r.id),r.children&&n<hn&&Vd(r.children,t,n+1);return t}function Bd(e,t,n){for(let r of e){let a=n??r.align;if(r.id===t){let o=r.items.length>0?r:null;return{pin:{id:t,label:r.label,hasMenu:o!==null,align:a,disabled:r.disabled,disabledReason:r.disabledReason},source:o,level:2,holds:Vd(r.items,new Set,2)}}let l=(o,c,s,f)=>{for(let h of o){let u=h.disabled??s,p=h.disabledReason??f,b=c<hn&&(h.children?.length??0)>0?h.children??[]:[];if(h.id===t){let L=b.length>0?h:null;return{pin:{id:t,label:h.label,href:h.href,hasMenu:L!==null,align:n??h.align??a,external:h.external,disabled:u,disabledReason:p},source:L,level:c+1,holds:Vd(b,new Set,c+1)}}let y=l(b,c+1,u,p);if(y)return y}return null},i=l(r.items,2,r.disabled,r.disabledReason);if(i)return i}return null}function U1(e){for(let t of e){let n=(a,l,i)=>{for(let o of a){let c=o.href?{label:o.label,href:o.href}:{label:o.label};if(o.selected)return{id:o.id,path:[...l,c]};if(o.children&&i<hn){let s=n(o.children,[...l,c],i+1);if(s)return s}}return null},r=n(t.items,[{label:t.label}],2);if(r)return r}return null}function G1(e){return e.initials??Array.from(e.name.trim())[0]??""}function pb(e){let t=e.localeDefinition;if(t&&t.locale!==e.currentLocale)throw new Error(`ProductShell: copy for "${t.locale}" cannot render locale "${e.currentLocale}".`);return(0,_.jsx)(Sd.Provider,{value:t,children:(0,_.jsx)(I1,{...e})})}function I1({productName:e,moduleName:t,brandProductId:n,currentRouteLabel:r,currentRouteLabelKey:a,navGroups:l,rightNavGroups:i,rightNavItems:o,rightPinnedIds:c=[],onRightPinsReorder:s,topBanner:f,seasonalThemes:h,availableThemes:u,locales:p,currentLocale:b,localeDefinition:y,pageHeader:L,children:m,currentTheme:d="light",localeMenuOpen:g=!1,headerActions:v,account:x,products:w,notifications:S,pinnedIds:k=[],onPinnedChange:D,onPinsReorder:E,menuOpen:I,menuShortcut:j=!0,onMenuOpenChange:X,openPinId:ve,onOpenPinChange:H,focusNavigationOnOpen:C,dropdownBoundaryRef:M,previewStates:N,accountMenuOpen:z,onAccountMenuOpenChange:U,searchPlaceholder:$,searchProvider:xe,onSearchQueryChange:oe,menuQuery:Se,defaultMenuQuery:be,onMenuQueryChange:qe,landmarkLabel:Pe,onThemeChange:B,onLocaleMenuOpenChange:q,onLocaleChange:re,contentId:ae="product-shell-content",contentRole:Re="region",contentLabel:$e,skipLinkLabel:it,className:Ue,...le}){let Jt=Re==="main"?"main":"section",Wt=Pr(b),ze=It(b),xt=R=>Va(b,Pe,R,ze),On=$e??xt(Wt.shellWorkspace),mn=it??Wt.skipToContent,gn=(0,de.useId)(),Vr=`${gn}-menu`,$a=`${gn}-account`,qr=R=>`${gn}-drop-${R}`,hr=(0,de.useRef)(null),wi=(0,de.useRef)(null),Xa=(0,de.useRef)(null),[Za,Fa]=(0,de.useState)(!1),[Ja,ki]=(0,de.useState)(null),[_i,Si]=(0,de.useState)(!1),A=I??Za,J=ve===void 0?Ja:ve,ke=z??_i,ie=R=>{R!=="menu"&&A&&(Fa(!1),X?.(!1,"trigger")),R!=="pin"&&J!==null&&(ki(null),H?.(null)),R!=="account"&&ke&&(Si(!1),U?.(!1))},Kt=(R,je)=>{R&&ie("menu"),Fa(R),X?.(R,je)},Ur=R=>{R!==null&&ie("pin"),ki(R),H?.(R)},Ti=R=>{R&&ie("account"),Si(R),U?.(R)};bi({open:ke,layerRef:Xa,triggerRef:wi,onClose:()=>Ti(!1)});let Hn=(0,de.useMemo)(()=>i&&i.length>0?[...l,...i.map(R=>R.align?R:{...R,align:"end"})]:l,[l,i]),Qd=k.map(R=>Bd(Hn,R)).filter(R=>R!==null),$d=Qd.filter(R=>R.pin.align!=="end"),Wa=new Map;for(let R of Qd)R.pin.align==="end"&&Wa.set(R.pin.id,R);for(let R of c){if(Wa.has(R))continue;let je=Bd(Hn,R,"end");je&&Wa.set(R,je)}if(o)for(let R of o){if(R.align==="start")continue;let je=Bd(Hn,R.id,"end");Wa.set(R.id,{pin:{...je?.pin,...R,align:"end"},source:R.hasMenu===!1?null:je?.source??null,level:je?.level??2,holds:je?.holds??new Set})}let Xd=[...Wa.values()],vc=$d.map(R=>R.pin),el=Xd.map(R=>R.pin),fb=el.length>0?[...vc,...el]:vc,hb=E?R=>{let je=new Set(R),yc=[...R];E(k.map(nl=>je.has(nl)?yc.shift()??nl:nl))}:void 0,mb=s?R=>{let je=c.length>0?c:el.map(rl=>rl.id),yc=new Set(R),nl=[...R];s(je.map(rl=>yc.has(rl)?nl.shift()??rl:rl))}:void 0,Zd=$d.slice(0,mc()),Fd=Xd.slice(0,mc()),Ni=Fd.length>0?[...Zd,...Fd]:Zd,Jd=U1(Hn),tl=Jd?.id??null,Wd=tl===null?void 0:Ni.find(R=>!R.pin.disabled&&R.pin.id===tl)??Ni.find(R=>!R.pin.disabled&&R.holds.has(tl)),Mi=J===null?void 0:Ni.find(R=>!R.pin.disabled&&R.pin.id===J&&R.source),bc=Jd?.path??[{label:r}],gb=bc.map((R,je)=>R.href&&je<bc.length-1?{id:`${gn}-crumb-${je}`,label:R.label,href:R.href}:{id:`${gn}-crumb-${je}`,label:R.label}),ep=(0,de.useRef)(null),tp=hc(void 0,ep),vb=A?tp==="sheet"?"sheet":"expanded":Mi?"drop":"closed",np=S?.unread??0,rp=f!=null&&f!==!1,bb=Gd({seasonalThemes:h,availableThemes:u}),yb=le["data-tcrn-theme"]??(d==="halloween"||bb.includes("halloween")?d:void 0);return(0,_.jsxs)("div",{"data-shell":"",...le,ref:ep,className:O("tcrn-product-shell",Ue),"data-state":vb,lang:y?.lang??le.lang??ur(b),"data-current-locale":b,"data-package-backed-product-shell-boundary":"top-band-shell-v2","data-product-shell-pattern":"top-band","data-product-shell-theme":d,"data-tcrn-theme":yb,"data-product-shell-top-banner":rp?"present":void 0,"data-product-shell-effect-boundary":"ds-owned-tokens-motion-focus","data-product-shell-consumer-scope":"ia-data-route-labels-content-callbacks","data-product-shell-semantic-api":"menu-pins-theme-locale","data-product-shell-header-actions":v?"present":"absent","data-product-shell-current-route-label-key":a,children:[(0,_.jsxs)("svg",{className:"tcrn-shell-grain","aria-hidden":"true",children:[(0,_.jsxs)("filter",{id:`${gn}-grain`,children:[(0,_.jsx)("feTurbulence",{type:"fractalNoise",baseFrequency:"0.9",numOctaves:2,stitchTiles:"stitch"}),(0,_.jsx)("feColorMatrix",{type:"saturate",values:"0"})]}),(0,_.jsx)("rect",{width:"100%",height:"100%",filter:`url(#${gn}-grain)`})]}),(0,_.jsx)(db,{href:`#${ae}`,children:mn}),(0,_.jsxs)("header",{className:"tcrn-shell-strip","aria-label":xt(Wt.shellControlsOf(t)),"data-shell-strip":"","data-product-shell-region":"strip",children:[(0,_.jsx)(Td,{ref:hr,productId:n,expanded:A,"aria-controls":Vr,locale:b,onClick:()=>Kt(!A,"trigger")}),(0,_.jsx)(gc,{items:vc,selectedId:Wd?.pin.id??null,openId:Mi?.pin.id??null,onOpenChange:Ur,menuIdOf:qr,locale:b,landmarkLabel:Pe,onPinsReorder:hb}),el.length>0?(0,_.jsxs)(_.Fragment,{children:[(0,_.jsx)(gc,{align:"end",items:el,selectedId:Wd?.pin.id??null,openId:Mi?.pin.id??null,onOpenChange:Ur,menuIdOf:qr,locale:b,landmarkLabel:Pe,onPinsReorder:mb}),(0,_.jsx)("span",{className:"tcrn-shell-strip__divider","aria-hidden":"true","data-shell-strip-divider":""})]}):null,(0,_.jsxs)("div",{className:"tcrn-shell-cluster","data-cluster":"",children:[v?(0,_.jsx)("div",{className:"tcrn-product-shell__header-actions","data-product-shell-region":"header-actions",children:v}):null,S?(0,_.jsxs)("button",{type:"button",className:"tcrn-shell-bell","aria-label":ze.notificationsOf(np),"data-shell-bell":"",onClick:S.onOpen,children:[(0,_.jsx)(ee,{name:"bell",size:"lg"}),np>0?(0,_.jsx)("i",{className:"tcrn-shell-bell__dot","aria-hidden":"true"}):null]}):null,(0,_.jsxs)("div",{className:"tcrn-shell-account","data-shell-account":"",children:[(0,_.jsx)("button",{ref:wi,type:"button",className:"tcrn-shell-avatar","aria-label":x?ze.accountMenuOf(x.name):ze.account,"aria-haspopup":"dialog","aria-expanded":ke,"aria-controls":$a,"data-shell-avatar":"",onClick:()=>Ti(!ke),children:x?(0,_.jsx)("span",{"aria-hidden":"true",children:G1(x)}):(0,_.jsx)(ee,{name:"users",size:"sm"})}),ke?(0,_.jsxs)("section",{ref:Xa,id:$a,className:"tcrn-shell-account__panel",role:"dialog","aria-modal":"false","aria-label":xt(ze.account),"data-panel":"account",children:[x?(0,_.jsxs)("p",{className:"tcrn-shell-account__who",children:[(0,_.jsx)("b",{title:x.name,children:x.name}),(0,_.jsx)("span",{title:e,children:e})]}):null,w&&w.length>0?(0,_.jsxs)("nav",{className:"tcrn-shell-account__products","aria-label":xt(ze.switchProduct),"data-shell-products":"",children:[(0,_.jsx)("span",{className:"tcrn-shell-account__heading","aria-hidden":"true",children:ze.switchProduct}),w.map(R=>(0,_.jsx)(Cd,{href:R.href,selected:R.current,locale:b,title:R.label,"data-shell-product":R.id,children:R.label},R.id))]}):null,(0,_.jsxs)("div",{className:"tcrn-shell-account__prefs",role:"group","aria-label":ze.themeAndLanguage,"data-shell-preferences":"",children:[(0,_.jsx)(Id,{currentTheme:d,seasonalThemes:h,availableThemes:u,locale:b,onThemeChange:B}),(0,_.jsx)(jd,{locales:p,currentLocale:b,open:g,onOpenChange:q,onLocaleChange:re})]})]}):null]})]})]}),rp?(0,_.jsx)("div",{className:"tcrn-product-shell__top-banner","data-top-banner":"","data-product-shell-region":"top-banner",children:f}):null,(0,_.jsx)(zd,{presentation:tp,id:Vr,open:A,focusOnOpen:C,onOpenChange:Kt,triggerRef:hr,productId:n,groups:Hn,selectedId:tl,currentPath:bc,pinnedIds:k,onPinnedChange:D,pinnedItems:fb,searchPlaceholder:$,searchProvider:xe,onSearchQueryChange:oe,query:Se,defaultQuery:be,onQueryChange:qe,shortcut:j,locale:b,previewStates:N,landmarkLabel:Pe}),Ni.map(R=>R.source?(0,_.jsx)(Rd,{id:qr(R.pin.id),source:R.source,level:R.level,open:Mi===R,focusOnOpen:C,cascadeBoundaryRef:M,onOpenChange:je=>{je||Ur(null)},selectedId:tl,pinnedIds:k,onPinnedChange:D,locale:b,previewStates:N,landmarkLabel:Pe},R.pin.id):null),(0,_.jsx)("div",{className:"tcrn-product-shell__paper","data-paper":"","data-product-shell-region":"paper",children:(0,_.jsxs)(Jt,{id:ae,className:"tcrn-product-shell__main","data-product-shell-region":"content","aria-label":On,tabIndex:0,children:[(0,_.jsx)(Yd,{...L,breadcrumbs:L.breadcrumbs??gb,locale:L.locale??b,headingLevel:L.headingLevel??1,landmarkLabel:L.landmarkLabel??Pe}),m]})})]})}var iS=3600*24*365;var Yt=V(W(),1);function Yd({title:e,description:t,breadcrumbs:n=[],meta:r,actions:a=[],density:l="compact",locale:i,headingLevel:o,landmarkLabel:c}){let s=Dn(i),f=It(i),h=s?.copy.chrome.breadcrumb??K1(i).breadcrumbs,u=c?.trim();return(0,Yt.jsxs)("header",{className:"tcrn-page-header","data-pattern":"page-header","data-density":l,children:[n.length?(0,Yt.jsx)(cb,{label:u?f.landmarkOf(u,h):h,locale:i,items:n.map((p,b)=>({id:p.id,label:p.label,href:p.href,selected:!p.href&&b===n.length-1}))}):null,(0,Yt.jsxs)("div",{className:"tcrn-page-header__body",children:[(0,Yt.jsxs)("div",{className:"tcrn-page-header__lead",children:[(0,Yt.jsx)(fn,{level:o===1?1:2,visualLevel:2,className:"tcrn-page-header__title",title:e,children:e}),t?(0,Yt.jsx)(dr,{className:"tcrn-page-header__description",children:t}):null]}),r?(0,Yt.jsx)("div",{className:"tcrn-page-header__meta",children:r}):null,a?(0,Yt.jsx)("div",{className:"tcrn-page-header__actions",children:Array.isArray(a)?a.map(p=>(0,Yt.jsx)(Ct,{type:"button",size:"sm",disabled:!0,disabledReason:p.disabledReason,children:p.label},p.id)):a}):null]})]})}var Y1={"zh-CN":{subNav:"\u5C40\u90E8\u5BFC\u822A",savedViewToolbar:"\u5DF2\u4FDD\u5B58\u7684\u89C6\u56FE",savedViewToolbarTabs:e=>`${e}\u6807\u7B7E`,savedViewToolbarFilters:e=>`${e}\u8FC7\u6EE4`,savedViewReset:"\u91CD\u7F6E\u89C6\u56FE",viewTabs:"\u89C6\u56FE",quickFilters:"\u5FEB\u6377\u8FC7\u6EE4",inlineCreate:"\u6DFB\u52A0\u8BB0\u5F55",metadata:"\u5143\u6570\u636E",tocRail:"\u9875\u9762\u5BFC\u822A",labelSet:"\u6807\u7B7E",allFilter:"\u5168\u90E8",recordTable:"\u8BB0\u5F55\u8868",splitView:"\u5206\u680F\u89C6\u56FE",laneBoard:"\u6CF3\u9053\u770B\u677F",relationGraph:"\u5173\u7CFB\u56FE",attachments:"\u9644\u4EF6",activity:"\u6D3B\u52A8",treeNav:"\u9875\u9762\u5BFC\u822A",inlineComments:"\u884C\u5185\u8BC4\u8BBA",versionHistory:"\u7248\u672C\u5386\u53F2",templates:"\u6A21\u677F",searchResults:"\u641C\u7D22\u7ED3\u679C",breadcrumbs:"\u9762\u5305\u5C51\u5BFC\u822A",relationshipsOf:e=>`${e}\u7684\u5173\u8054`,relationshipFallbackOf:e=>`${e}\u5173\u8054\u56DE\u9000\u8868`,referencesOf:e=>`${e}\u7684\u5F15\u7528`},en:{subNav:"Local navigation",savedViewToolbar:"Saved views",savedViewToolbarTabs:e=>`${e} tabs`,savedViewToolbarFilters:e=>`${e} filters`,savedViewReset:"Reset view",viewTabs:"Views",quickFilters:"Quick filters",inlineCreate:"Add record",metadata:"Metadata",tocRail:"Page navigation",labelSet:"Labels",allFilter:"All",recordTable:"Record table",splitView:"Split view",laneBoard:"Lane board",relationGraph:"Relation graph",attachments:"Attachments",activity:"Activity",treeNav:"Page navigation",inlineComments:"Inline comments",versionHistory:"Version history",templates:"Templates",searchResults:"Search results",breadcrumbs:"Breadcrumbs",relationshipsOf:e=>`${e} relationships`,relationshipFallbackOf:e=>`${e} relationship fallback`,referencesOf:e=>`${e} references`},ja:{subNav:"\u30ED\u30FC\u30AB\u30EB\u30CA\u30D3\u30B2\u30FC\u30B7\u30E7\u30F3",savedViewToolbar:"\u4FDD\u5B58\u3057\u305F\u30D3\u30E5\u30FC",savedViewToolbarTabs:e=>`${e}\u306E\u30BF\u30D6`,savedViewToolbarFilters:e=>`${e}\u306E\u30D5\u30A3\u30EB\u30BF\u30FC`,savedViewReset:"\u30D3\u30E5\u30FC\u3092\u30EA\u30BB\u30C3\u30C8",viewTabs:"\u30D3\u30E5\u30FC",quickFilters:"\u30AF\u30A4\u30C3\u30AF\u30D5\u30A3\u30EB\u30BF\u30FC",inlineCreate:"\u30EC\u30B3\u30FC\u30C9\u3092\u8FFD\u52A0",metadata:"\u30E1\u30BF\u30C7\u30FC\u30BF",tocRail:"\u30DA\u30FC\u30B8\u30CA\u30D3\u30B2\u30FC\u30B7\u30E7\u30F3",labelSet:"\u30E9\u30D9\u30EB",allFilter:"\u3059\u3079\u3066",recordTable:"\u30EC\u30B3\u30FC\u30C9\u8868",splitView:"\u5206\u5272\u30D3\u30E5\u30FC",laneBoard:"\u30EC\u30FC\u30F3\u30DC\u30FC\u30C9",relationGraph:"\u95A2\u4FC2\u30B0\u30E9\u30D5",attachments:"\u6DFB\u4ED8\u30D5\u30A1\u30A4\u30EB",activity:"\u30A2\u30AF\u30C6\u30A3\u30D3\u30C6\u30A3",treeNav:"\u30DA\u30FC\u30B8\u30CA\u30D3\u30B2\u30FC\u30B7\u30E7\u30F3",inlineComments:"\u30A4\u30F3\u30E9\u30A4\u30F3\u30B3\u30E1\u30F3\u30C8",versionHistory:"\u30D0\u30FC\u30B8\u30E7\u30F3\u5C65\u6B74",templates:"\u30C6\u30F3\u30D7\u30EC\u30FC\u30C8",searchResults:"\u691C\u7D22\u7D50\u679C",breadcrumbs:"\u30D1\u30F3\u304F\u305A\u30EA\u30B9\u30C8",relationshipsOf:e=>`${e}\u306E\u95A2\u9023`,relationshipFallbackOf:e=>`${e}\u306E\u95A2\u9023\u30D5\u30A9\u30FC\u30EB\u30D0\u30C3\u30AF\u8868`,referencesOf:e=>`${e}\u306E\u53C2\u7167`},ko:{subNav:"\uB85C\uCEEC \uD0D0\uC0C9",savedViewToolbar:"\uC800\uC7A5\uB41C \uBCF4\uAE30",savedViewToolbarTabs:e=>`${e} \uD0ED`,savedViewToolbarFilters:e=>`${e} \uD544\uD130`,savedViewReset:"\uBCF4\uAE30 \uCD08\uAE30\uD654",viewTabs:"\uBCF4\uAE30",quickFilters:"\uBE60\uB978 \uD544\uD130",inlineCreate:"\uB808\uCF54\uB4DC \uCD94\uAC00",metadata:"\uBA54\uD0C0\uB370\uC774\uD130",tocRail:"\uD398\uC774\uC9C0 \uD0D0\uC0C9",labelSet:"\uB808\uC774\uBE14",allFilter:"\uC804\uCCB4",recordTable:"\uB808\uCF54\uB4DC \uD45C",splitView:"\uBD84\uD560 \uBCF4\uAE30",laneBoard:"\uB808\uC778 \uBCF4\uB4DC",relationGraph:"\uAD00\uACC4 \uADF8\uB798\uD504",attachments:"\uCCA8\uBD80",activity:"\uD65C\uB3D9",treeNav:"\uD398\uC774\uC9C0 \uD0D0\uC0C9",inlineComments:"\uC778\uB77C\uC778 \uB313\uAE00",versionHistory:"\uBC84\uC804 \uAE30\uB85D",templates:"\uD15C\uD50C\uB9BF",searchResults:"\uAC80\uC0C9 \uACB0\uACFC",breadcrumbs:"\uC774\uB3D9 \uACBD\uB85C",relationshipsOf:e=>`${e} \uAD00\uACC4`,relationshipFallbackOf:e=>`${e} \uAD00\uACC4 \uB300\uCCB4 \uD45C`,referencesOf:e=>`${e} \uCC38\uC870`},fr:{subNav:"Navigation locale",savedViewToolbar:"Vues enregistr\xE9es",savedViewToolbarTabs:e=>`Onglets : ${e}`,savedViewToolbarFilters:e=>`Filtres : ${e}`,savedViewReset:"R\xE9initialiser la vue",viewTabs:"Vues",quickFilters:"Filtres rapides",inlineCreate:"Ajouter un enregistrement",metadata:"M\xE9tadonn\xE9es",tocRail:"Navigation de page",labelSet:"\xC9tiquettes",allFilter:"Tous",recordTable:"Tableau des enregistrements",splitView:"Vue divis\xE9e",laneBoard:"Tableau en couloirs",relationGraph:"Graphe de relations",attachments:"Pi\xE8ces jointes",activity:"Activit\xE9",treeNav:"Navigation des pages",inlineComments:"Commentaires en ligne",versionHistory:"Historique des versions",templates:"Mod\xE8les",searchResults:"R\xE9sultats de recherche",breadcrumbs:"Fil d\u2019Ariane",relationshipsOf:e=>`Relations : ${e}`,relationshipFallbackOf:e=>`Tableau de secours des relations : ${e}`,referencesOf:e=>`R\xE9f\xE9rences : ${e}`}};function K1(e){return Y1[dn(e)]}var xi=V(Ae(),1);var Kd=V(W(),1);var export_Fragment=Br.Fragment;var export_createElement=Br.createElement;var export_createPortal=$1.createPortal;var export_createRoot=Q1.createRoot;var export_useCallback=Br.useCallback;var export_useEffect=Br.useEffect;var export_useMemo=Br.useMemo;var export_useRef=Br.useRef;var export_useState=Br.useState;export{bd as Badge,Ct as Button,cv as ButtonGroup,wv as Checkbox,oc as ClipboardCopyButton,mv as ConfirmActionDialog,md as Dialog,xd as EmptyState,export_Fragment as Fragment,ee as Icon,Ha as IconButton,yd as InlineAlert,gv as Input,ov as LinkButton,xv as MultiSelect,vv as NumberInput,hv as Popover,pb as ProductShell,pi as SearchInput,yv as Select,jd as ShellLocaleMenu,Id as ShellThemeToggle,Mv as StatusDot,kv as Switch,wd as TableShell,sb as Tabs,bv as Textarea,fv as Tooltip,export_createElement as createElement,export_createPortal as createPortal,export_createRoot as createRoot,export_useCallback as useCallback,export_useEffect as useEffect,export_useMemo as useMemo,export_useRef as useRef,export_useState as useState};
/*! Bundled license information:

react/cjs/react.production.js:
  (**
   * @license React
   * react.production.js
   *
   * Copyright (c) Meta Platforms, Inc. and affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)

scheduler/cjs/scheduler.production.js:
  (**
   * @license React
   * scheduler.production.js
   *
   * Copyright (c) Meta Platforms, Inc. and affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)

react-dom/cjs/react-dom.production.js:
  (**
   * @license React
   * react-dom.production.js
   *
   * Copyright (c) Meta Platforms, Inc. and affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)

react-dom/cjs/react-dom-client.production.js:
  (**
   * @license React
   * react-dom-client.production.js
   *
   * Copyright (c) Meta Platforms, Inc. and affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)

react/cjs/react-jsx-runtime.production.js:
  (**
   * @license React
   * react-jsx-runtime.production.js
   *
   * Copyright (c) Meta Platforms, Inc. and affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)
*/
