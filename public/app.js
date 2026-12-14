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

const customerForm = document.querySelector('#customer-form');
const customerFeedback = document.querySelector('#customer-feedback');
const customerSubmit = customerForm.querySelector('button[type="submit"]');

customerForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  customerFeedback.textContent = '';
  customerFeedback.dataset.state = '';
  customerSubmit.disabled = true;

  try {
    const response = await fetch('/usuarios/cadastro', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nome: document.querySelector('#customer-name').value,
        email: document.querySelector('#customer-email').value,
        senha: document.querySelector('#customer-password').value,
      }),
    });
    const result = await response.json();

    if (!response.ok) {
      const message = Array.isArray(result.message)
        ? result.message.join(' ')
        : result.message;
      throw new Error(message || 'Não foi possível cadastrar o cliente.');
    }

    customerFeedback.textContent = `Cadastro concluído para ${result.nome}.`;
    customerFeedback.dataset.state = 'success';
    customerForm.reset();
  } catch (error) {
    customerFeedback.textContent = error instanceof Error
      ? error.message
      : 'Ocorreu um erro inesperado ao cadastrar o cliente.';
    customerFeedback.dataset.state = 'error';
  } finally {
    customerSubmit.disabled = false;
  }
});
