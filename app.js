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

function verificarLogin(req, res, next) {
  if (!req.session.usuario) {
    return res.redirect('/login');
  }
  next();
}

APP.get('/login', (req, res) => {
  res.render('login.ejs', {
    erro: null,
    sucesso: null,
    modoCadastro: true
  });
});

APP.post('/login', async (req, res) => {
  const email = (req.body.email || '').trim();
  const senha = req.body.senha || '';

  const [rows] = await conn.query(
    'SELECT * FROM usuarios WHERE email = ?',
    [email]
  );

  if (rows.length === 0) {
    return res.render('login.ejs', {
      erro: 'E-mail ou senha inválidos.',
      sucesso: null,
      modoCadastro: false
    });
  }

  const usuarioBanco = rows[0];
  const senhaCurta = gerarSenhaCurta(senha);
  const senhaValida =
    usuarioBanco.senha === senhaCurta || usuarioBanco.senha === senha;

  if (!senhaValida) {
    return res.render('login.ejs', {
      erro: 'E-mail ou senha inválidos.',
      sucesso: null,
      modoCadastro: false
    });
  }

  req.session.usuario = {
    id: usuarioBanco.id || 1,
    nome: usuarioBanco.nome
  };
  res.redirect('/');
});

APP.post('/cadastrar', async (req, res) => {
  const nome = (req.body.nome || '').trim();
  const email = (req.body.email || '').trim();
  const senha = req.body.senha || '';

  try {
    const senhaSalva = gerarSenhaCurta(senha);
    await conn.query(
      'INSERT INTO usuarios (nome, email, senha) VALUES (?, ?, ?)',
      [nome, email, senhaSalva]
    );
    res.render('login.ejs', {
      erro: null,
      sucesso: 'Usuário cadastrado com sucesso! Faça login.',
      modoCadastro: false
    });
  } catch (err) {
    console.log('ERRO NO CADASTRO:', err);
    res.render('login.ejs', {
      erro: 'E-mail já cadastrado ou erro ao salvar.',
      sucesso: null,
      modoCadastro: true
    });
  }
});

APP.get('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/login');
  });
});

APP.get('/', verificarLogin, (req, res) => {
  res.render('home.ejs', { usuario: req.session.usuario });
});

APP.get('/cliente/lista', verificarLogin, async (req, res) => {
  const busca = req.query.busca || '';
  const cmd = busca
    ? 'SELECT * FROM cliente WHERE nome LIKE ? OR email LIKE ?'
    : 'SELECT * FROM cliente';
  const params = busca ? [`%${busca}%`, `%${busca}%`] : [];
  const [dados] = await conn.query(cmd, params);

  dados.forEach((cliente) => {
    cliente.cpf = descriptografarCPF(cliente.cpf);
  });

  res.render('clientes/lista.ejs', {
    dados,
    busca,
    usuario: req.session.usuario
  });
});

APP.get('/cliente/criar', verificarLogin, (req, res) => {
  res.render('clientes/criar.ejs', { usuario: req.session.usuario });
});

APP.post('/cliente/criar', verificarLogin, async (req, res) => {
  const { nome, cpf, telefone, email } = req.body;
  const cpfCriptografado = criptografarCPF(cpf);
  const cmd = 'INSERT INTO cliente (nome, cpf, telefone, email) VALUES (?, ?, ?, ?)';
  await conn.query(cmd, [nome, cpfCriptografado, telefone, email]);
  res.redirect('/cliente/lista');
});

APP.get('/cliente/editar/:id', verificarLogin, async (req, res) => {
  const id = req.params.id;
  const [rows] = await conn.query('SELECT * FROM cliente WHERE id_cliente = ?', [id]);

  if (rows.length === 0) {
    return res.redirect('/cliente/lista');
  }

  const dado = rows[0];
  dado.cpf = descriptografarCPF(dado.cpf);

  res.render('clientes/editar.ejs', { dado, usuario: req.session.usuario });
});

APP.post('/cliente/editar', verificarLogin, async (req, res) => {
  const { id, nome, cpf, telefone, email } = req.body;
  const cpfCriptografado = criptografarCPF(cpf);

  const cmd = 'UPDATE cliente SET nome = ?, cpf = ?, telefone = ?, email = ? WHERE id_cliente = ?';
  await conn.query(cmd, [nome, cpfCriptografado, telefone, email, id]);

  res.redirect('/cliente/lista');
});

APP.get('/cliente/apagar/:id', verificarLogin, async (req, res) => {
  const id = req.params.id;
  await conn.query('DELETE FROM cliente WHERE id_cliente = ?', [id]);
  res.redirect('/cliente/lista');
});

APP.listen(3000, () => {
  console.log('Servidor rodando em http://localhost:3000');
});