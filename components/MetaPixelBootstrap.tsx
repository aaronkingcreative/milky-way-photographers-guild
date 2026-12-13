import Script from 'next/script';

// beforeInteractive so fbq exists before React hydrates.
// Init with autoConfig off and disablePushState so the library does not fire a PageView without an eventID.
// This script fires the first PageView itself, with a byte-identical eventID on the pixel and the CAPI beacon.
// It also creates _fbp (and _fbc from fbclid) before init so both sides send the same values.
// NOTE: this snippet lives in a template literal, so backslashes are eaten (\/ becomes /). Never use regex escapes in it.
const PIXEL = (process.env.NEXT_PUBLIC_META_PIXEL_ID || '').trim();
const TRACK = process.env.NEXT_PUBLIC_TRACK_ENDPOINT || 'https://onlinecourses.photogadventures.com/api/track';

export function MetaPixelBootstrap() {
  if (!/^\d+$/.test(PIXEL)) return null;
  const snippet = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
(function(){if(window.__paPixelInit)return;window.__paPixelInit=true;var pid='${PIXEL}';var trackUrl='${TRACK}';function uuid(){try{if(crypto.randomUUID)return crypto.randomUUID();}catch(e){}return String(Date.now())+'-'+Math.random().toString(36).slice(2);}function cookieGet(n){var m=document.cookie.match(new RegExp('(?:^|; )'+n+'=([^;]*)'));return m?decodeURIComponent(m[1]):null;}function cookieSet(n,v,days){try{document.cookie=n+'='+encodeURIComponent(v)+';path=/;max-age='+(days*86400)+';SameSite=Lax';}catch(e){}}var vid=null;try{vid=localStorage.getItem('pa_vid');if(!vid){vid=uuid();localStorage.setItem('pa_vid',vid);}cookieSet('pa_vid',vid,365);}catch(e){vid=vid||uuid();}var fbp=cookieGet('_fbp');if(!fbp){fbp='fb.1.'+Date.now()+'.'+String(Math.floor(Math.random()*1e16));cookieSet('_fbp',fbp,90);}var fbc=cookieGet('_fbc');if(!fbc){try{var clid=new URL(location.href).searchParams.get('fbclid');if(clid){fbc='fb.1.'+Date.now()+'.'+clid;cookieSet('_fbc',fbc,90);}}catch(e){}}try{fbq.disablePushState=true;}catch(e){}fbq('set','autoConfig',false,pid);fbq('init',pid,vid?{external_id:vid}:{});var eventId=uuid();var path=location.pathname;var seg=path.split('/')[1]||'';var ext=path.indexOf('.')>-1?path.split('.').pop().toLowerCase():'';var skip=seg==='api'||seg==='admin'||seg==='_next'||seg==='l'||['xml','json','txt','ico','map','webmanifest'].indexOf(ext)>-1;if(skip)return;window.__paPv={path:path,eventId:eventId};fbq('track','PageView',{},{eventID:eventId});try{var u=new URL(location.href);var refHost=null;try{if(document.referrer)refHost=new URL(document.referrer).hostname;}catch(e){}var body=JSON.stringify({event:'PageView',event_id:eventId,visitor_id:vid,path:path,url:location.origin+path,fbp:fbp,fbc:fbc||null,utm_source:u.searchParams.get('utm_source'),utm_medium:u.searchParams.get('utm_medium'),utm_campaign:u.searchParams.get('utm_campaign'),referrer_host:refHost,screen_w:window.innerWidth});if(!navigator.sendBeacon||!navigator.sendBeacon(trackUrl,new Blob([body],{type:'text/plain'}))){fetch(trackUrl,{method:'POST',body:body,keepalive:true,mode:'no-cors',headers:{'content-type':'text/plain'}}).catch(function(){});}}catch(e){}})();`;
  return (
    <Script id="meta-pixel" strategy="beforeInteractive">
      {snippet}
    </Script>
  );
}
