const express = require('express');
const mysql = require('mysql2/promise');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const SEGREDO = process.env.SESSION_SECRET || 'chave_secreta_oficina_2026';

const conn = mysql.createPool({
  database: process.env.DB_NAME || 'oficina_db',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  host: process.env.DB_HOST || 'localhost'
});

const APP = express();
APP.use(express.static('public'));
APP.use(express.json());
APP.use(express.urlencoded({ extended: true }));
APP.set('view engine', 'ejs');
APP.set('views', './views');

APP.use(session({
  secret: SEGREDO,
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 30 * 60 * 1000, httpOnly: true, sameSite: 'lax' }
}));


// Ícones das telas
const ICONES = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
  users: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1"/><path d="M17 4a4 4 0 0 1 0 7"/><path d="M22 21v-1a5 5 0 0 0-3-4.6"/>',
  car: '<path d="M5 17h-1a1 1 0 0 1-1-1v-4l2-5a2 2 0 0 1 2-1h10a2 2 0 0 1 2 1l2 5v4a1 1 0 0 1-1 1h-1"/><circle cx="7.5" cy="17" r="2"/><circle cx="16.5" cy="17" r="2"/><path d="M3 12h18"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-.5-.5-2.5z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/><path d="M10 11v5M14 11v5"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  id: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16c.5-1.5 1.7-2 3-2s2.5.5 3 2M15 10h3M15 14h3"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  check: '<path d="M5 12l5 5L20 7"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>'
};
APP.locals.icone = (nome) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[nome] || ''}</svg>`;

// Criptografia do CPF
const ALGORITHM = 'aes-256-cbc';
const CHAVE = crypto.scryptSync(SEGREDO, 'salt', 32);

function criptografarCPF(cpf) {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, CHAVE, iv);
  let encrypted = cipher.update(cpf, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
}

function descriptografarCPF(encryptedCPF) {
  if (!encryptedCPF || !encryptedCPF.includes(':')) return encryptedCPF;
  try {
    const [ivHex, encrypted] = encryptedCPF.split(':');
    const decipher = crypto.createDecipheriv(ALGORITHM, CHAVE, Buffer.from(ivHex, 'hex'));
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (e) {
    return '—';
  }
}

// Verificação de senha
function gerarSenhaCurta(senha) {
  return crypto.createHmac('sha256', 'chave_secreta_oficina_2026')
    .update(senha).digest('hex').slice(0, 10);
}

async function conferirSenha(senhaDigitada, senhaBanco) {
  if (senhaBanco.startsWith('$2')) {
    return { ok: await bcrypt.compare(senhaDigitada, senhaBanco), migrar: false };
  }
  const ok = senhaBanco === gerarSenhaCurta(senhaDigitada) || senhaBanco === senhaDigitada;
  return { ok, migrar: ok };
}

// Proteção de rotas e funções auxiliares
function verificarLogin(req, res, next) {
  if (!req.session.usuario) return res.redirect('/login');
  next();
}

const STATUS = {
  agendado: 'Agendado',
  em_andamento: 'Em andamento',
  concluido: 'Concluído',
  cancelado: 'Cancelado'
};

function render(req, res, view, dados = {}) {
  res.render(view, {
    usuario: req.session.usuario,
    pagina: dados.pagina || '',
    STATUS,
    ...dados
  });
}

// Rotas de login e cadastro de usuário
APP.get('/login', (req, res) => {
  if (req.session.usuario) return res.redirect('/');
  res.render('login.ejs', { erro: null, sucesso: null, modoCadastro: false });
});

APP.post('/login', async (req, res) => {
  const email = (req.body.email || '').trim();
  const senha = req.body.senha || '';
  const [rows] = await conn.query('SELECT * FROM usuarios WHERE email = ?', [email]);
  const falha = () => res.render('login.ejs', {
    erro: 'E-mail ou senha inválidos.', sucesso: null, modoCadastro: false
  });

  if (rows.length === 0) return falha();
  const u = rows[0];
  const { ok, migrar } = await conferirSenha(senha, u.senha);
  if (!ok) return falha();

  if (migrar) {
    const hash = await bcrypt.hash(senha, 10);
    await conn.query('UPDATE usuarios SET senha = ? WHERE id = ?', [hash, u.id]);
  }

  req.session.usuario = { id: u.id, nome: u.nome };
  res.redirect('/');
});

APP.post('/cadastrar', async (req, res) => {
  const nome = (req.body.nome || '').trim();
  const email = (req.body.email || '').trim();
  const senha = req.body.senha || '';

  if (senha.length < 6) {
    return res.render('login.ejs', {
      erro: 'A senha precisa ter pelo menos 6 caracteres.', sucesso: null, modoCadastro: true
    });
  }
  try {
    const hash = await bcrypt.hash(senha, 10);
    await conn.query('INSERT INTO usuarios (nome, email, senha) VALUES (?, ?, ?)', [nome, email, hash]);
    res.render('login.ejs', {
      erro: null, sucesso: 'Conta criada! Entre com seu e-mail e senha.', modoCadastro: false
    });
  } catch (err) {
    console.log('ERRO NO CADASTRO:', err);
    res.render('login.ejs', {
      erro: 'Esse e-mail já está cadastrado ou houve um erro ao salvar.',
      sucesso: null, modoCadastro: true
    });
  }
});

APP.get('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/login'));
});

// Rota do painel inicial
APP.get('/', verificarLogin, async (req, res) => {
  const [[tot]] = await conn.query(`
    SELECT
      (SELECT COUNT(*) FROM cliente) AS clientes,
      (SELECT COUNT(*) FROM veiculos) AS veiculos,
      (SELECT COUNT(*) FROM agendamentos WHERE status = 'agendado') AS agendados,
      (SELECT COUNT(*) FROM agendamentos WHERE status = 'em_andamento') AS andamento,
      (SELECT COUNT(*) FROM agendamentos WHERE status = 'concluido') AS concluidos,
      (SELECT COUNT(*) FROM agendamentos WHERE DATE(data_agendamento) = CURDATE()
         AND status IN ('agendado','em_andamento')) AS hoje
  `);

  const [proximos] = await conn.query(`
    SELECT a.id_agendamentos AS id_agendamento, a.data_agendamento AS data_hora, a.servico, a.status,
           v.placa, v.modelo, c.nome AS cliente
    FROM agendamentos a
    JOIN veiculos v ON v.id_veiculo = a.id_veiculo
    JOIN cliente c ON c.id_cliente = v.id_cliente
    WHERE a.status IN ('agendado','em_andamento') AND a.data_agendamento >= NOW() - INTERVAL 1 DAY
    ORDER BY a.data_agendamento ASC
    LIMIT 6
  `);

  render(req, res, 'home.ejs', { pagina: 'home', tot, proximos });
});

// Rotas de clientes
APP.get('/cliente/lista', verificarLogin, async (req, res) => {
  const busca = (req.query.busca || '').trim();
  const cmd = busca
    ? `SELECT c.*, (SELECT COUNT(*) FROM veiculos v WHERE v.id_cliente = c.id_cliente) AS qtd_veiculos
       FROM cliente c WHERE c.nome LIKE ? OR c.email LIKE ? ORDER BY c.nome`
    : `SELECT c.*, (SELECT COUNT(*) FROM veiculos v WHERE v.id_cliente = c.id_cliente) AS qtd_veiculos
       FROM cliente c ORDER BY c.nome`;
  const params = busca ? [`%${busca}%`, `%${busca}%`] : [];
  const [dados] = await conn.query(cmd, params);
  dados.forEach((c) => { c.cpf = descriptografarCPF(c.cpf); });
  render(req, res, 'clientes/lista.ejs', { pagina: 'clientes', dados, busca });
});

APP.get('/cliente/criar', verificarLogin, (req, res) => {
  render(req, res, 'clientes/criar.ejs', { pagina: 'clientes' });
});

APP.post('/cliente/criar', verificarLogin, async (req, res) => {
  const { nome, cpf, telefone, email } = req.body;
  await conn.query(
    'INSERT INTO cliente (nome, cpf, telefone, email) VALUES (?, ?, ?, ?)',
    [nome, criptografarCPF(cpf), telefone, email]
  );
  res.redirect('/cliente/lista?ok=criado');
});

APP.get('/cliente/editar/:id', verificarLogin, async (req, res) => {
  const [rows] = await conn.query('SELECT * FROM cliente WHERE id_cliente = ?', [req.params.id]);
  if (rows.length === 0) return res.redirect('/cliente/lista');
  const dado = rows[0];
  dado.cpf = descriptografarCPF(dado.cpf);
  render(req, res, 'clientes/editar.ejs', { pagina: 'clientes', dado });
});

APP.post('/cliente/editar', verificarLogin, async (req, res) => {
  const { id, nome, cpf, telefone, email } = req.body;
  await conn.query(
    'UPDATE cliente SET nome = ?, cpf = ?, telefone = ?, email = ? WHERE id_cliente = ?',
    [nome, criptografarCPF(cpf), telefone, email, id]
  );
  res.redirect('/cliente/lista?ok=editado');
});

APP.post('/cliente/apagar/:id', verificarLogin, async (req, res) => {
  const id = req.params.id;
  await conn.query('DELETE FROM agendamentos WHERE id_veiculo IN (SELECT id_veiculo FROM veiculos WHERE id_cliente = ?)', [id]);
  await conn.query('DELETE FROM veiculos WHERE id_cliente = ?', [id]);
  await conn.query('DELETE FROM cliente WHERE id_cliente = ?', [id]);
  res.redirect('/cliente/lista?ok=apagado');
});

// Rotas de veículos
APP.get('/veiculo/lista', verificarLogin, async (req, res) => {
  const busca = (req.query.busca || '').trim();
  const filtro = busca ? 'WHERE v.placa LIKE ? OR v.modelo LIKE ? OR v.marca LIKE ? OR c.nome LIKE ?' : '';
  const params = busca ? Array(4).fill(`%${busca}%`) : [];
  const [dados] = await conn.query(`
    SELECT v.*, c.nome AS cliente,
      (SELECT COUNT(*) FROM agendamentos a WHERE a.id_veiculo = v.id_veiculo) AS qtd_servicos
    FROM veiculos v JOIN cliente c ON c.id_cliente = v.id_cliente
    ${filtro} ORDER BY v.marca, v.modelo
  `, params);
  render(req, res, 'veiculos/listar.ejs', { pagina: 'veiculos', dados, busca });
});

async function listarClientes() {
  const [clientes] = await conn.query('SELECT id_cliente, nome FROM cliente ORDER BY nome');
  return clientes;
}

APP.get('/veiculo/criar', verificarLogin, async (req, res) => {
  render(req, res, 'veiculos/criar.ejs', {
    pagina: 'veiculos', clientes: await listarClientes(), dado: null,
    selecionado: req.query.cliente || ''
  });
});

APP.post('/veiculo/criar', verificarLogin, async (req, res) => {
  const { id_cliente, placa, marca, modelo, ano, cor } = req.body;
  await conn.query(
    'INSERT INTO veiculos (id_cliente, placa, marca, modelo, ano, cor) VALUES (?, ?, ?, ?, ?, ?)',
    [id_cliente, placa.toUpperCase().trim(), marca, modelo, ano || null, cor || null]
  );
  res.redirect('/veiculo/lista?ok=criado');
});

APP.get('/veiculo/editar/:id', verificarLogin, async (req, res) => {
  const [rows] = await conn.query('SELECT * FROM veiculos WHERE id_veiculo = ?', [req.params.id]);
  if (rows.length === 0) return res.redirect('/veiculo/lista');
  render(req, res, 'veiculos/criar.ejs', {
    pagina: 'veiculos', clientes: await listarClientes(), dado: rows[0],
    selecionado: rows[0].id_cliente
  });
});

APP.post('/veiculo/editar', verificarLogin, async (req, res) => {
  const { id, id_cliente, placa, marca, modelo, ano, cor } = req.body;
  await conn.query(
    `UPDATE veiculos SET id_cliente = ?, placa = ?, marca = ?, modelo = ?, ano = ?, cor = ?
     WHERE id_veiculo = ?`,
    [id_cliente, placa.toUpperCase().trim(), marca, modelo, ano || null, cor || null, id]
  );
  res.redirect('/veiculo/lista?ok=editado');
});

APP.post('/veiculo/apagar/:id', verificarLogin, async (req, res) => {
  await conn.query('DELETE FROM agendamentos WHERE id_veiculo = ?', [req.params.id]);
  await conn.query('DELETE FROM veiculos WHERE id_veiculo = ?', [req.params.id]);
  res.redirect('/veiculo/lista?ok=apagado');
});

// Rotas de agendamentos
APP.get('/agendamento/lista', verificarLogin, async (req, res) => {
  const [dados] = await conn.query(`
    SELECT a.*, a.id_agendamentos AS id_agendamento, a.data_agendamento AS data_hora, v.placa, v.marca, v.modelo, c.nome AS cliente
    FROM agendamentos a
    JOIN veiculos v ON v.id_veiculo = a.id_veiculo
    JOIN cliente c ON c.id_cliente = v.id_cliente
    ORDER BY a.data_agendamento DESC
  `);
  render(req, res, 'agendamentos/lista.ejs', { pagina: 'agendamentos', dados });
});

async function listarVeiculos() {
  const [v] = await conn.query(`
    SELECT v.id_veiculo, v.placa, v.marca, v.modelo, c.nome AS cliente
    FROM veiculos v JOIN cliente c ON c.id_cliente = v.id_cliente
    ORDER BY c.nome, v.modelo
  `);
  return v;
}

APP.get('/agendamento/criar', verificarLogin, async (req, res) => {
  render(req, res, 'agendamentos/criar.ejs', {
    pagina: 'agendamentos', veiculos: await listarVeiculos(), dado: null,
    selecionado: req.query.veiculo || ''
  });
});

APP.post('/agendamento/criar', verificarLogin, async (req, res) => {
  const { id_veiculo, data_hora, servico, observacoes } = req.body;
  await conn.query(
    'INSERT INTO agendamentos (id_veiculo, data_agendamento, servico, observacoes) VALUES (?, ?, ?, ?)',
    [id_veiculo, data_hora, servico, observacoes || null]
  );
  res.redirect('/agendamento/lista?ok=criado');
});

APP.post('/agendamento/status/:id', verificarLogin, async (req, res) => {
  const status = req.body.status;
  if (!STATUS[status]) return res.status(400).json({ erro: 'Status inválido' });
  await conn.query('UPDATE agendamentos SET status = ? WHERE id_agendamentos = ?', [status, req.params.id]);
  res.json({ ok: true, status, rotulo: STATUS[status] });
});

APP.post('/agendamento/apagar/:id', verificarLogin, async (req, res) => {
  await conn.query('DELETE FROM agendamentos WHERE id_agendamentos = ?', [req.params.id]);
  res.redirect('/agendamento/lista?ok=apagado');
});

// Tratamento de erros e inicialização do servidor
APP.use((err, req, res, next) => {
  console.error(err);
  if (req.accepts('html')) {
    return res.status(500).send('Ocorreu um erro inesperado. Verifique se o banco de dados está rodando.');
  }
  res.status(500).json({ erro: 'Erro interno' });
});

APP.listen(3000, () => {
  console.log('Servidor rodando em http://localhost:3000');
});
