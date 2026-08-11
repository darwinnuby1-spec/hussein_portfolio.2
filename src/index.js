import { supabase as sb } from './supabase.js';


// page fade in
window.addEventListener('load', ()=>{ document.body.classList.remove('opacity-0'); document.body.classList.add('opacity-100'); });

// reveal on scroll
const reveals = document.querySelectorAll('.reveal');
const io = new IntersectionObserver((entries)=>{
  entries.forEach(e=>{
    if(e.isIntersecting){ e.target.classList.add('active'); io.unobserve(e.target); }
  });
},{threshold:0.12});
reveals.forEach(r=>io.observe(r));

// mobile menu
const menuBtn = document.getElementById('menuBtn');
const mobileMenu = document.getElementById('mobileMenu');
let menuOpen=false;
menuBtn.addEventListener('click', ()=>{
  menuOpen=!menuOpen;
  mobileMenu.classList.toggle('hidden');
  menuBtn.innerHTML = menuOpen ? '<span class="text-white">✕</span>' : '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2 5H14M2 8H14M2 11H14" stroke="white" stroke-width="1.3" stroke-linecap="round"/></svg>';
});
document.querySelectorAll('.mobile-link').forEach(a=>a.addEventListener('click', ()=>{
  mobileMenu.classList.add('hidden'); menuOpen=false; menuBtn.innerHTML='<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2 5H14M2 8H14M2 11H14" stroke="white" stroke-width="1.3" stroke-linecap="round"/></svg>';
}));

// Live portfolio content from Supabase.
const fallback = window.PORTFOLIO || {name:'HUSSEIN',role:'Video Editor & Graphic Designer',year:'2026',logo:'assets/logo.png',email:'',whatsapp:'',instagram:'',projects:[]};
let portfolio = {...fallback, projects: []};

function applySiteSettings(){
  const name=portfolio.name||'HUSSEIN', role=portfolio.role||'Video Editor & Graphic Designer', year=portfolio.year||new Date().getFullYear();
  document.title=`${name} — ${role}`;
  document.querySelectorAll('[data-site-name]').forEach(el=>el.textContent=name);
  document.querySelectorAll('[data-site-role]').forEach(el=>el.textContent=role);
  document.querySelectorAll('[data-site-year]').forEach(el=>el.textContent=year);
  document.querySelectorAll('[data-site-logo]').forEach(el=>{el.src=portfolio.logo||'assets/logo.png';el.alt=name+' logo';});
  const email=portfolio.email||'';
  document.querySelectorAll('a[href^="mailto:"]').forEach(a=>{if(email){const subject=a.href.includes('subject=')?'?subject=Project%20Inquiry%20%E2%80%94%20'+encodeURIComponent(name):'';a.href='mailto:'+email+subject;}});
  const wa=String(portfolio.whatsapp||'').replace(/\D/g,'');
  document.querySelectorAll('a[href*="wa.me/"]').forEach(a=>{if(wa)a.href='https://wa.me/'+wa;});
  if(portfolio.instagram) document.querySelectorAll('a[href*="instagram.com/"]').forEach(a=>a.href=portfolio.instagram);
  const copy=document.querySelector('[data-copy-email]'); if(copy&&email) copy.dataset.email=email;
  const contactEmail=document.querySelector('[data-contact-email]'); if(contactEmail&&email) contactEmail.textContent=email;
  const contactWA=document.querySelector('[data-contact-whatsapp]'); if(contactWA&&wa) contactWA.textContent='+'+wa;
  const contactIG=document.querySelector('[data-contact-instagram]'); if(contactIG&&portfolio.instagram){try{const u=new URL(portfolio.instagram); const handle=u.pathname.replace(/^\/+|\/+$/g,''); contactIG.textContent=handle?'@'+handle.split('/')[0]:'Instagram';}catch(e){}}
}
applySiteSettings();

const filterBtns = document.querySelectorAll('.filter-btn');
const grid = document.getElementById('projectGrid');
const emptyProjects = document.getElementById('emptyProjects');

