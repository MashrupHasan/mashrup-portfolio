/* ---------- custom cursor ---------- */
(function(){
  const dot=document.getElementById('cdot'), ring=document.getElementById('cring');
  if(!dot||!ring) return;
  if(window.matchMedia('(hover:none), (pointer:coarse)').matches) return;
  let mx=0,my=0,rx=0,ry=0;
  document.addEventListener('mousemove', e=>{
    mx=e.clientX; my=e.clientY;
    dot.style.left=mx+'px'; dot.style.top=my+'px';
  });
  (function anim(){
    rx+=(mx-rx)*0.14; ry+=(my-ry)*0.14;
    ring.style.left=rx+'px'; ring.style.top=ry+'px';
    requestAnimationFrame(anim);
  })();
  document.addEventListener('mouseover', e=>{
    const h=e.target.closest('a,button,.chip,[data-bp]');
    ring.style.opacity=h?'1':'0';
    dot.style.width=h?'3px':'6px'; dot.style.height=h?'3px':'6px';
  });
})();

/* ---------- fluid pointer motion: magnetic buttons + 3D tilt cards ---------- */
(function(){
  if(window.matchMedia('(hover:none), (pointer:coarse)').matches) return;

  // each element eases toward its pointer target every frame and glides home on leave,
  // then clears its inline transform so CSS (reveal, hover) owns it again
  function track(el, kind){
    const s={tx:0,ty:0,x:0,y:0,tl:0,l:0,running:false};
    const eps=kind==='magnet'?0.05:0.0008;
    function step(){
      const k=s.tl?0.15:0.085;
      s.x+=(s.tx-s.x)*k; s.y+=(s.ty-s.y)*k; s.l+=(s.tl-s.l)*k;
      if(!s.tl && Math.abs(s.x)<eps && Math.abs(s.y)<eps && s.l<0.005){
        el.style.transform=''; s.running=false; return;
      }
      el.style.transform = kind==='magnet'
        ? 'translate('+s.x.toFixed(2)+'px,'+s.y.toFixed(2)+'px)'
        : 'perspective(900px) rotateX('+(s.y*-6).toFixed(3)+'deg) rotateY('+(s.x*6).toFixed(3)+'deg) translateY('+(s.l*-4).toFixed(2)+'px)';
      requestAnimationFrame(step);
    }
    function kick(){ if(!s.running){ s.running=true; requestAnimationFrame(step); } }
    el.addEventListener('mousemove', e=>{
      const r=el.getBoundingClientRect();
      if(kind==='magnet'){ s.tx=(e.clientX-r.left-r.width/2)*0.22; s.ty=(e.clientY-r.top-r.height/2)*0.38; }
      else { s.tx=(e.clientX-r.left)/r.width-0.5; s.ty=(e.clientY-r.top)/r.height-0.5; }
      s.tl=1; kick();
    });
    el.addEventListener('mouseleave', ()=>{ s.tx=0; s.ty=0; s.tl=0; kick(); });
  }
  document.querySelectorAll('[data-magnet]').forEach(el=>track(el,'magnet'));
  document.querySelectorAll('[data-tilt]').forEach(el=>track(el,'tilt'));
})();

