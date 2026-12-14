const loginView = document.querySelector('#login-view');
const dashboardView = document.querySelector('#dashboard-view');
const loginForm = document.querySelector('#login-form');
const displayNameInput = document.querySelector('#display-name');
const userLabel = document.querySelector('#user-label');
const userAvatar = document.querySelector('#user-avatar');

loginForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = displayNameInput.value.trim() || 'Visitante';
  const firstName = name.split(/\s+/)[0];

  userLabel.textContent = firstName;
  userAvatar.textContent = firstName.charAt(0).toUpperCase();
  loginView.classList.add('hidden');
  dashboardView.classList.remove('hidden');
  document.title = 'SQL Lab | Visão geral';
});

document.querySelector('#logout-button').addEventListener('click', () => {
  dashboardView.classList.add('hidden');
  loginView.classList.remove('hidden');
  displayNameInput.value = '';
  document.title = 'SQL Lab | Acesso de demonstração';
});
