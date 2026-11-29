import Script from 'next/script';

// beforeInteractive so fbq exists before React hydrates and fires PageView.
const PIXEL = (process.env.NEXT_PUBLIC_META_PIXEL_ID || '').trim();

export function MetaPixelBootstrap() {
  if (!/^\d+$/.test(PIXEL)) return null;
  const snippet = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
(function(){var pid='${PIXEL}';var vid=null;try{vid=localStorage.getItem('pa_vid');if(!vid){vid=(crypto.randomUUID&&crypto.randomUUID())||String(Date.now());localStorage.setItem('pa_vid',vid);}document.cookie='pa_vid='+encodeURIComponent(vid)+';path=/;max-age=31536000;SameSite=Lax';}catch(e){}fbq('set','autoConfig',false,pid);fbq('init',pid,vid?{external_id:vid}:{});})();`;
  return (
    <Script id="meta-pixel" strategy="beforeInteractive">
      {snippet}
    </Script>
  );
}