function escHtml(s){return String(s||'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))}
function projectCard(p, i){
  const media = p.media_url || p.media || '';
  const isVideo = (p.media_type || (/(\.mp4|\.webm|\.mov)(\?|$)/i.test(media) ? 'video':'image')) === 'video';
  const cover = p.cover_url || p.cover || '';
  const title=escHtml(p.title), cat=escHtml(p.cat||p.category||''), year=escHtml(p.year||''), desc=escHtml(p.description||'');
  const visual = isVideo
    ? `<video src="${escHtml(media)}" ${cover ? `poster="${escHtml(cover)}"` : ''} muted playsinline preload="metadata" class="project-media w-full h-full object-cover group-hover:scale-[1.04] transition duration-700 ease-out"></video>`
    : `<img src="${escHtml(media)}" alt="${title}" loading="lazy" class="project-media w-full h-full object-cover group-hover:scale-[1.04] transition duration-700 ease-out">`;
  return `<article class="group cursor-pointer reveal project-card" data-category="${escHtml(p.category)}" data-title="${title}" data-cat="${cat}" data-media="${escHtml(media)}" data-cover="${escHtml(cover)}" data-type="${isVideo?'video':'image'}" data-desc="${desc}">
    <div class="relative overflow-hidden rounded-[18px] md:rounded-[22px] bg-[#141416] aspect-[4/3.15] border border-white/[0.06]">
      ${visual}
      <div class="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition"></div>
      <div class="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition duration-300">
        <span class="bg-white text-black text-[11px] tracking-[0.14em] font-semibold px-5 py-2.5 rounded-full inline-flex items-center gap-2 shadow-lg">VIEW PROJECT <span>↗</span></span>
      </div>
      <span class="absolute top-4 left-4 bg-black/55 backdrop-blur-md border border-white/10 text-white text-[10px] tracking-[0.18em] font-medium px-3 py-1.5 rounded-full">${String(i+1).padStart(2,'0')}</span>
    </div>
    <div class="flex items-start justify-between mt-4 gap-4">
      <div><h3 class="text-[15px] md:text-[16px] font-semibold">${title}</h3><p class="text-[11px] tracking-[0.16em] text-white/40 mt-1">${cat}</p></div>
      <span class="text-[11px] tracking-[0.12em] text-white/25 font-mono mt-1 shrink-0">${year}</span>
    </div>
  </article>`;
}
function renderProjects(){
  grid.querySelectorAll('.project-card').forEach(e=>e.remove());
  emptyProjects.style.display = portfolio.projects.length ? 'none' : '';
  grid.insertAdjacentHTML('afterbegin', portfolio.projects.map(projectCard).join(''));
  grid.querySelectorAll('.project-card').forEach(c=>{
    c.addEventListener('click', ()=>openModal(c));
    requestAnimationFrame(()=>c.classList.add('active'));
  });
}

filterBtns.forEach(btn=>{
  btn.addEventListener('click', ()=>{
    filterBtns.forEach(b=>{
      b.classList.remove('active','bg-white','text-black');
      b.classList.add('border','border-white/10','text-white/60');
    });
    btn.classList.add('active','bg-white','text-black');
    btn.classList.remove('border','border-white/10','text-white/60');
    const filter=btn.dataset.filter;
    grid.querySelectorAll('.project-card').forEach(card=>{
      const show=filter==='all' || card.dataset.category===filter;
      card.style.display=show?'':'none';
    });
    const visible=[...grid.querySelectorAll('.project-card')].some(c=>c.style.display!=='none');
    emptyProjects.style.display=visible?'none':(portfolio.projects.length?'':'');
  });
});

async function loadPortfolio(){
  try{
    const [{data:settings},{data:projects,error}] = await Promise.all([
      sb.from('site_settings').select('*').eq('id',1).maybeSingle(),
      sb.from('projects').select('*').eq('published',true).order('sort_order',{ascending:true}).order('created_at',{ascending:false})
    ]);
    if(settings){
      portfolio={...portfolio,...settings};
      portfolio.name=settings.site_name||settings.name||portfolio.name;
      portfolio.logo=settings.logo_url||portfolio.logo;
    }
    if(!error && projects) portfolio.projects=projects;
    applySiteSettings(); renderProjects();
  }catch(err){ console.error('Portfolio load failed',err); renderProjects(); }
}
loadPortfolio();

// project modal
const projectModal=document.getElementById('projectModal');
const modalImg=document.getElementById('modalImg');
const modalVideo=document.getElementById('modalVideo');
const modalTitle=document.getElementById('modalTitle');
const modalCat=document.getElementById('modalCat');
const modalDesc=document.getElementById('modalDesc');
const closeModal=document.getElementById('closeModal');
const modalBackdrop=document.getElementById('modalBackdrop');
function openModal(card){
  const media=card.dataset.media||'';
  const cover=card.dataset.cover||'';
  modalTitle.textContent=card.dataset.title||'';
  modalCat.textContent=card.dataset.cat||'';
  modalDesc.textContent=card.dataset.desc||'';
  modalImg.classList.add('hidden'); modalVideo.classList.add('hidden'); modalVideo.pause();
  if(card.dataset.type==='video'){ modalVideo.src=media; if(cover) modalVideo.poster=cover; modalVideo.classList.remove('hidden'); }
  else { modalImg.src=media; modalVideo.poster=''; modalImg.classList.remove('hidden'); }
  projectModal.classList.remove('hidden'); document.body.style.overflow='hidden';
}
function closeModalFunc(){projectModal.classList.add('hidden');modalVideo.pause();document.body.style.overflow='';}
closeModal.addEventListener('click',closeModalFunc); modalBackdrop.addEventListener('click',closeModalFunc);

function showToast(msg){const t=document.getElementById('toast');t.textContent=msg;t.classList.remove('translate-y-20','opacity-0');t.classList.add('translate-y-0','opacity-100');setTimeout(()=>{t.classList.add('translate-y-20','opacity-0');t.classList.remove('translate-y-0','opacity-100');},2000);}
// smooth offset for fixed nav (optional)
document.querySelectorAll('a[href^="#"]').forEach(a=>{
  a.addEventListener('click', e=>{
    const href=a.getAttribute('href');
    if(href.length>1){
      const target=document.querySelector(href);
      if(target){
        e.preventDefault();
        const top=target.getBoundingClientRect().top + window.scrollY - 64;
        window.scrollTo({top, behavior:'smooth'});
        if(mobileMenu && !mobileMenu.classList.contains('hidden')){ mobileMenu.classList.add('hidden'); menuOpen=false; }
      }
    }
  });
});
