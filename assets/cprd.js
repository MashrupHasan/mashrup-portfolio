/* CPRD role page: figure explorer, number counters, full-size viewer */
(function(){
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* figure explorer: advances on its own while on screen, stops for good once someone picks a figure */
  const fx=document.querySelector('.cr-fx');
  if(fx){
    const slides=[...fx.querySelectorAll('.cr-slide')], tabs=[...fx.querySelectorAll('[role=tab]')];
    const cap=fx.querySelector('.cr-fx-cap'), list=fx.querySelector('.cr-tabs');
    let at=0, auto=!still, seen=false, hover=false, timer=null;
    function show(i){
      at=(i+slides.length)%slides.length;
      slides.forEach((s,k)=>s.classList.toggle('on',k===at));
      tabs.forEach((t,k)=>{ t.setAttribute('aria-selected',k===at); t.tabIndex=k===at?0:-1; });
      cap.textContent=slides[at].querySelector('img').dataset.cap;
      const t=tabs[at];
      if(list.scrollWidth>list.clientWidth) list.scrollTo({left:t.offsetLeft-list.offsetLeft-18,behavior:still?'auto':'smooth'});
    }
    function run(){
      clearTimeout(timer); fx.classList.remove('play');
      if(!(auto&&seen&&!hover)) return;
      void fx.offsetWidth; fx.classList.add('play');
      timer=setTimeout(()=>{ show(at+1); run(); },6000);
    }
    function pick(i){ auto=false; show(i); run(); }
    tabs.forEach((t,i)=>t.addEventListener('click',()=>pick(i)));
    fx.querySelector('.prev').addEventListener('click',()=>pick(at-1));
    fx.querySelector('.next').addEventListener('click',()=>pick(at+1));
    fx.addEventListener('keydown',e=>{
      const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];
      if(!d) return; e.preventDefault(); pick(at+d);
      if(e.target.getAttribute('role')==='tab') tabs[at].focus();
    });
    let x0=null; const stage=fx.querySelector('.cr-fx-stage');
    stage.addEventListener('touchstart',e=>{ x0=e.touches[0].clientX; },{passive:true});
    stage.addEventListener('touchend',e=>{ if(x0===null) return; const d=e.changedTouches[0].clientX-x0; x0=null; if(Math.abs(d)>45) pick(at+(d<0?1:-1)); });
    fx.addEventListener('mouseenter',()=>{ hover=true; run(); });
    fx.addEventListener('mouseleave',()=>{ hover=false; run(); });
    fx.addEventListener('focusin',()=>{ hover=true; run(); });
    fx.addEventListener('focusout',()=>{ hover=false; run(); });
    new IntersectionObserver(es=>{ seen=es[0].isIntersecting; run(); },{threshold:.5}).observe(fx);
  }

  /* numbers count up, bars grow, the first time they are seen */
  if(!still){
    const io=new IntersectionObserver(es=>es.forEach(e=>{
      if(!e.isIntersecting) return; io.unobserve(e.target);
      const el=e.target;
      if(el.classList.contains('cr-bar')){ el.firstElementChild.animate([{width:'0%'},{width:getComputedStyle(el.firstElementChild).getPropertyValue('--w').trim()}],{duration:1400,delay:200,fill:'backwards',easing:'cubic-bezier(.22,1,.36,1)'}); return; }
      const n=+el.dataset.n, s=el.dataset.s||'', d=el.dataset.d?+el.dataset.d:(n%1?1:0), end=el.textContent, t0=performance.now();
      (function f(t){ const k=Math.min(1,Math.max(0,(t-t0)/1300)); el.textContent=k<1?(n*(1-Math.pow(1-k,3))).toFixed(d)+s:end; if(k<1) requestAnimationFrame(f); })(t0);
    }),{threshold:.6});
    document.querySelectorAll('[data-n],.cr-bar').forEach(el=>io.observe(el));
  }

  /* full-size viewer: arrows, keyboard, swipe; each picture appears once */
  const btns=[...document.querySelectorAll('[data-lb]')], shots=[];
  btns.forEach(b=>{ const im=b.querySelector('img'); if(!shots.some(s=>s.src===im.src)) shots.push({src:im.src,alt:im.alt,cap:im.dataset.cap}); });
  const lb=document.createElement('div');
  lb.className='cr-lb'; lb.setAttribute('role','dialog'); lb.setAttribute('aria-modal','true'); lb.setAttribute('aria-label','Image viewer');
  lb.innerHTML='<div class="cr-lb-img"><img alt=""></div><p></p><button type="button" class="p" aria-label="Previous image">←</button><button type="button" class="n" aria-label="Next image">→</button><button type="button" class="x" aria-label="Close">×</button>';
  document.body.appendChild(lb);
  const im=lb.querySelector('img'), txt=lb.querySelector('p'); let cur=0, back=null;
  function open(i){ cur=(i+shots.length)%shots.length; im.src=shots[cur].src; im.alt=shots[cur].alt;
    txt.innerHTML='<b></b><span></span>'; txt.firstChild.textContent=(cur+1)+'/'+shots.length; txt.lastChild.textContent=shots[cur].cap; }
  function close(){ lb.classList.remove('open'); document.documentElement.style.overflow=''; if(back) back.focus({preventScroll:true}); }
  btns.forEach(b=>b.addEventListener('click',()=>{ back=b; open(shots.findIndex(s=>s.src===b.querySelector('img').src)); lb.classList.add('open'); document.documentElement.style.overflow='hidden'; lb.querySelector('.x').focus(); }));
  lb.addEventListener('click',e=>{ if(e.target.closest('.p')) open(cur-1); else if(e.target.closest('.n')) open(cur+1); else if(e.target!==im&&!e.target.closest('p')) close(); });
  document.addEventListener('keydown',e=>{
    if(!lb.classList.contains('open')) return;
    if(e.key==='Escape') close(); else if(e.key==='ArrowRight') open(cur+1); else if(e.key==='ArrowLeft') open(cur-1);
    else if(e.key==='Tab'){ const f=[...lb.querySelectorAll('button')], k=f.indexOf(document.activeElement); e.preventDefault(); f[(k+(e.shiftKey?-1:1)+f.length)%f.length].focus(); }
  });
  let lx=null;
  lb.addEventListener('touchstart',e=>{ lx=e.touches[0].clientX; },{passive:true});
  lb.addEventListener('touchend',e=>{ if(lx===null) return; const d=e.changedTouches[0].clientX-lx; lx=null; if(Math.abs(d)>45) open(cur+(d<0?1:-1)); });
})();
