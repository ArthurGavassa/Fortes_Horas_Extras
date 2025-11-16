const TECNICOS = [
  { nome: 'João Pedro Silva', horas: 24, total: 720 },
  { nome: 'Maria Santos', horas: 18, total: 540 },
  { nome: 'Carlos Oliveira', horas: 32, total: 960 },
  { nome: 'Ana Costa', horas: 16, total: 480 },
  { nome: 'Pedro Alves', horas: 28, total: 840 },
];

const HISTORY = {
  'João Pedro Silva': [
    { data: '15/11/2025', periodo: '08:00 - 12:00', obra: 'Obra Shopping Center', valor: 240, status: 'Aprovado' },
    { data: '20/11/2025', periodo: '14:00 - 18:00', obra: 'Obra Residencial Torres', valor: 180, status: 'Em Análise' },
  ],
  'Maria Santos': [
    { data: '10/11/2025', periodo: '07:00 - 11:00', obra: 'Obra Centro', valor: 180, status: 'Aprovado' },
  ],
  'Carlos Oliveira': [
    { data: '22/11/2025', periodo: '06:00 - 10:00', obra: 'Obra Industrial Norte', valor: 200, status: 'Recusado', justificativa: 'Fora do orçamento' },
  ],
  'Ana Costa': [
    { data: '12/11/2025', periodo: '13:00 - 17:00', obra: 'Obra Litorânea', valor: 160, status: 'Em Análise' },
  ],
  'Pedro Alves': [
    { data: '05/11/2025', periodo: '18:00 - 22:00', obra: 'Obra Shopping Center', valor: 200, status: 'Aprovado' },
  ],
};

const STATUS_LIST = Object.entries(HISTORY).flatMap(([nome, regs]) =>
  regs.map(r => ({ tecnico:nome, ...r }))
);

let state = {
  data: [...TECNICOS],
  filtered: [...TECNICOS],
  currentPage: 1,
  rowsPerPage: 5,
  sortState: { key: null, asc: true },
  currentTech: '',
  tempRemoveTech: null,
  lastRemoved: null
};

const formatBRL = v => v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const getInitials = n => n.split(' ').filter(Boolean).slice(0,2).map(s=>s[0]).join('').toUpperCase();
const badgeClass = h => (h<=20?'badge-low':h<=30?'badge-mid':'badge-high');
const badgeText  = h => (h<=20?'Baixo':h<=30?'Médio':'Alto');
const parseBRDate = s => {
  const [d,m,y] = s.split('/').map(n=>parseInt(n,10));
  return new Date(y, m-1, d);
};

function openModal(id){
  const el=document.getElementById(id);
  if(!el) return;
  el.classList.remove('closing');
  el.classList.add('show');
}

function closeModal(id){
  const el=document.getElementById(id);
  if(!el) return;
  el.classList.add('closing');
  const end=()=>{
    el.classList.remove('show','closing');
    el.removeEventListener('animationend', end);

    if (id === 'modal-status' || id === 'modal-history') {
      document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.toggle('active', item.dataset.page === 'tecnicos');
      });
    }
  };
  el.addEventListener('animationend', end);
}

document.addEventListener('DOMContentLoaded', ()=>{
  document.querySelectorAll('.modal-overlay').forEach(overlay=>{
    overlay.addEventListener('click', (e)=>{
      if(e.target===overlay) closeModal(overlay.id);
    });
  });
  window.addEventListener('keydown', e=>{
    if(e.key==='Escape'){
      document.querySelectorAll('.modal-overlay.show').forEach(m => closeModal(m.id));
    }
  });
});

function atualizarTotalMensal(){
  const total = state.filtered.reduce((acc, t) => acc + t.total, 0);
  const el = document.getElementById('total-mensal');
  if(el) el.textContent = formatBRL(total);
}

function clearSortIndicators(){
  document.querySelectorAll('#tecnicos-table thead th').forEach(th=>{
    th.classList.remove('sorted-asc','sorted-desc');
  });
}

