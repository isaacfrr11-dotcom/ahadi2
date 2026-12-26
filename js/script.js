/* ============================================================
   VARIÁVEIS GLOBAIS
   ============================================================ */
let selectedTime = null;
let selectedElement = null;
let bookedTimes = [];
let currentCategory = 'todas';
let cart = JSON.parse(localStorage.getItem('cartItems')) || [];

const BASE_URL = window.location.hostname === 'localhost'
  ? 'http://localhost:3000'
  : 'https://ahadi2-backend.onrender.com';

/* ============================================================
   1. NAVEGAÇÃO
   ============================================================ */
function showSection(sectionId) {
  document.querySelectorAll('.section-card').forEach(sec => sec.style.display = 'none');
  const el = document.getElementById(sectionId);
  if (el) el.style.display = 'block';
  window.scrollTo(0, 0);

  document.querySelectorAll('.navbar .nav-links a').forEach(a => a.classList.remove('active'));
  const navLinks = document.querySelectorAll('.navbar .nav-links a');
  const map = {
    'home-section': 0,
    'barbearia-section': 1,
    'produtos-section': 2,
    'vip-section': 3
  };
  if (navLinks[map[sectionId]]) navLinks[map[sectionId]].classList.add('active');

  if (sectionId === 'barbearia-section') generateSchedule();
  if (sectionId === 'produtos-section') renderProducts();
}

/* ============================================================
   2. LOGIN / CONTA
   ============================================================ */
window.addEventListener('DOMContentLoaded', () => {
  checkLoginStatusOnLoad();
  showSection('home-section');
  generateSchedule();
  updateCartCount();
  renderCart();
});

function checkLoginStatusOnLoad() {
  updateHeaderForLoginStatus(!!localStorage.getItem('ahadi_user'));
}

function updateHeaderForLoginStatus(isLoggedIn) {
  const loginIcon = document.getElementById('login-icon');
  const createAccountBtn = document.getElementById('create-account-btn');
  const userStatus = document.getElementById('user-status');
  const userNameElement = document.getElementById('logged-in-user-name');

  if (loginIcon) loginIcon.style.display = isLoggedIn ? 'none' : 'inline-flex';
  if (createAccountBtn) createAccountBtn.style.display = isLoggedIn ? 'none' : 'inline-block';
  if (userStatus) userStatus.style.display = isLoggedIn ? 'flex' : 'none';

  if (isLoggedIn) {
    try {
      const user = JSON.parse(localStorage.getItem('ahadi_user') || '{}');
      if (userNameElement) {
        const name = user.nome ? user.nome.split(' ')[0] : (user.usuario || 'Usuário');
        userNameElement.textContent = name.charAt(0).toUpperCase() + name.slice(1);
      }
    } catch {}
  }
}

function openCreateAccount() {
  document.getElementById('modalCreateAccount').style.display = 'flex';
}
function closeCreateAccount() {
  document.getElementById('modalCreateAccount').style.display = 'none';
}

function openLoginPanel() {
  document.querySelector('.login-panel').classList.add('open');
}
function closeLoginPanel() {
  document.querySelector('.login-panel').classList.remove('open');
}

function loginGoogle() {
  alert('O login via Google está sendo configurado. Use usuário e senha por enquanto.');
}