/* ---------- scroll: progress bar, nav shrink, hero parallax, hud ---------- */
(function(){
  const pbar=document.getElementById('pbar');
  const nav=document.getElementById('nav');
  if(!pbar||!nav) return;
  const heroName=document.getElementById('heroName');
  const heroPhotoCol=document.getElementById('heroPhotoCol');
  const hudScroll=document.getElementById('hudScroll');
  const globeWrap=document.querySelector('.globe-wrap');

  // hero name: each line rises out of its own mask on load (CSS drives the timing)
  if(heroName && !heroName.querySelector('.ln')){
    heroName.innerHTML=heroName.innerHTML.split(/<br\s*\/?>/i)
      .map(t=>'<span class="ln"><span>'+t.trim()+'</span></span>').join('');
  }

  // oversized section numbers drift against the scroll for depth
  const ghosts=[...document.querySelectorAll('.ghost-num')].map(el=>({el, top:0}));
  function measureGhosts(){ ghosts.forEach(g=>{ g.top=g.el.parentElement.getBoundingClientRect().top+window.scrollY; }); }
  const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(ghosts.length && !reduceMotion){ measureGhosts(); window.addEventListener('resize', measureGhosts); window.addEventListener('load', measureGhosts); }

  // scroll-linked visuals trail the real scroll position slightly so they glide
  let cur=window.scrollY, target=cur, running=false;
  function render(){
    cur+=(target-cur)*0.14;
    if(Math.abs(target-cur)<0.4) cur=target;
    const max=document.body.scrollHeight-window.innerHeight;
    pbar.style.width=(max>0?cur/max*100:0)+'%';
    if(heroName) heroName.style.transform='translate3d(0,'+(cur*0.06).toFixed(2)+'px,0)';
    if(heroPhotoCol) heroPhotoCol.style.transform='translate3d(0,'+(cur*-0.05).toFixed(2)+'px,0)';
    if(globeWrap) globeWrap.style.transform='translate3d(0,'+(cur*0.08).toFixed(2)+'px,0)';
    if(!reduceMotion) ghosts.forEach(g=>{
      const d=cur-g.top;
      if(d>-window.innerHeight*1.2 && d<window.innerHeight*1.6) g.el.style.transform='translate3d(0,'+(d*-0.1).toFixed(2)+'px,0)';
    });
    if(cur!==target) requestAnimationFrame(render); else running=false;
  }
  function onScroll(){
    target=window.scrollY;
    nav.dataset.s = target>80;
    if(hudScroll){
      hudScroll.textContent='Y '+String(Math.round(target)).padStart(4,'0')+'px';
      // the hero already shows location; keep the corner readout out of its fact strip
      if(heroName) hudScroll.parentElement.classList.toggle('hud-off', target<window.innerHeight*0.6);
    }
    if(!running){ running=true; requestAnimationFrame(render); }
  }
  window.addEventListener('scroll', onScroll, {passive:true});
  onScroll();
})();

