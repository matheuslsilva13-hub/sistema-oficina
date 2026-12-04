const express = require('express');
const mysql = require('mysql2/promise');
const session = require('express-session');
const crypto = require('crypto');

const conn = mysql.createPool({
  database: 'oficina_db',
  user: 'root',
  password: '',
  host: 'localhost'
});

const APP = express();
APP.use(express.static('public'));
APP.use(express.json());
APP.use(express.urlencoded({ extended: true }));
APP.set('view engine', 'ejs');
APP.set('views', './views');

APP.use(session({
  secret: 'chave_secreta_oficina_2026',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 30 * 60 * 1000 }
}));

const STATUS = {
  agendado: 'Agendado',
  em_andamento: 'Em andamento',
  concluido: 'Concluído',
  cancelado: 'Cancelado'
};
APP.locals.STATUS = STATUS;

// Criptografia do CPF
const ALGORITHM = 'aes-256-cbc';
const CHAVE = crypto.scryptSync('chave_secreta_oficina_2026', 'salt', 32);

function gerarSenhaCurta(senha) {
  return crypto
    .createHmac('sha256', 'chave_secreta_oficina_2026')
    .update(senha)
    .digest('hex')
    .slice(0, 10);
}

function criptografarCPF(cpf) {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, CHAVE, iv);
  let encrypted = cipher.update(cpf, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
}

function descriptografarCPF(encryptedCPF) {
  if (!encryptedCPF || !encryptedCPF.includes(':')) {
    return encryptedCPF;
  }
  const [ivHex, encrypted] = encryptedCPF.split(':');
  const iv = Buffer.from(ivHex, 'hex');
  const decipher = crypto.createDecipheriv(ALGORITHM, CHAVE, iv);
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

// Proteção de rotas
function verificarLogin(req, res, next) {
  if (!req.session.usuario) {
    return res.redirect('/login');
  }
  next();
}

// Rotas de login e cadastro de usuário
APP.get('/login', (req, res) => {
  res.render('login.ejs', { erro: null, sucesso: null, modoCadastro: false });
});

APP.post('/login', async (req, res) => {
  const email = (req.body.email || '').trim();
  const senha = req.body.senha || '';

  const [rows] = await conn.query('SELECT * FROM usuarios WHERE email = ?', [email]);

  if (rows.length === 0) {
    return res.render('login.ejs', { erro: 'E-mail ou senha inválidos.', sucesso: null, modoCadastro: false });
  }

  const usuarioBanco = rows[0];
  const senhaValida =
    usuarioBanco.senha === gerarSenhaCurta(senha) || usuarioBanco.senha === senha;

  if (!senhaValida) {
    return res.render('login.ejs', { erro: 'E-mail ou senha inválidos.', sucesso: null, modoCadastro: false });
  }

  req.session.usuario = { id: usuarioBanco.id || 1, nome: usuarioBanco.nome };
  res.redirect('/');
});

APP.post('/cadastrar', async (req, res) => {
  const nome = (req.body.nome || '').trim();
  const email = (req.body.email || '').trim();
  const senha = req.body.senha || '';

  try {
    await conn.query(
      'INSERT INTO usuarios (nome, email, senha) VALUES (?, ?, ?)',
      [nome, email, gerarSenhaCurta(senha)]
    );
    res.render('login.ejs', { erro: null, sucesso: 'Usuário cadastrado com sucesso! Faça login.', modoCadastro: false });
  } catch (err) {
    console.log('ERRO NO CADASTRO:', err);
    res.render('login.ejs', { erro: 'E-mail já cadastrado ou erro ao salvar.', sucesso: null, modoCadastro: true });
  }
});

APP.get('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/login');
  });
});

// Rota do painel inicial
APP.get('/', verificarLogin, async (req, res) => {
  const [[tot]] = await conn.query(`
    SELECT
      (SELECT COUNT(*) FROM cliente) AS clientes,
      (SELECT COUNT(*) FROM veiculos) AS veiculos,
      (SELECT COUNT(*) FROM agendamentos WHERE status = 'em_andamento') AS andamento,
      (SELECT COUNT(*) FROM agendamentos WHERE status = 'concluido') AS concluidos,
      (SELECT COUNT(*) FROM agendamentos WHERE DATE(data_agendamento) = CURDATE()
         AND status IN ('agendado','em_andamento')) AS hoje
  `);

  const [proximos] = await conn.query(`
    SELECT a.data_agendamento, a.servico, a.status, v.placa, v.modelo, c.nome AS cliente
    FROM agendamentos a
    JOIN veiculos v ON v.id_veiculo = a.id_veiculo
    JOIN cliente c ON c.id_cliente = v.id_cliente
    WHERE a.status IN ('agendado','em_andamento')
    ORDER BY a.data_agendamento ASC
    LIMIT 6
  `);

  res.render('home.ejs', { usuario: req.session.usuario, tot, proximos });
});

// Rotas de clientes
APP.get('/cliente/lista', verificarLogin, async (req, res) => {
  const busca = req.query.busca || '';
  const cmd = busca
    ? 'SELECT * FROM cliente WHERE nome LIKE ? OR email LIKE ?'
    : 'SELECT * FROM cliente';
  const params = busca ? [`%${busca}%`, `%${busca}%`] : [];
  const [dados] = await conn.query(cmd, params);

  for (const cliente of dados) {
    cliente.cpf = descriptografarCPF(cliente.cpf);
    const [[v]] = await conn.query('SELECT COUNT(*) AS total FROM veiculos WHERE id_cliente = ?', [cliente.id_cliente]);
    cliente.qtd_veiculos = v.total;
  }

  res.render('clientes/lista.ejs', { dados, busca, usuario: req.session.usuario });
});

