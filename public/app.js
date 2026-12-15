const searchForm = document.querySelector('#search-form');
const searchInput = document.querySelector('#search-input');
const searchButton = document.querySelector('#search-button');
const searchStatus = document.querySelector('#search-status');
const resultsContent = document.querySelector('#results-content');
const resultCount = document.querySelector('#result-count');

const registrationDialog = document.querySelector('#registration-dialog');
const registrationForm = document.querySelector('#registration-form');
const registrationStatus = document.querySelector('#registration-status');
const registrationSubmit = document.querySelector('#registration-submit');

function setStatus(element, message, state = '') {
  element.textContent = message;
  element.dataset.state = state;
}

function showEmptyState(title, message, isError = false) {
  const emptyState = document.createElement('div');
  emptyState.className = `empty-state${isError ? ' is-error' : ''}`;

  const heading = document.createElement('h3');
  heading.textContent = title;
  const description = document.createElement('p');
  description.textContent = message;

  emptyState.append(heading, description);
  resultsContent.replaceChildren(emptyState);
  resultCount.hidden = true;
}

async function readResponse(response) {
  let result;
  try {
    result = await response.json();
  } catch {
    result = {};
  }

  if (!response.ok) {
    const message = Array.isArray(result.message)
      ? result.message.join(' ')
      : result.message;
    throw new Error(message || 'Não foi possível concluir a solicitação.');
  }

  return result;
}

function formatCreatedAt(value) {
  if (!value) {
    return 'Data não disponível';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'Data não disponível';
  }

  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function createUserCard(user) {
  const card = document.createElement('article');
  card.className = 'user-card';

  const header = document.createElement('div');
  header.className = 'user-card-header';

  const avatar = document.createElement('span');
  avatar.className = 'user-avatar';
  avatar.setAttribute('aria-hidden', 'true');
  avatar.textContent = user.nome.trim().charAt(0).toLocaleUpperCase('pt-BR') || '?';

  const userMain = document.createElement('div');
  userMain.className = 'user-main';
  const name = document.createElement('h3');
  name.textContent = user.nome;
  const email = document.createElement('p');
  email.textContent = user.email;
  userMain.append(name, email);

  const id = document.createElement('span');
  id.className = 'user-id';
  id.textContent = `ID #${user.id}`;
  header.append(avatar, userMain, id);

  const footer = document.createElement('div');
  footer.className = 'user-card-footer';
  const label = document.createElement('span');
  label.textContent = 'Cadastrado em';
  const date = document.createElement('time');
  date.dateTime = user.createdAt || '';
  date.textContent = formatCreatedAt(user.createdAt);
  footer.append(label, date);

  card.append(header, footer);
  return card;
}

async function searchUsers(term) {
  const normalizedTerm = term.trim();
  if (!normalizedTerm) {
    setStatus(searchStatus, '');
    showEmptyState(
      'Realize uma busca para visualizar os usuários',
      'Digite um termo acima e clique em Buscar.',
    );
    return false;
  }

  searchButton.disabled = true;
  searchButton.textContent = 'Buscando...';
  setStatus(searchStatus, '');
  showEmptyState('Buscando usuários...', 'Aguarde enquanto consultamos os registros.');

  try {
    const response = await fetch(`/usuarios/busca?nome=${encodeURIComponent(normalizedTerm)}`);
    const users = await readResponse(response);

    if (!Array.isArray(users)) {
      throw new Error('A resposta do servidor está em formato inesperado.');
    }

    if (users.length === 0) {
      showEmptyState('Nenhum usuário encontrado', 'Tente buscar por outro nome, e-mail ou ID.');
      setStatus(searchStatus, 'Busca concluída. Nenhum resultado encontrado.');
      return true;
    }

    const list = document.createElement('div');
    list.className = 'user-list';
    users.forEach((user) => list.append(createUserCard(user)));
    resultsContent.replaceChildren(list);
    resultCount.textContent = `${users.length} ${users.length === 1 ? 'usuário' : 'usuários'}`;
    resultCount.hidden = false;
    setStatus(searchStatus, `Resultados para “${normalizedTerm}”.`);
    return true;
  } catch (error) {
    const message = error instanceof Error
      ? error.message
      : 'Ocorreu um erro ao buscar usuários.';
    showEmptyState('Não foi possível realizar a busca', message, true);
    setStatus(searchStatus, message, 'error');
    return false;
  } finally {
    searchButton.disabled = false;
    searchButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="7.2"/><path d="m16 16 5 5"/></svg> Buscar';
  }
}

searchForm.addEventListener('submit', (event) => {
  event.preventDefault();
  searchUsers(searchInput.value);
});

document.querySelector('#open-registration').addEventListener('click', () => {
  setStatus(registrationStatus, '');
  registrationDialog.showModal();
  document.querySelector('#user-name').focus();
});

function closeRegistration() {
  registrationDialog.close();
}

document.querySelector('#close-registration').addEventListener('click', closeRegistration);
document.querySelector('#cancel-registration').addEventListener('click', closeRegistration);
registrationDialog.addEventListener('click', (event) => {
  if (event.target === registrationDialog) {
    closeRegistration();
  }
});

registrationForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  setStatus(registrationStatus, '');
  registrationSubmit.disabled = true;
  registrationSubmit.textContent = 'Cadastrando...';

  const formData = new FormData(registrationForm);
  try {
    const response = await fetch('/usuarios/cadastro', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nome: formData.get('nome'),
        email: formData.get('email'),
        senha: formData.get('senha'),
      }),
    });
    const user = await readResponse(response);

    registrationForm.reset();
    closeRegistration();
    searchInput.value = user.nome;
    const refreshed = await searchUsers(user.nome);
    if (refreshed) {
      setStatus(searchStatus, `Usuário ${user.nome} cadastrado com sucesso.`, 'success');
    }
  } catch (error) {
    const message = error instanceof Error
      ? error.message
      : 'Ocorreu um erro ao cadastrar o usuário.';
    setStatus(registrationStatus, message, 'error');
  } finally {
    registrationSubmit.disabled = false;
    registrationSubmit.textContent = 'Cadastrar usuário';
  }
});