function renderTable(){
  const tbody = document.getElementById('tecnicos-body');
  tbody.innerHTML = '';

  const start = (state.currentPage - 1) * state.rowsPerPage;
  const pageItems = state.filtered.slice(start, start + state.rowsPerPage);

  pageItems.forEach(t => {
    const tr = document.createElement('tr');

    const tdNome = document.createElement('td');
    tdNome.innerHTML = `
      <button class="tech-chip btn" data-ripple title="Remover técnico" onclick="openRemoveTechModal('${t.nome.replace(/'/g,"\\'")}')">
        <span class="avatar-sm">${getInitials(t.nome)}</span> ${t.nome}
      </button>`;
    tr.appendChild(tdNome);

    const tdHoras = document.createElement('td');
    tdHoras.innerHTML = `${t.horas}h <span class="badge ${badgeClass(t.horas)}" style="margin-left:8px;">${badgeText(t.horas)}</span>`;
    tr.appendChild(tdHoras);

    const tdTotal = document.createElement('td');
    tdTotal.textContent = formatBRL(t.total);
    tr.appendChild(tdTotal);

    const tdAcoes = document.createElement('td');
    tdAcoes.innerHTML = `<button class="btn btn-mini btn-solicitar" data-ripple onclick="openConfirmModal('${t.nome.replace(/'/g,"\\'")}')">Solicitar</button>`;
    tr.appendChild(tdAcoes);

    tbody.appendChild(tr);
  });

  const pgCurrent = document.getElementById('pg-current');
  const pgTotal = document.getElementById('pg-total');
  if(pgCurrent) pgCurrent.textContent = state.currentPage;
  if(pgTotal) pgTotal.textContent = Math.max(1, Math.ceil(state.filtered.length / state.rowsPerPage));

  atualizarTotalMensal();

  if (state.sortState.key){
    const th = document.querySelector(`[data-sort="${state.sortState.key}"]`);
    clearSortIndicators();
    if (th) th.classList.add(state.sortState.asc ? 'sorted-asc' : 'sorted-desc');
    const map = { nome:'#sort-nome', horas:'#sort-horas', total:'#sort-total' };
    const iconSpan = document.querySelector(map[state.sortState.key]);
    if (iconSpan) iconSpan.textContent = state.sortState.asc ? '↑' : '↓';
  }
}

function applyFilters(){
  const searchEl = document.getElementById('tech-search');
  const filterEl = document.getElementById('filter-horas');
  const q = (searchEl?.value || '').toLowerCase();
  const filtro = filterEl?.value || 'todos';

  state.filtered = state.data.filter(t => {
    const matchNome = t.nome.toLowerCase().includes(q);
    let matchHoras = true;
    if(filtro === '<=20') matchHoras = t.horas <= 20;
    if(filtro === '21-30') matchHoras = t.horas >= 21 && t.horas <= 30;
    if(filtro === '>30') matchHoras = t.horas > 30;
    return matchNome && matchHoras;
  });

  state.currentPage = 1;
  renderTable();
}

function sortBy(key){
  if(state.sortState.key === key){
    state.sortState.asc = !state.sortState.asc;
  } else {
    state.sortState.key = key;
    state.sortState.asc = true;
  }
  const dir = state.sortState.asc ? 1 : -1;

  state.data.sort((a,b)=>{
    if(key === 'nome') return a.nome.localeCompare(b.nome) * dir;
    if(key === 'horas') return (a.horas - b.horas) * dir;
    if(key === 'total') return (a.total - b.total) * dir;
    return 0;
  });

  applyFilters();
}

function nextPage(){
  const max = Math.max(1, Math.ceil(state.filtered.length / state.rowsPerPage));
  if(state.currentPage < max){
    state.currentPage++;
    renderTable();
  }
}
function prevPage(){
  if(state.currentPage > 1){
    state.currentPage--;
    renderTable();
  }
}

function openConfirmModal(techName){
  state.currentTech = techName;
  document.getElementById('confirm-tech-name').textContent = techName;
  openModal('modal-confirm');
}
function openFormModal(){
  closeModal('modal-confirm');
  document.getElementById('form-tech-name').textContent = state.currentTech;
  openModal('modal-form');
}

function openRemoveTechModal(nome){
  state.tempRemoveTech = nome;
  document.getElementById('remove-tech-name').textContent = nome;

  const btn = document.getElementById('confirm-remove-tech');
  if(btn){
    btn.classList.remove('btn-primary','btn-outline');
    btn.classList.add('btn-danger');
  }
  openModal('modal-remove-tech');
}

