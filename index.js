const ROUTES = {
  tecnico: 'tecnico.html',
  encarregado: 'encarregado.html',
  gestor: 'gestor.html'
};

let currentRole = 'tecnico';

const $  = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);

function setActiveRole(btn){
  $$('.role-card').forEach(b=>{
    b.classList.remove('active');
    b.setAttribute('aria-pressed','false');
  });
  btn.classList.add('active');
  btn.setAttribute('aria-pressed','true');
  currentRole = btn.dataset.role;
}

function switchTab(tab){
  $$('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
  $$('.form').forEach(f => f.classList.remove('show'));
  (tab === 'login' ? $('#form-login') : $('#form-register')).classList.add('show');
}

function openModal(id){
  const el = document.getElementById(id);
  if(!el) return;
  el.classList.remove('closing');
  el.classList.add('show');
}

function closeModal(id){
  const el = document.getElementById(id);
  if(!el) return;
  el.classList.add('closing');
  const end = ()=>{
    el.classList.remove('show','closing');
    el.removeEventListener('animationend', end);
  };
  el.addEventListener('animationend', end);
}

document.addEventListener('DOMContentLoaded', ()=>{
  document.querySelectorAll('.modal-overlay').forEach(overlay=>{
    overlay.addEventListener('click', (e)=>{
      if(e.target === overlay) closeModal(overlay.id);
    });
  });

  window.addEventListener('keydown', e=>{
    if(e.key === 'Escape'){
      document.querySelectorAll('.modal-overlay.show').forEach(m => closeModal(m.id));
    }
  });
});

$$('.role-card').forEach(btn => btn.addEventListener('click', () => setActiveRole(btn)));
$$('.tab').forEach(t => t.addEventListener('click', () => switchTab(t.dataset.tab)));
switchTab('login'); 

$('#form-login').addEventListener('submit', (e) => {
  e.preventDefault();
  const userOrEmail = $('#login-email').value.trim();
  const pass  = $('#login-pass').value.trim();

  if(!userOrEmail){
    alert('Informe seu usuário ou email.');
    return;
  }
  if(!pass){
    alert('Informe sua senha.');
    return;
  }

  const btn = $('#login-submit');
  btn.classList.add('loading');
  btn.disabled = true;

  setTimeout(() => {
    localStorage.setItem('fe:userRole', currentRole);
    const target = ROUTES[currentRole] || 'index.html';
    window.location.href = target;
  }, 1200);
});

$('#form-register').addEventListener('submit', (e) => {
  e.preventDefault();

  const name = $('#reg-name').value.trim();
  const mail = $('#reg-email').value.trim();
  const tel  = $('#reg-phone').value.trim();
  const p1   = $('#reg-pass').value.trim();
  const user = $('#reg-user').value.trim();

  if(!name || !mail || !p1 || !user){
    alert('Preencha os campos obrigatórios: Nome, Email, Senha e Usuário.');
    return;
  }

  const overlay = $('#welcome-overlay');
  overlay.classList.add('show');

  setTimeout(() => {
    overlay.classList.remove('show');
    switchTab('login');
    $('#login-email').value = user || mail;
    $('#login-pass').value = '';
  }, 1700);
});

document.getElementById('btn-support').addEventListener('click', () => openModal('modal-support'));

function enviarEmail(){
  const msg = document.getElementById('support-msg').value.trim();
  const assunto = 'Suporte - Horas Extras';
  const corpoBruto = `Olá Suporte,%0D%0A%0D%0A${msg || 'Descreva aqui seu problema.'}%0D%0A%0D%0A— Enviado pelo sistema de Horas Extras`;
  const mailto = `mailto:ti@fortes.eng?subject=${encodeURIComponent(assunto)}&body=${corpoBruto}`;
  window.location.href = mailto;
}

function abrirWhats(){
  const msg = document.getElementById('support-msg').value.trim() || 'Preciso de suporte no sistema de Horas Extras.';
  const url = `https://wa.me/5527999990000?text=${encodeURIComponent(msg)}`;
  window.open(url, '_blank');
}

function copiarContato(texto){
  navigator.clipboard.writeText(texto).then(()=>{
    const btn = document.activeElement;
    if(btn){
      const old = btn.textContent;
      btn.textContent = 'Copiado!';
      setTimeout(()=> btn.textContent = old, 1200);
    }
  });
}

document.addEventListener('click', (e)=>{
  const btn = e.target.closest('.btn,[data-ripple],.fab-help');
  if(!btn) return;
  const rect = btn.getBoundingClientRect();
  const ink = document.createElement('span');
  ink.className = 'ripple-ink';
  const size = Math.max(rect.width, rect.height);
  ink.style.width = ink.style.height = size + 'px';
  ink.style.left = (e.clientX - rect.left - size/2) + 'px';
  ink.style.top  = (e.clientY - rect.top  - size/2) + 'px';
  btn.appendChild(ink);
  ink.addEventListener('animationend', ()=> ink.remove());
});