/* ---------- reveal on scroll ---------- */
(function(){
  const io=new IntersectionObserver(entries=>{
    entries.forEach(e=>{
      if(e.isIntersecting){
        const el=e.target;
        el.classList.add('vis');
        io.unobserve(el);
        // once settled, hand the element back to its own CSS so hover transitions
        // aren't slowed by the reveal's long duration or stagger delay
        const d=parseFloat(el.style.getPropertyValue('--rd'))||0;
        setTimeout(()=>{ el.removeAttribute('data-a'); el.removeAttribute('data-al'); el.style.removeProperty('--rd'); }, d+1300);
      }
    });
  },{threshold:0.08, rootMargin:'0px 0px -40px 0px'});

  // Content that should reveal individually rather than as one block. 'fade' skips the
  // translate so it can't fight the inline transform that data-tilt/data-magnet write.
  const TARGETS=[
    ['.pub',''], ['.egrid > .card',''], ['.pcard','fade'], ['.acard','fade'],
    ['.skill-box','fade'], ['.bcard','fade'], ['.gfx-item','fade'], ['.vid-item','fade'], ['.awrow > div','fade'],
    ['.prose > h3',''], ['.prose > p',''], ['.prose > ol',''], ['.prose > ul',''],
    ['.fig-frame',''], ['.pshow',''], ['.ms-list > li',''],
    ['.clinks > a',''], ['.clinks > div',''], ['.stats > div',''], ['.meta-row > .meta-item',''],
    ['.filmtags-grid > .filmtag','fade'], ['.ptags > span','fade'], ['.fwrap > div','']
  ];
  // Blocks that wrap the above: drop their own reveal so children animate instead of double-fading.
  const UNWRAP='.prose, .skills-bento-wrap, .clinks, .stats, .meta-row, .awrow, .egrid';
  const SKIP='.hero, nav, #mobmenu, #dotnav, .poster-modal, .photo-lightbox, .gal-lightbox, .gal-item';

  function tag(root){
    (root||document).querySelectorAll(UNWRAP).forEach(el=>{
      if(el.hasAttribute('data-a')){ el.removeAttribute('data-a'); el.classList.add('vis'); }
    });
    TARGETS.forEach(([sel,variant])=>{
      (root||document).querySelectorAll(sel).forEach(el=>{
        if(el._rv||el.hasAttribute('data-a')||el.hasAttribute('data-al')) return;
        if(el.closest(SKIP)) return;
        el.setAttribute('data-a', variant);
      });
    });
    // headings get an inner span that rises through a clip (see .rv-in in site.css)
    (root||document).querySelectorAll('.h2[data-a],.subtitle[data-a],.cheading[data-a]').forEach(h=>{
      if(h.classList.contains('vis')||h.querySelector(':scope > .rv-in')) return;
      h.innerHTML='<span class="rv-in">'+h.innerHTML+'</span>';
    });
    // stagger siblings so groups cascade instead of landing all at once
    const groups=new Map();
    (root||document).querySelectorAll('[data-a],[data-al]').forEach(el=>{
      if(el.classList.contains('vis')||el._rv) return;
      const list=groups.get(el.parentNode)||[];
      list.push(el); groups.set(el.parentNode, list);
    });
    groups.forEach(list=>{
      list.forEach((el,i)=>{
        el._rv=true;
        if(list.length>1) el.style.setProperty('--rd', Math.min(i,6)*85+'ms');
        io.observe(el);
      });
    });
  }
  tag(document);

  // pick up anything rendered later (blog cards, re-rendered lists)
  let pending=null;
  new MutationObserver(muts=>{
    if(pending) return;
    if(!muts.some(m=>m.addedNodes.length)) return;
    pending=setTimeout(()=>{ pending=null; tag(document); }, 120);
  }).observe(document.body,{childList:true,subtree:true});

  const co=new IntersectionObserver(entries=>{
    entries.forEach(e=>{
      if(e.isIntersecting && !e.target._ct){
        e.target._ct=true;
        const tgt=parseInt(e.target.dataset.count);
        const sfx=e.target.dataset.suffix||'';
        let cur=0; const step=tgt/36;
        const iv=setInterval(()=>{
          cur=Math.min(cur+step,tgt);
          e.target.textContent=Math.floor(cur)+sfx;
          if(cur>=tgt) clearInterval(iv);
        },40);
        co.unobserve(e.target);
      }
    });
  },{threshold:0.5});
  document.querySelectorAll('[data-count]').forEach(el=>co.observe(el));
})();

/* ---------- nav / mobile menu / page switch ---------- */
(function(){
  const home=document.getElementById('home');
  const blog=document.getElementById('blogpage');
  const mob=document.getElementById('mobmenu');
  const dotnav=document.getElementById('dotnav');
  if(!mob) return;

  function showHome(){ if(home) home.classList.remove('hide'); if(blog) blog.classList.remove('open'); mob.classList.remove('open'); if(dotnav) dotnav.style.display=''; window.scrollTo({top:0}); }
  function showBlog(){ if(home) home.classList.add('hide'); if(blog) blog.classList.add('open'); mob.classList.remove('open'); if(dotnav) dotnav.style.display='none'; window.scrollTo({top:0}); }

  document.querySelectorAll('[data-nav-home]').forEach(el=>el.addEventListener('click', e=>{e.preventDefault(); showHome();}));
  document.querySelectorAll('[data-nav-blog]').forEach(el=>el.addEventListener('click', e=>{e.preventDefault(); showBlog();}));
  document.querySelectorAll('[data-mob-close]').forEach(el=>el.addEventListener('click', ()=>mob.classList.remove('open')));

  // highlight the nav link of the section currently in view (homepage anchors only)
  const spy=[...document.querySelectorAll('.desklinks a.navlink[href^="#"]')]
    .map(a=>({a, sec:document.getElementById(a.getAttribute('href').slice(1))})).filter(x=>x.sec);
  if(spy.length){
    const seen=new Map();
    const sio=new IntersectionObserver(entries=>{
      entries.forEach(e=>seen.set(e.target, e.isIntersecting));
      let on=null;
      spy.forEach(x=>{ if(seen.get(x.sec)) on=x; });
      spy.forEach(x=>x.a.classList.toggle('is-active', x===on));
    },{rootMargin:'-45% 0px -50% 0px'});
    spy.forEach(x=>sio.observe(x.sec));
  }

  const burgerBtn=document.getElementById('burgerBtn');
  const mobClose=document.getElementById('mobclose');
  if(burgerBtn) burgerBtn.addEventListener('click', ()=>mob.classList.add('open'));
  if(mobClose) mobClose.addEventListener('click', ()=>mob.classList.remove('open'));
})();