document.addEventListener('DOMContentLoaded', ()=>{
  const btnRemover = document.getElementById('confirm-remove-tech');
  if(btnRemover){
    btnRemover.addEventListener('click', ()=>{
      if(!state.tempRemoveTech) return;
      const tech = state.data.find(t => t.nome === state.tempRemoveTech);
      state.lastRemoved = tech ? {...tech} : null;
      state.data = state.data.filter(t => t.nome !== state.tempRemoveTech);
      state.tempRemoveTech = null;
      closeModal('modal-remove-tech');
      applyFilters();
      mostrarUndoBanner();
    });
  }
});

function mostrarUndoBanner(){
  let banner = document.getElementById('undo-banner');
  if(!banner){
    banner = document.createElement('div');
    banner.id = 'undo-banner';
    banner.className = 'undo-banner';
    banner.innerHTML = `Técnico removido. <button data-ripple onclick="desfazerRemocao()">Desfazer</button>`;
    document.body.appendChild(banner);
  }
  banner.classList.add('show');
  setTimeout(()=> banner.classList.remove('show'), 5000);
}
function desfazerRemocao(){
  if(state.lastRemoved){
    state.data.push(state.lastRemoved);
    state.lastRemoved = null;
    applyFilters();
    const banner = document.getElementById('undo-banner');
    if(banner) banner.classList.remove('show');
  }
}

function popularSelectHistorico(){
  const sel = document.getElementById('hist-tech-filter');
  if(!sel) return;
  sel.innerHTML = state.data.map(t => `<option value="${t.nome}">${t.nome}</option>`).join('');
}
function renderHistorico(nome){
  const regs = HISTORY[nome] || [];
  const body = document.getElementById('history-body');
  if(!body) return;
  body.innerHTML = regs.map(r => `
    <tr>
      <td>${r.data}</td>
      <td>${r.periodo}</td>
      <td>${r.obra}</td>
      <td>${formatBRL(r.valor || 0)}</td>
      <td><span class="status ${r.status.replace(' ','-').toLowerCase()}">${r.status}</span></td>
      <td>${r.status === 'Recusado' ? (r.justificativa || '-') : '-'}</td>
    </tr>`).join('');
}
function abrirHistoricoSidebar(){
  popularSelectHistorico();
  const sel = document.getElementById('hist-tech-filter');
  if(sel) renderHistorico(sel.value);
  openModal('modal-history');
}

function contarStatus(lista){
  const tot = { Aprovado:0, 'Em Análise':0, Recusado:0 };
  lista.forEach(r => tot[r.status]++);
  const ap = document.getElementById('sc-aprovado');
  const an = document.getElementById('sc-analise');
  const re = document.getElementById('sc-recusado');
  if(ap) ap.textContent = tot['Aprovado'] || 0;
  if(an) an.textContent = tot['Em Análise'] || 0;
  if(re) re.textContent = tot['Recusado'] || 0;
}

function filtrarStatus(){
  const stEl = document.getElementById('status-filter');
  const periodEl = document.getElementById('period-filter');
  const obraEl = document.getElementById('obra-filter');

  const st = stEl?.value || 'todos';
  const period = periodEl?.value || 'todos';
  const obra = (obraEl?.value || '').toLowerCase();

  let base = [...STATUS_LIST];

  if (st !== 'todos') base = base.filter(r => r.status === st);

  const hoje = new Date();
  hoje.setHours(0,0,0,0);

  if (period === 'hoje'){
    base = base.filter(r => parseBRDate(r.data).getTime() === hoje.getTime());
  } else if (period === '7'){
    const from = new Date(hoje);
    from.setDate(from.getDate() - 7);
    base = base.filter(r => {
      const d = parseBRDate(r.data);
      return d >= from && d <= hoje;
    });
  } else if (period === '30'){
    const from = new Date(hoje);
    from.setDate(from.getDate() - 30);
    base = base.filter(r => {
      const d = parseBRDate(r.data);
      return d >= from && d <= hoje;
    });
  }

  if (obra) base = base.filter(r => r.obra.toLowerCase().includes(obra));

  return base;
}

function renderStatus(){
  const rows = filtrarStatus();
  const body = document.getElementById('status-body');
  if(!body) return;
  body.innerHTML = rows.map(r => `
    <tr>
      <td>${r.tecnico}</td>
      <td>${r.data}</td>
      <td>${r.periodo}</td>
      <td>${r.obra}</td>
      <td><span class="status ${r.status.replace(' ','-').toLowerCase()}">${r.status}</span></td>
    </tr>`).join('');
  contarStatus(rows);
}
function abrirStatusSidebar(){
  renderStatus();
  openModal('modal-status');
}

