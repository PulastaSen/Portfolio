const header=document.querySelector('.site-header');
const toggle=document.querySelector('.menu-toggle');
const menu=document.querySelector('.nav-menu');
const navLinks=[...document.querySelectorAll('.nav-menu a')];

window.addEventListener('scroll',()=>{
  header.classList.toggle('scrolled',window.scrollY>20);
},{passive:true});

toggle?.addEventListener('click',()=>{
  const open=toggle.classList.toggle('open');
  menu.classList.toggle('open',open);
  toggle.setAttribute('aria-expanded',String(open));
});

navLinks.forEach(link=>link.addEventListener('click',()=>{
  toggle.classList.remove('open');
  menu.classList.remove('open');
  toggle.setAttribute('aria-expanded','false');
}));

const observer=new IntersectionObserver((entries)=>{
  entries.forEach(entry=>{
    if(entry.isIntersecting){
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
},{threshold:.12});

document.querySelectorAll('.reveal').forEach(el=>observer.observe(el));

const sections=[...document.querySelectorAll('main section[id]')];
const linkMap=new Map(navLinks.map(a=>[a.getAttribute('href').slice(1),a]));
const sectionObserver=new IntersectionObserver(entries=>{
  entries.forEach(entry=>{
    if(entry.isIntersecting){
      navLinks.forEach(a=>a.classList.remove('active'));
      linkMap.get(entry.target.id)?.classList.add('active');
    }
  });
},{rootMargin:'-35% 0px -55% 0px'});
sections.forEach(s=>sectionObserver.observe(s));

document.querySelectorAll('[data-placeholder]').forEach(link=>{
  link.addEventListener('click',e=>{
    e.preventDefault();
    alert('Replace this placeholder with your real profile/project URL in index.html.');
  });
});