/* ---------- lightbox (shared by the home gallery and the creative page) ---------- */
(function(){
  const lb=document.getElementById('galLightbox');
  if(!lb) return;
  const lbImg=document.getElementById('galLightboxImg');
  const lbTag=document.getElementById('galLightboxTag');
  const lbText=document.getElementById('galLightboxText');
  const lbCounter=document.getElementById('galLightboxCounter');
  let list=[], idx=0;

  function render(){
    const it=list[idx];
    lbImg.src=it.full;
    lbImg.alt=it.alt||'';
    lbTag.textContent=it.tag||'';
    lbText.textContent=it.cap||'';
    lbCounter.textContent=(idx+1)+' / '+list.length;
  }
  function close(){
    lb.classList.remove('open');
    document.documentElement.style.overflow='';
  }
  function nav(dir){
    idx=(idx+dir+list.length)%list.length;
    render();
  }
  window.openLightbox=function(items, i){
    if(!items.length) return;
    list=items; idx=i; render();
    lb.classList.add('open');
    document.documentElement.style.overflow='hidden';
  };

  document.getElementById('galLightboxClose').addEventListener('click', close);
  document.getElementById('galLightboxBackdrop').addEventListener('click', close);
  document.getElementById('galLightboxPrev').addEventListener('click', ()=>nav(-1));
  document.getElementById('galLightboxNext').addEventListener('click', ()=>nav(1));
  document.addEventListener('keydown', e=>{
    if(!lb.classList.contains('open')) return;
    if(e.key==='Escape') close();
    if(e.key==='ArrowLeft') nav(-1);
    if(e.key==='ArrowRight') nav(1);
  });
})();

/* ---------- gallery ---------- */
(function(){
  const grid=document.getElementById('galGrid');
  if(!grid) return;
  const items=Array.from(grid.querySelectorAll('.gal-item'));
  const tabs=document.querySelectorAll('.gal-tab');

  // stagger reveal as the grid scrolls into view
  const gio=new IntersectionObserver(entries=>{
    entries.forEach(e=>{
      if(e.isIntersecting){
        items.forEach((it,i)=>{ setTimeout(()=>it.classList.add('gal-show'), i*45); });
        gio.unobserve(e.target);
      }
    });
  },{threshold:0.05, rootMargin:'0px 0px -40px 0px'});
  gio.observe(grid);

  tabs.forEach(tab=>tab.addEventListener('click', ()=>{
    tabs.forEach(t=>t.classList.remove('active'));
    tab.classList.add('active');
    const cat=tab.dataset.cat;
    items.forEach(it=>{
      const match = cat==='all' || it.dataset.cat===cat;
      it.classList.toggle('gal-hide', !match);
    });
  }));

  items.forEach(it=>it.addEventListener('click', ()=>{
    const visible=items.filter(x=>!x.classList.contains('gal-hide'));
    window.openLightbox(visible.map(x=>({
      full:x.dataset.full, tag:x.dataset.tag, cap:x.dataset.cap, alt:x.querySelector('img').alt
    })), visible.indexOf(it));
  }));
})();