function toggleProfileMenu(){
  const dd=document.getElementById('profile-dropdown');
  if(!dd) return;
  dd.classList.toggle('hidden');
  dd.classList.toggle('show');
}

function openPasswordModal(event){
  event.stopPropagation();
  const dd=document.getElementById('profile-dropdown');
  if(dd){
    dd.classList.add('hidden');
    dd.classList.remove('show');
  }

  const form = document.getElementById('password-form');
  const newPass = document.getElementById('new-password');
  const confPass = document.getElementById('confirm-password');
  const err = document.getElementById('password-error');
  const ok = document.getElementById('password-success');
  const saveBtn = document.getElementById('password-save');
  const fields = document.querySelectorAll('#modal-password .password-field');
  const toggles = document.querySelectorAll('#modal-password .password-toggle');

  if(form) form.reset();
  if(newPass) { newPass.value = ''; newPass.type = 'password'; }
  if(confPass) { confPass.value = ''; confPass.type = 'password'; }
  if(err){ err.style.display = 'none'; err.textContent = ''; }
  if(ok) ok.style.display = 'none';
  if(saveBtn) saveBtn.disabled = true;
  fields.forEach(f => f.classList.remove('has-value'));
  toggles.forEach(t => t.setAttribute('data-visible','false'));

  openModal('modal-password');
}

window.addEventListener('click', (e)=>{
  const userInfo=document.querySelector('.user-info');
  const dd=document.getElementById('profile-dropdown');
  if(dd && dd.classList.contains('show') && userInfo && !userInfo.contains(e.target)){
    dd.classList.add('hidden');
    dd.classList.remove('show');
  }
});