APP.get('/cliente/criar', verificarLogin, (req, res) => {
  res.render('clientes/criar.ejs', { usuario: req.session.usuario });
});

APP.post('/cliente/criar', verificarLogin, async (req, res) => {
  const { nome, cpf, telefone, email } = req.body;
  const cmd = 'INSERT INTO cliente (nome, cpf, telefone, email) VALUES (?, ?, ?, ?)';
  await conn.query(cmd, [nome, criptografarCPF(cpf), telefone, email]);
  res.redirect('/cliente/lista?ok=criado');
});

APP.get('/cliente/editar/:id', verificarLogin, async (req, res) => {
  const [rows] = await conn.query('SELECT * FROM cliente WHERE id_cliente = ?', [req.params.id]);

  if (rows.length === 0) {
    return res.redirect('/cliente/lista');
  }

  const dado = rows[0];
  dado.cpf = descriptografarCPF(dado.cpf);
  res.render('clientes/editar.ejs', { dado, usuario: req.session.usuario });
});

APP.post('/cliente/editar', verificarLogin, async (req, res) => {
  const { id, nome, cpf, telefone, email } = req.body;
  const cmd = 'UPDATE cliente SET nome = ?, cpf = ?, telefone = ?, email = ? WHERE id_cliente = ?';
  await conn.query(cmd, [nome, criptografarCPF(cpf), telefone, email, id]);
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
  const busca = req.query.busca || '';
  const cmd = `
    SELECT v.*, c.nome AS cliente,
      (SELECT COUNT(*) FROM agendamentos a WHERE a.id_veiculo = v.id_veiculo) AS qtd_servicos
    FROM veiculos v
    JOIN cliente c ON c.id_cliente = v.id_cliente
    ${busca ? 'WHERE v.placa LIKE ? OR v.modelo LIKE ? OR v.marca LIKE ? OR c.nome LIKE ?' : ''}
    ORDER BY v.marca, v.modelo`;
  const params = busca ? [`%${busca}%`, `%${busca}%`, `%${busca}%`, `%${busca}%`] : [];
  const [dados] = await conn.query(cmd, params);
  res.render('veiculos/listar.ejs', { dados, busca, usuario: req.session.usuario });
});

APP.get('/veiculo/criar', verificarLogin, async (req, res) => {
  const [clientes] = await conn.query('SELECT id_cliente, nome FROM cliente ORDER BY nome');
  res.render('veiculos/criar.ejs', {
    clientes, dado: null, selecionado: req.query.cliente || '', usuario: req.session.usuario
  });
});

APP.post('/veiculo/criar', verificarLogin, async (req, res) => {
  const { id_cliente, placa, marca, modelo, ano, cor } = req.body;
  const cmd = 'INSERT INTO veiculos (id_cliente, placa, marca, modelo, ano, cor) VALUES (?, ?, ?, ?, ?, ?)';
  await conn.query(cmd, [id_cliente, placa, marca, modelo, ano || null, cor || null]);
  res.redirect('/veiculo/lista?ok=criado');
});

APP.get('/veiculo/editar/:id', verificarLogin, async (req, res) => {
  const [rows] = await conn.query('SELECT * FROM veiculos WHERE id_veiculo = ?', [req.params.id]);

  if (rows.length === 0) {
    return res.redirect('/veiculo/lista');
  }

  const [clientes] = await conn.query('SELECT id_cliente, nome FROM cliente ORDER BY nome');
  res.render('veiculos/criar.ejs', {
    clientes, dado: rows[0], selecionado: rows[0].id_cliente, usuario: req.session.usuario
  });
});

APP.post('/veiculo/editar', verificarLogin, async (req, res) => {
  const { id, id_cliente, placa, marca, modelo, ano, cor } = req.body;
  const cmd = 'UPDATE veiculos SET id_cliente = ?, placa = ?, marca = ?, modelo = ?, ano = ?, cor = ? WHERE id_veiculo = ?';
  await conn.query(cmd, [id_cliente, placa, marca, modelo, ano || null, cor || null, id]);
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
    SELECT a.*, v.placa, v.marca, v.modelo, c.nome AS cliente
    FROM agendamentos a
    JOIN veiculos v ON v.id_veiculo = a.id_veiculo
    JOIN cliente c ON c.id_cliente = v.id_cliente
    ORDER BY a.data_agendamento DESC
  `);
  res.render('agendamentos/lista.ejs', { dados, usuario: req.session.usuario });
});

APP.get('/agendamento/criar', verificarLogin, async (req, res) => {
  const [veiculos] = await conn.query(`
    SELECT v.id_veiculo, v.placa, v.marca, v.modelo, c.nome AS cliente
    FROM veiculos v JOIN cliente c ON c.id_cliente = v.id_cliente
    ORDER BY c.nome, v.modelo
  `);
  res.render('agendamentos/criar.ejs', {
    veiculos, selecionado: req.query.veiculo || '', usuario: req.session.usuario
  });
});

APP.post('/agendamento/criar', verificarLogin, async (req, res) => {
  const { id_veiculo, data_hora, servico, observacoes } = req.body;
  const cmd = 'INSERT INTO agendamentos (id_veiculo, data_agendamento, servico, observacoes) VALUES (?, ?, ?, ?)';
  await conn.query(cmd, [id_veiculo, data_hora, servico, observacoes || null]);
  res.redirect('/agendamento/lista?ok=criado');
});

APP.post('/agendamento/status/:id', verificarLogin, async (req, res) => {
  const status = req.body.status;
  if (!STATUS[status]) {
    return res.status(400).json({ erro: 'Status inválido' });
  }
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
  res.status(500).send('Ocorreu um erro inesperado: ' + err.message);
});

APP.listen(3000, () => {
  console.log('Servidor rodando em http://localhost:3000');
});