/* ---------- research article pages: contents rail, reading stats, figure zoom ---------- */
(function(){
  if(!document.body.classList.contains('article')) return;
  const prose=document.querySelector('.subhero+.sec .prose');
  const sp=prose&&prose.parentElement;
  if(!prose) return;
  const heads=[...prose.querySelectorAll(':scope > h3')];
  heads.forEach((h,i)=>{ if(!h.id) h.id='s-'+(h.textContent.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||i); });

  // sticky rail: progress, contents, actions
  const rail=document.createElement('aside'); rail.className='art-rail';
  let html='<div class="art-progress"><i></i></div><div><div class="art-rail-k">On this page</div><div class="art-toc">';
  heads.forEach((h,i)=>{ html+='<a href="#'+h.id+'"><i>'+String(i+1).padStart(2,'0')+'</i><span>'+h.textContent+'</span></a>'; });
  html+='</div></div>';
  const btns=[...sp.querySelectorAll(':scope > div a.btn')];
  if(btns.length){
    html+='<div class="art-rail-actions">';
    btns.forEach(b=>{ html+='<a href="'+b.getAttribute('href')+'"'+(b.target?' target="'+b.target+'" rel="noopener"':'')+'>'+b.textContent.replace(/[→←]/g,'').trim()+'<span>'+(b.target?'↗':/back/i.test(b.textContent)?'←':'→')+'</span></a>'; });
    html+='</div>';
  }
  rail.innerHTML=html; sp.appendChild(rail);

  const links=[...rail.querySelectorAll('.art-toc a')];
  links.forEach(a=>a.addEventListener('click',e=>{ e.preventDefault(); const t=document.getElementById(a.getAttribute('href').slice(1)); window.scrollTo({top:t.getBoundingClientRect().top+scrollY-96,behavior:'smooth'}); }));
  const bar=rail.querySelector('.art-progress i');
  function onScroll(){
    const r=prose.getBoundingClientRect(), total=r.height-window.innerHeight*0.5;
    bar.style.width=Math.min(100,Math.max(0,(-r.top+window.innerHeight*0.25)/total*100))+'%';
    let on=0; heads.forEach((h,i)=>{ if(h.getBoundingClientRect().top<window.innerHeight*0.35) on=i; });
    links.forEach((a,i)=>a.classList.toggle('is-on',i===on));
  }
  window.addEventListener('scroll',onScroll,{passive:true}); onScroll();

  // click a figure to view it full screen
  const lb=document.createElement('div'); lb.className='art-lb'; lb.innerHTML='<img alt="">'; document.body.appendChild(lb);
  const lbImg=lb.querySelector('img');
  const close=()=>lb.classList.remove('open');
  lb.addEventListener('click',close);
  document.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); });
  prose.querySelectorAll('.fig-frame').forEach(f=>{
    const img=f.querySelector('img'); if(!img) return;
    const z=document.createElement('span'); z.className='fig-zoom'; z.setAttribute('aria-hidden','true');
    z.innerHTML='<svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
    f.appendChild(z);
    img.addEventListener('click',()=>{ lbImg.src=img.currentSrc||img.src; lbImg.alt=img.alt; lb.classList.add('open'); });
  });
})();