function exportCSV(){
  const header = ['Nome','Horas extras / mês','Total'];
  const rows = state.filtered.map(t => [t.nome, `${t.horas}h`, formatBRL(t.total)]);
  const csv = [header, ...rows]
    .map(r => r.map(v => `"${String(v).replace(/"/g,'""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], {type:'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'tecnicos.csv';
  a.click();
  URL.revokeObjectURL(url);
}

document.getElementById('btn-support').addEventListener('click', ()=> openModal('modal-support'));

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

function confirmCancel(){
  alert('Solicitação cancelada com sucesso!');
  closeModal('modal-cancel');
}

function logout(){
  try {
    localStorage.removeItem('usuarioLogado');
  } catch (e) {
  }

  window.location.href = 'index.html';
}

function navigateTo(page){
  document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
  const el = document.getElementById('page-'+page);
  if(el) el.classList.remove('hidden');
  document.querySelectorAll('.menu-item').forEach(i=>{
    i.classList.toggle('active', i.dataset.page===page);
  });
}

document.addEventListener('click', (e)=>{
  const btn = e.target.closest('.btn,[data-ripple],.fab-help,.nav-button');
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

document.addEventListener('DOMContentLoaded', () => {
  if (window.feather) {
    feather.replace();
  }

  document.querySelectorAll('.menu-item').forEach(item => {
    const page = item.dataset.page;
    if(page && !['historico','status'].includes(page)){
      item.addEventListener('click', ()=>navigateTo(page));
    }
  });

  const btnHist = document.getElementById('open-sidebar-history');
  if(btnHist) {
    btnHist.addEventListener('click', () => {
      document.querySelectorAll('.menu-item').forEach(i => i.classList.remove('active'));
      const itemHist = document.querySelector('.menu-item[data-page="historico"]');
      if (itemHist) itemHist.classList.add('active');

      abrirHistoricoSidebar();
    });
  }

  const btnStatus = document.getElementById('open-sidebar-status');
  if(btnStatus) {
    btnStatus.addEventListener('click', () => {
      document.querySelectorAll('.menu-item').forEach(i => i.classList.remove('active'));
      const itemStatus = document.querySelector('.menu-item[data-page="status"]');
      if (itemStatus) itemStatus.classList.add('active');

      abrirStatusSidebar();
    });
  }

  navigateTo('tecnicos');

  document.querySelectorAll('#tecnicos-table thead th[data-sort]').forEach(th=>{
    const key = th.getAttribute('data-sort');
    const icon = th.querySelector('.th-sort');
    if(icon){
      icon.addEventListener('click', (e)=>{
        e.stopPropagation();
        sortBy(key);
      });
    }
  });

  const debounce = (fn, ms=250)=>{
    let t;
    return (...a)=>{
      clearTimeout(t);
      t=setTimeout(()=>fn(...a), ms);
    };
  };
  const searchInput = document.getElementById('tech-search');
  if(searchInput) searchInput.addEventListener('input', debounce(applyFilters));

  const filterHoras = document.getElementById('filter-horas');
  if(filterHoras) filterHoras.addEventListener('change', applyFilters);

  const pgNext = document.getElementById('pg-next');
  const pgPrev = document.getElementById('pg-prev');
  if(pgNext) pgNext.addEventListener('click', nextPage);
  if(pgPrev) pgPrev.addEventListener('click', prevPage);

  const btnExport = document.getElementById('btn-export');
  if(btnExport) btnExport.addEventListener('click', exportCSV);

  const btnRefresh = document.getElementById('btn-refresh');
  if(btnRefresh){
    btnRefresh.addEventListener('click', ()=>{
      btnRefresh.disabled = true;
      btnRefresh.textContent = 'Atualizando...';
      setTimeout(()=>{
        btnRefresh.disabled = false;
        btnRefresh.textContent = 'Atualizar';
        atualizarTotalMensal();
      }, 600);
    });
  }

  const btnAddTech = document.getElementById('btn-add-tech');
  if(btnAddTech){
    btnAddTech.addEventListener('click', ()=> openModal('modal-novo-tecnico'));
  }

  const novoTecForm = document.getElementById('novo-tecnico-form');
  if(novoTecForm){
    novoTecForm.addEventListener('submit', (e)=>{
      e.preventDefault();
      const nome = document.getElementById('nt-nome').value.trim();
      const horas = parseInt(document.getElementById('nt-horas').value, 10);
      const total = parseFloat(document.getElementById('nt-total').value);
      if(!nome || isNaN(horas) || isNaN(total)) return;
      state.data.push({ nome, horas, total });
      closeModal('modal-novo-tecnico');
      e.target.reset();
      applyFilters();
    });
  }

  const dateInput = document.getElementById('date-input');
  if(dateInput){
    dateInput.addEventListener('input', (e)=>{
      let v = e.target.value.replace(/\D/g,'');
      if(v.length>=3) v = v.slice(0,2)+'/'+v.slice(2);
      if(v.length>=6) v = v.slice(0,5)+'/'+v.slice(5,9);
      e.target.value = v;
    });
  }

  const overtimeForm = document.getElementById('overtime-form');
  if(overtimeForm){
    overtimeForm.addEventListener('submit', (e)=>{
      e.preventDefault();
      alert('Solicitação enviada com sucesso para ' + state.currentTech + '!');
      closeModal('modal-form');
      e.target.reset();
    });
  }

  const passwordForm = document.getElementById('password-form');
  if(passwordForm){
    const newPassInput = document.getElementById('new-password');
    const confirmPassInput = document.getElementById('confirm-password');
    const err = document.getElementById('password-error');
    const ok = document.getElementById('password-success');
    const saveBtn = document.getElementById('password-save');
    const toggles = passwordForm.querySelectorAll('.password-toggle');

    function updateHasValue(input){
      const wrapper = input.closest('.password-field');
      if(!wrapper) return;
      if(input.value.trim()){
        wrapper.classList.add('has-value');
      }else{
        wrapper.classList.remove('has-value');
      }
    }

    function validatePasswordFields(){
      const a = newPassInput.value.trim();
      const b = confirmPassInput.value.trim();

      if(err){ err.style.display = 'none'; err.textContent = ''; }
      if(ok) ok.style.display = 'none';
      if(saveBtn) saveBtn.disabled = true;

      if(!a || !b) return;

      if(a !== b){
        if(err){
          err.textContent = 'As senhas não coincidem.';
          err.style.display = 'block';
        }
      }else{
        if(saveBtn) saveBtn.disabled = false;
      }
    }

    newPassInput.addEventListener('input', ()=>{
      updateHasValue(newPassInput);
      validatePasswordFields();
    });
    confirmPassInput.addEventListener('input', ()=>{
      updateHasValue(confirmPassInput);
      validatePasswordFields();
    });

    toggles.forEach(toggle=>{
      toggle.addEventListener('click', ()=>{
        const wrapper = toggle.closest('.password-field');
        if(!wrapper) return;
        const input = wrapper.querySelector('input');
        if(!input) return;
        const visible = toggle.getAttribute('data-visible') === 'true';
        if(visible){
          input.type = 'password';
          toggle.setAttribute('data-visible','false');
        }else{
          input.type = 'text';
          toggle.setAttribute('data-visible','true');
        }
      });
    });

    passwordForm.addEventListener('submit', (e)=>{
      e.preventDefault();
      const a = newPassInput.value.trim();
      const b = confirmPassInput.value.trim();

      if(!a || !b || a !== b){
        validatePasswordFields();
        return;
      }

      if(err){ err.style.display = 'none'; err.textContent = ''; }
      if(ok){
        ok.textContent = 'Senha alterada com sucesso!';
        ok.style.display = 'block';
      }
      if(saveBtn) saveBtn.disabled = true;

      setTimeout(()=>{
        closeModal('modal-password');
        passwordForm.reset();
        if(err){ err.style.display = 'none'; err.textContent = ''; }
        if(ok) ok.style.display = 'none';
        [newPassInput, confirmPassInput].forEach(inp=>{
          if(inp){
            inp.type = 'password';
            const wrap = inp.closest('.password-field');
            if(wrap) wrap.classList.remove('has-value');
          }
        });
        toggles.forEach(t => t.setAttribute('data-visible','false'));
      }, 900);
    });
  }

  const histFilter = document.getElementById('hist-tech-filter');
  if(histFilter){
    histFilter.addEventListener('change', (e)=> renderHistorico(e.target.value));
  }

  ['status-filter','period-filter','obra-filter'].forEach(id=>{
    const el = document.getElementById(id);
    if(!el) return;
    el.addEventListener('input', renderStatus);
    el.addEventListener('change', renderStatus);
  });

  applyFilters();
});

window.openModal = openModal;
window.closeModal = closeModal;
window.openConfirmModal = openConfirmModal;
window.openFormModal = openFormModal;
window.openRemoveTechModal = openRemoveTechModal;
window.desfazerRemocao = desfazerRemocao;
window.popularSelectHistorico = popularSelectHistorico;
window.renderHistorico = renderHistorico;
window.abrirHistoricoSidebar = abrirHistoricoSidebar;
window.renderStatus = renderStatus;
window.abrirStatusSidebar = abrirStatusSidebar;
window.toggleProfileMenu = toggleProfileMenu;
window.openPasswordModal = openPasswordModal;
window.confirmCancel = confirmCancel;
window.logout = logout;
window.navigateTo = navigateTo;
window.exportCSV = exportCSV;
window.enviarEmail = enviarEmail;
window.abrirWhats = abrirWhats;
window.copiarContato = copiarContato;

document.addEventListener('DOMContentLoaded', () => {
  const btnRefresh = document.getElementById('btn-refresh');
  if (!btnRefresh) return;

  const existingOnClick = btnRefresh.onclick;
  btnRefresh.onclick = null;

  btnRefresh.innerHTML = `
    <span class="refresh-icon-wrapper"><i data-feather="refresh-ccw"></i></span>
    <span class="btn-label">Atualizar</span>
  `;
  if (window.feather) feather.replace();

  btnRefresh.addEventListener('click', (event) => {
    if (btnRefresh.classList.contains('btn-refresh-anim')) {
      event.preventDefault();
      return;
    }

    btnRefresh.classList.add('btn-refresh-anim');
    btnRefresh.innerHTML = `
      <span class="refresh-icon-wrapper"><i data-feather="refresh-ccw"></i></span>
      <span class="btn-label">Atualizando
        <span class="dots"><span>.</span><span>.</span><span>.</span></span>
      </span>
    `;
    if (window.feather) feather.replace();

    if (typeof existingOnClick === 'function') {
      existingOnClick.call(btnRefresh, event);
    }

    setTimeout(() => {
      btnRefresh.classList.remove('btn-refresh-anim');
      btnRefresh.innerHTML = `
        <span class="refresh-icon-wrapper"><i data-feather="refresh-ccw"></i></span>
        <span class="btn-label">Atualizar</span>
      `;
      if (window.feather) feather.replace();
    }, 900);
  });
});