function login() {
  const usuarioOuEmail = document.getElementById('loginUser').value.trim();
  const senha = document.getElementById('loginPass').value;

  if (!usuarioOuEmail || !senha) {
    alert('Por favor, preencha todos os campos.');
    return;
  }

  fetch(`${BASE_URL}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ usuarioOuEmail, senha })
  })
    .then(async response => {
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || `Erro ${response.status}`);
      return data;
    })
    .then(data => {
      if (!data.success) {
        alert('Erro: ' + (data.message || 'Usuário ou senha inválidos.'));
        return;
      }
      localStorage.setItem('ahadi_user', JSON.stringify(data.usuario));
      closeLoginPanel();
      updateHeaderForLoginStatus(true);
      alert('Login realizado com sucesso!');
    })
    .catch(error => {
      alert('Não foi possível conectar ao servidor. Detalhe: ' + error.message);
    });
}

function createAccount() {
  const nome = document.getElementById('newName').value.trim();
  const email = document.getElementById('newEmail').value.trim();
  const usuario = document.getElementById('newUser').value.trim();
  const senha = document.getElementById('newPass').value;

  if (!nome || !email || !usuario || !senha) {
    alert('Preencha todos os campos.');
    return;
  }

  fetch(`${BASE_URL}/api/criar-conta`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nome, email, usuario, senha })
  })
    .then(async response => {
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || `Erro ${response.status}`);
      return data;
    })
    .then(data => {
      if (data.success) {
        alert('Conta criada com sucesso! Agora faça login.');
        closeCreateAccount();
      } else {
        alert('Erro ao criar conta: ' + (data.message || 'desconhecido'));
      }
    })
    .catch(error => alert('Falha ao criar conta: ' + error.message));
}

function logout() {
  localStorage.removeItem('ahadi_user');
  updateHeaderForLoginStatus(false);
  closeLoginPanel();
  showSection('home-section');
  alert('Você foi desconectado.');
}

/* ============================================================
   3. AGENDAMENTO
   ============================================================ */
const availableTimes = [
  { time: '09:00', type: 'manha' },
  { time: '10:00', type: 'manha' },
  { time: '11:00', type: 'manha' },
  { time: '12:00', type: 'manha' },
  { time: '13:00', type: 'tarde' },
  { time: '14:00', type: 'tarde' },
  { time: '15:00', type: 'tarde' },
  { time: '16:00', type: 'tarde' },
  { time: '17:00', type: 'tarde' },
  { time: '18:00', type: 'tarde' },
  { time: '19:00', type: 'tarde' }
];

function generateSchedule() {
  const listaManha = document.getElementById('lista-manha');
  const listaTarde = document.getElementById('lista-tarde');
  if (!listaManha || !listaTarde) return;

  listaManha.innerHTML = '';
  listaTarde.innerHTML = '';

  availableTimes.forEach(slot => {
    const isBooked = bookedTimes.includes(slot.time);
    const html = isBooked
      ? `<div style="display:flex;justify-content:space-between;width:100%;max-width:320px;align-items:center;">
           <button class="horario-btn indisponivel">${slot.time}</button>
           <button class="btn-primary indisponivel">Indisponível</button>
         </div>`
      : `<div style="display:flex;justify-content:space-between;width:100%;max-width:320px;align-items:center;">
           <button class="horario-btn ${selectedTime === slot.time ? 'selected' : ''}"
                   onclick="selectTimeSlot(this, '${slot.time}')">${slot.time}</button>
           <button class="btn-primary btn-agendar-pequeno"
                   onclick="openModalPagamento('${slot.time}')">Agendar</button>
         </div>`;

    if (slot.type === 'manha') listaManha.insertAdjacentHTML('beforeend', html);
    else listaTarde.insertAdjacentHTML('beforeend', html);
  });
}

function selectTimeSlot(element, time) {
  if (selectedElement) selectedElement.classList.remove('selected');
  selectedElement = element;
  selectedTime = time;
  element.classList.add('selected');
}

function openModalPagamento(horario) {
  selectedTime = horario;
  const modal = document.getElementById('modalPagamento');
  const horaEl = document.getElementById('modalHora');
  if (horaEl) horaEl.textContent = horario;
  if (modal) modal.style.display = 'flex';
}
function closeModalPagamento() {
  document.getElementById('modalPagamento').style.display = 'none';
}

function confirmarAgendamento() {
  if (!selectedTime) {
    alert('Nenhum horário selecionado.');
    return;
  }
  if (!bookedTimes.includes(selectedTime)) bookedTimes.push(selectedTime);
  const temp = selectedTime;
  selectedTime = null;
  selectedElement = null;
  generateSchedule();
  alert(`🎉 Horário das ${temp} agendado com sucesso!`);
  closeModalPagamento();
}

/* ============================================================
   4. PRODUTOS E CARRINHO
   ============================================================ */
function parsePrice(priceStr) {
  return Number(String(priceStr).replace(/[R$\s]/g, '').replace(',', '.')) || 0;
}

function renderProducts() {
  const el = document.getElementById('displayCount');
  const limit = parseInt(el?.value || 50, 10);
  filterProducts(currentCategory, limit);
}

function filterProducts(category, limit = 50) {
  currentCategory = category;
  const container = document.getElementById('produtos-grid');
  if (!container) return;

  let list = produtos;
  if (category !== 'todas') list = list.filter(p => p.category === category);
  list = list.slice(0, limit);

  container.innerHTML = list.map(p => {
    const img = `images/${p.imageName}`;
    return `
      <div class="product-card">
        <img src="${img}" alt="${p.title}" onerror="this.onerror=null;this.src='https://placehold.co/300x200/15121C/D4AF37?text=Ahadi';">
        <h3>${p.title}</h3>
        <p class="price">${p.price}</p>
        <button class="btn-primary" onclick="addToCart(${p.id}, '${p.title.replace(/'/g, "\\'")}', '${p.price}')">Adicionar ao Carrinho</button>
      </div>`;
  }).join('');

  document.querySelectorAll('.categorias button').forEach(btn => {
    btn.classList.remove('active');
    if (btn.getAttribute('onclick')?.includes(`'${currentCategory}'`)) btn.classList.add('active');
  });

  const titleEl = document.querySelector('#produtos-section h2');
  if (titleEl) titleEl.textContent = `Produtos de Tabacaria (${list.length} de ${produtos.length} Itens)`;
}

// Produtos (mesma lista de 219 itens — mantida do seu arquivo original)
const produtos = [
  { id: 1, title: "A-PITEIRA (GORILA) EXTRA LONGA", price: "R$ 8,00", category: "piteiras", imageName: "01.jpg" },
  { id: 2, title: "A-PITEIRA CLÁSSICA (PEQUENA)", price: "R$ 8,00", category: "piteiras", imageName: "02.jpg" },
  { id: 3, title: "A-PITEIRA SADHU (EXTRA LONGA)", price: "R$ 8,00", category: "piteiras", imageName: "03.jpg" },
  { id: 4, title: "PITEIRA - A PITEIRA (CLÁSSICA)", price: "R$ 8,00", category: "piteiras", imageName: "04.jpg" },
  { id: 5, title: "PITEIRA BAWG", price: "R$ 7,00", category: "piteiras", imageName: "05.jpg" },
  { id: 6, title: "PITEIRA DE SILICONE SADHU", price: "R$ 12,00", category: "piteiras", imageName: "06.jpg" },
  { id: 7, title: "PITEIRA DE VIDRO SIMPSONS", price: "R$ 25,00", category: "piteiras", imageName: "07.jpg" },
  { id: 8, title: "PITEIRA DE VIDRO TIME", price: "R$ 30,00", category: "piteiras", imageName: "08.jpg" },
  { id: 9, title: "PITEIRA GELO", price: "R$ 8,00", category: "piteiras", imageName: "09.jpg" },
  { id: 10, title: "PITEIRA GELO (TUTU)", price: "R$ 8,00", category: "piteiras", imageName: "10.jpg" }
  // COLE AQUI OS DEMAIS ITENS DO SEU ARRAY ORIGINAL (11 a 219)
];

function renderCart() {
  const cartContainer = document.getElementById('cartItems');
  if (!cartContainer) return;

  cartContainer.innerHTML = cart.length === 0
    ? '<p style="color:#ccc;text-align:center;">Seu carrinho está vazio.</p>'
    : cart.map((item, idx) => `
        <div class="cart-item">
          <div class="item-info">
            <strong>${item.title}</strong><br>
            <small>R$ ${Number(item.price).toFixed(2).replace('.', ',')} x ${item.quantity}</small>
          </div>
          <div class="item-price">R$ ${(item.price * item.quantity).toFixed(2).replace('.', ',')}</div>
          <button onclick="removeItemFromCart(${idx})" style="background:none;border:none;color:#f00;cursor:pointer;font-weight:bold;">X</button>
        </div>`).join('');

  updateCartCount();
  updateCartTotal();
  localStorage.setItem('cartItems', JSON.stringify(cart));
}

function addToCart(id, title, price) {
  const value = parsePrice(price);
  const existing = cart.find(i => i.id === id);
  if (existing) existing.quantity += 1;
  else cart.push({ id, title, price: value, quantity: 1 });

  renderCart();
  alert(`"${title}" adicionado ao carrinho!`);
}

function removeItemFromCart(index) {
  if (index >= 0 && index < cart.length) {
    cart.splice(index, 1);
    renderCart();
  }
}

function updateCartCount() {
  const el = document.getElementById('cart-count');
  if (!el) return;
  const total = cart.reduce((s, i) => s + i.quantity, 0);
  el.textContent = total;
  el.style.display = total > 0 ? 'inline-block' : 'none';
}

function updateCartTotal() {
  const el = document.getElementById('cartTotal');
  if (!el) return;
  const total = cart.reduce((s, i) => s + Number(i.price) * Number(i.quantity), 0);
  el.textContent = 'Total: R$ ' + total.toFixed(2).replace('.', ',');
}

function openCartModal() {
  const modal = document.getElementById('modalCart');
  if (modal) {
    modal.style.display = 'flex';
    renderCart();
  }
}
function closeCart() {
  const modal = document.getElementById('modalCart');
  if (modal) modal.style.display = 'none';
}

/* ============================================================
   5. MODAIS VIP / PIX
   ============================================================ */
function openModalVIP() {
  const m = document.getElementById('modalVIP');
  if (m) m.style.display = 'flex';
}
function closeModalVIP() {
  const m = document.getElementById('modalVIP');
  if (m) m.style.display = 'none';
}

function copyPix(idElemento) {
  const campo = document.getElementById(idElemento);
  if (!campo) return;
  campo.select();
  campo.setSelectionRange(0, 99999);
  navigator.clipboard.writeText(campo.value)
    .then(() => alert('Código PIX copiado!'))
    .catch(() => alert('Erro ao copiar. Selecione e copie manualmente.'));
}

function redirectToCartWithVip() {
  openModalVIP();
}
