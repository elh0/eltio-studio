/* No sideways overflow: iOS Safari widens an iframe to fit its content, which shows as a sliver at the phone's edge. */
(function(){var st=document.createElement('style');st.textContent='html,body{max-width:100%;overflow-x:hidden!important;-webkit-text-size-adjust:100%;text-size-adjust:100%}';(document.head||document.documentElement).appendChild(st)})();
/* Keep scrolling inside the frame: a page's own scrollIntoView or focus must never slide eltio.studio's carousel. */
(function(){
  var P=Element.prototype;
  P.scrollIntoView=function(o){var r=this.getBoundingClientRect(),b=(o&&typeof o=='object'&&o.block)||(o===false?'end':'start'),y=r.top;
    if(b=='center')y=r.top+r.height/2-innerHeight/2;else if(b=='end')y=r.bottom-innerHeight;else if(b=='nearest')y=r.top<0?r.top:(r.bottom>innerHeight?r.bottom-innerHeight:0);
    var p=this.parentElement;while(p&&p!==document.body&&p!==document.documentElement){var cs=getComputedStyle(p);if(/auto|scroll/.test(cs.overflowY)&&p.scrollHeight>p.clientHeight){var pr=p.getBoundingClientRect();p.scrollTop+=r.top-pr.top;return}p=p.parentElement}
    window.scrollBy({top:y,behavior:(o&&o.behavior)||'auto'})};
  var F=HTMLElement.prototype.focus;HTMLElement.prototype.focus=function(o){return F.call(this,Object.assign({},o||{},{preventScroll:true}))};
})();
/* Copies of the real sites, shown inside eltio.studio. Links open the real site in a new tab; nothing navigates the frame away. */
(function(){
  var REAL={os:'https://outandscout.com/',lw:'https://lampwerk.com/',ag2:'https://a-glo.com/',eo:null};
  var m=location.pathname.match(/\/live\/([^\/]+)\//),key=m&&m[1],real=key&&REAL[key];
  if(!(key in REAL))return; /* the app tap-throughs keep their own links */
  function out(u){if(u)window.open(u,'_blank','noopener')}
  document.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;
    var h=a.getAttribute('href');if(!h||h.charAt(0)=='#'||/^javascript:/i.test(h))return;
    if(/^(mailto|tel):/i.test(h)){if(key=='eo')e.preventDefault();return}
    e.preventDefault();
    if(key=='eo')return; /* the portfolio's own pages stay out of the frame */
    out(/^https?:/i.test(h)?h:new URL(h,real).href);
  },true);
  document.addEventListener('submit',function(e){e.preventDefault();out(real)},true);
})();