/* ---------- home: career timeline (bars to scale, role details) ---------- */
(function(){
  const xp=document.querySelector('[data-xp]'); if(!xp) return;
  const roles=[...xp.querySelectorAll('.xp-role')], wide=window.matchMedia('(min-width:1001px)');
  const month=s=>{ const p=s.split('-'); return p[0]*12+(p[1]-1); };
  const from=roles.map(r=>month(r.dataset.from)), today=new Date();
  const thisMonth=today.getFullYear()*12+today.getMonth();
  const now=Math.max(thisMonth+(today.getDate()-1)/31, Math.max(...from)+.5);
  const start=Math.min(...from)-1, end=now+(now-start)*.05, pct=m=>(m-start)/(end-start)*100;

  // months are counted inclusively: Jul to Sep is 3 months
  const span=n=>{ const y=Math.floor(n/12), m=n%12; return [y?y+' yr':'', m?m+(m>1?' mos':' mo'):''].filter(Boolean).join(' '); };
  roles.forEach((r,i)=>{
    const to=r.dataset.to?month(r.dataset.to)+1:now, bar=r.querySelector('.xp-bar'), w=pct(to)-pct(from[i]);
    bar.style.setProperty('--l',pct(from[i])+'%'); bar.style.setProperty('--w',w+'%');
    bar.firstElementChild.textContent=span(Math.max(1,(r.dataset.to?to:thisMonth+1)-from[i]));
    r.style.setProperty('--d',i*.09+'s');
  });

  // a duration sits inside its bar when it fits, beside it when it doesn't
  const fit=()=>roles.forEach(r=>{ const bar=r.querySelector('.xp-bar'); bar.classList.toggle('out',bar.offsetWidth<bar.firstElementChild.offsetWidth+(r.dataset.to?18:24)); });
  fit(); window.addEventListener('resize',fit); if(document.fonts) document.fonts.ready.then(fit);

  // year lines and the "now" line run through every row
  const ticks=xp.querySelector('.xp-ticks'), img=[], pos=[];
  img.push('repeating-linear-gradient(to bottom,var(--rust) 0 4px,transparent 4px 8px)'); pos.push(pct(now)+'% 0');
  for(let y=Math.ceil(start/12);y*12<now;y++){
    img.push('linear-gradient(var(--line),var(--line))'); pos.push(pct(y*12)+'% 0');
    if(pct(now)-pct(y*12)>14) ticks.insertAdjacentHTML('beforeend','<span style="left:'+pct(y*12)+'%">'+y+'</span>');
  }
  ticks.insertAdjacentHTML('beforeend','<span class="t-now" style="left:'+pct(now)+'%">Now</span>');
  xp.querySelectorAll('.xp-track').forEach(t=>{ t.style.backgroundImage=img.join(','); t.style.backgroundPosition=pos.join(','); t.style.backgroundSize='1px 100%'; });

  // wide: one role is always selected; narrow: each role opens and closes on its own
  const sync=()=>roles.forEach(r=>r.firstElementChild.setAttribute('aria-expanded',r.classList.contains(wide.matches?'is-on':'is-open')));
  function pick(r){
    if(r.classList.contains('is-on')) return;
    roles.forEach(o=>o.classList.remove('is-on','swap'));
    r.classList.add('is-on','swap');
  }
  roles.forEach((r,i)=>{
    const b=r.firstElementChild;
    b.addEventListener('click',()=>{ if(!wide.matches) r.classList.toggle('is-open'); pick(r); sync(); });
    b.addEventListener('keydown',e=>{
      const d={ArrowDown:1,ArrowUp:-1}[e.key]; if(!d) return;
      const n=roles[i+d]; if(!n) return;
      e.preventDefault(); n.firstElementChild.focus(); if(wide.matches){ pick(n); sync(); }
    });
  });
  wide.addEventListener('change',sync);
  xp.classList.add('xp-live'); sync();

  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  xp.classList.add('xp-wait');
  const io=new IntersectionObserver(es=>{
    if(!es.some(e=>e.isIntersecting)) return;
    io.disconnect(); xp.classList.add('xp-go');
    requestAnimationFrame(()=>requestAnimationFrame(()=>xp.classList.remove('xp-wait')));
    setTimeout(()=>{ xp.classList.remove('xp-go'); xp.classList.add('xp-done'); },2400);
  },{rootMargin:'0px 0px -18% 0px'});
  io.observe(xp);
})();
