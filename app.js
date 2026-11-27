require('dotenv').config({ path: require('path').join(__dirname, '.env') });

const express = require('express');
const session = require('express-session');
const cors = require('cors');
const bcrypt = require('bcrypt');
const path = require('path');
const db = require('./db');

const app = express();

app.set('trust proxy', 1);

const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/imagem', express.static(path.join(__dirname, 'imagem')));

app.use(session({
 secret: process.env.SESSION_SECRET || 'chave-local-blog-barbie-altere-em-producao',
 resave: false,
 saveUninitialized: false,
 cookie: {
 httpOnly: true,
 sameSite: 'lax',
 secure: process.env.NODE_ENV === 'production',
 maxAge: 1000 * 60 * 60 * 24
 }
}));

app.use((req, res, next) => {
 res.locals.rota = req.path;
 res.locals.usuario = req.session.usuario || null;
 next();
});

function verificarLogin(req, res, next) {
 if (req.session.usuario) return next();
 return res.redirect('/login');
}

function iniciarSessao(req, usuario, res, destino = '/home') {
 req.session.regenerate((erro) => {
 if (erro) {
 console.error('Erro ao criar sessão:', erro);
 return res.status(500).send('Não foi possível iniciar sua sessão.');
 }
 req.session.usuario = usuario;
 req.session.save((erroSalvar) => {
 if (erroSalvar) {
 console.error('Erro ao salvar sessão:', erroSalvar);
 return res.status(500).send('Não foi possível salvar sua sessão.');
 }
 return res.redirect(destino);
 });
 });
}

app.get('/', (req, res) => {
 if (req.session.usuario) return res.redirect('/home');
 res.render('index');
});

app.get('/login', (req, res) => {
 if (req.session.usuario) return res.redirect('/home');
 res.render('login', { erro: null });
});

app.get('/cadastro', (req, res) => {
 if (req.session.usuario) return res.redirect('/home');
 res.render('cadastro', { erro: null });
});

app.get('/home', verificarLogin, (req, res) => res.render('home'));

// Conteúdos informativos escritos diretamente nas páginas EJS.
app.get('/conteudos', verificarLogin, (req, res) => res.render('conteudos'));

app.get('/contato', verificarLogin, (req, res) => {
 res.render('contato', { mensagemSucesso: null, mensagemErro: null });
});

app.post('/contato', verificarLogin, async (req, res) => {
 const nome = req.body.nome?.trim();
 const email = req.body.email?.trim().toLowerCase();
 const assunto = req.body.assunto?.trim();
 const mensagem = req.body.mensagem?.trim();

 if (!nome || !email || !assunto || !mensagem) {
 return res.status(400).render('contato', {
 mensagemSucesso: null,
 mensagemErro: 'Preencha todos os campos.'
 });
 }

 try {
 await db.execute(
 'INSERT INTO mensagens_contato (nome, email, assunto, mensagem) VALUES (?, ?, ?, ?)',
 [nome, email, assunto, mensagem]
 );
 return res.render('contato', {
 mensagemSucesso: 'Mensagem enviada com sucesso!',
 mensagemErro: null
 });
 } catch (erro) {
 console.error('Erro ao salvar mensagem:', erro);
 return res.status(500).render('contato', {
 mensagemSucesso: null,
 mensagemErro: 'Erro ao enviar mensagem. Tente novamente.'
 });
 }
});

async function buscarCategorias() {
 const [categorias] = await db.query(`
 SELECT c.id, c.nome, c.descricao,
 COUNT(DISTINCT mc.midia_id) AS total_midias
 FROM categorias c
 LEFT JOIN midias_categorias mc ON mc.categoria_id = c.id
 GROUP BY c.id, c.nome, c.descricao
 ORDER BY c.nome
 `);
 return categorias;
}

async function buscarMidias(filtro = null, tipoFiltro = null) {
 let where = '';
 const valores = [];
 if (filtro && tipoFiltro === 'categoria') {
 where = 'WHERE EXISTS (SELECT 1 FROM midias_categorias mc2 WHERE mc2.midia_id = m.id AND mc2.categoria_id = ?)';
 valores.push(filtro);
 } else if (filtro && tipoFiltro === 'tag') {
 where = 'WHERE EXISTS (SELECT 1 FROM midias_tags mt2 WHERE mt2.midia_id = m.id AND mt2.tag_id = ?)';
 valores.push(filtro);
 }

 const [midias] = await db.query(`
 SELECT m.id, m.url, m.tipo, m.legenda,
 GROUP_CONCAT(DISTINCT c.nome ORDER BY c.nome SEPARATOR ', ') AS categorias,
 GROUP_CONCAT(DISTINCT t.nome ORDER BY t.nome SEPARATOR ', ') AS tags
 FROM midias m
 LEFT JOIN midias_categorias mc ON mc.midia_id = m.id
 LEFT JOIN categorias c ON c.id = mc.categoria_id
 LEFT JOIN midias_tags mt ON mt.midia_id = m.id
 LEFT JOIN tags t ON t.id = mt.tag_id
 ${where}
 GROUP BY m.id, m.url, m.tipo, m.legenda
 ORDER BY m.id DESC
 `, valores);
 return midias;
}

app.get('/midias', verificarLogin, async (req, res) => {
 try {
 const [conexao] = await db.query(`
 SELECT
 DATABASE() AS banco,
 @@hostname AS servidor,
 @@port AS porta
 `);

 console.log('BANCO UTILIZADO PELO NODE:', conexao);

 const [tabelas] = await db.query(`
 SHOW TABLES LIKE 'midias_categorias'
 `);

 console.log('TABELA ENCONTRADA PELO NODE:', tabelas);

 const [categorias, midias, tags] = await Promise.all([
 buscarCategorias(),
 buscarMidias(),
 db.query('SELECT id, nome FROM tags ORDER BY nome')
 .then(([linhas]) => linhas)
 ]);

 res.render('midias', { midias, categorias, tags });

 } catch (erro) {
 console.error('ERRO COMPLETO DO MOODBOARD:', erro);
 res.status(500).send('Erro ao carregar o moodboard: ' + erro.message);
 }
});

app.get('/categorias', verificarLogin, async (req, res) => {
 try {
 const categorias = await buscarCategorias();
 res.render('categoria', { categorias, categoriaSelecionada: null, midias: [] });
 } catch (erro) {
 console.error('Erro ao buscar categorias:', erro);
 res.status(500).send('Erro ao carregar categorias.');
 }
});

app.get('/categoria', verificarLogin, (req, res) => res.redirect('/categorias'));

app.get('/categoria/:id', verificarLogin, async (req, res) => {
 const id = Number(req.params.id);
 if (!Number.isInteger(id) || id <= 0) return res.status(400).send('Categoria inválida.');

 try {
 const categorias = await buscarCategorias();
 const categoriaSelecionada = categorias.find((categoria) => Number(categoria.id) === id);
 if (!categoriaSelecionada) return res.status(404).send('Categoria não encontrada.');
 const midias = await buscarMidias(id, 'categoria');
 res.render('categoria', { categorias, categoriaSelecionada, midias });
 } catch (erro) {
 console.error('ERRO AO CARREGAR CATEGORIA:', erro);
 res.status(500).send('Erro ao carregar a categoria.');
 }
});

app.get('/tag/:id', verificarLogin, async (req, res) => {
 const id = Number(req.params.id);
 if (!Number.isInteger(id) || id <= 0) return res.status(400).send('Tag inválida.');

 try {
 const [tags] = await db.query('SELECT id, nome FROM tags WHERE id = ?', [id]);
 if (!tags.length) return res.status(404).send('Tag não encontrada.');
 const midias = await buscarMidias(id, 'tag');
 res.render('tag', { tagSelecionada: tags[0], midias });
 } catch (erro) {
 console.error('Erro ao filtrar tag:', erro);
 res.status(500).send('Erro ao carregar a tag.');
 }
});

app.post('/cadastro', async (req, res) => {
 const nome = req.body.nome?.trim();
 const email = req.body.email?.trim().toLowerCase();
 const senha = req.body.senha;

 if (!nome || !email || !senha) {
 return res.status(400).render('cadastro', { erro: 'Preencha todos os campos.' });
 }
 if (senha.length < 6) {
 return res.status(400).render('cadastro', { erro: 'A senha deve ter pelo menos 6 caracteres.' });
 }

 try {
 const [existentes] = await db.query('SELECT id FROM login WHERE email = ?', [email]);
 if (existentes.length) {
 return res.status(409).render('cadastro', { erro: 'Este e-mail já está cadastrado.' });
 }
 const senhaHash = await bcrypt.hash(senha, 10);
 const [resultado] = await db.query(
 'INSERT INTO login (nome, email, senha) VALUES (?, ?, ?)',
 [nome, email, senhaHash]
 );
 return iniciarSessao(req, {
 id: resultado.insertId,
 nome,
 email
 }, res);
 } catch (erro) {
 console.error('Erro completo no cadastro:', erro);
 return res.status(500).render('cadastro', { erro: 'Não foi possível realizar o cadastro.' });
 }
});

app.post('/login', async (req, res) => {
 const email = req.body.email?.trim().toLowerCase();
 const senha = req.body.senha;
 if (!email || !senha) {
 return res.status(400).render('login', { erro: 'Preencha o e-mail e a senha.' });
 }

 try {
 const [usuarios] = await db.query('SELECT id, nome, email, senha FROM login WHERE email = ?', [email]);
 if (!usuarios.length) {
 return res.status(401).render('login', { erro: 'E-mail ou senha incorretos.' });
 }
 const usuario = usuarios[0];
 const senhaValida = await bcrypt.compare(senha, usuario.senha);
 if (!senhaValida) {
 return res.status(401).render('login', { erro: 'E-mail ou senha incorretos.' });
 }
 return iniciarSessao(req, {
 id: usuario.id,
 nome: usuario.nome,
 email: usuario.email
 }, res);
 } catch (erro) {
 console.error('Erro no login:', erro);
 return res.status(500).render('login', { erro: 'Erro interno ao realizar login.' });
 }
});

app.get('/logout', (req, res) => {
 req.session.destroy((erro) => {
 if (erro) {
 console.error('Erro ao encerrar sessão:', erro);
 return res.status(500).send('Erro ao sair da conta.');
 }
 res.clearCookie('connect.sid');
 return res.redirect('/');
 });
});

app.get('/denuncias', verificarLogin, (req, res) => {
 res.render('denuncias', { mensagem: null, erro: null });
});

app.post('/denuncias', verificarLogin, async (req, res) => {
 const motivo = req.body.motivo?.trim();
 if (!motivo) {
 return res.status(400).render('denuncias', { mensagem: null, erro: 'Descreva o motivo da denúncia.' });
 }
 try {
 await db.query(
 "INSERT INTO denuncias (login_id, motivo, status, data_denuncia) VALUES (?, ?, 'pendente', NOW())",
 [req.session.usuario.id, motivo]
 );
 return res.render('denuncias', { mensagem: 'Denúncia enviada com sucesso!', erro: null });
 } catch (erro) {
 console.error('Erro ao enviar denúncia:', erro);
 return res.status(500).render('denuncias', { mensagem: null, erro: 'Não foi possível enviar a denúncia.' });
 }
});

app.listen(PORT, () => {
 console.log(`Servidor rodando em http://localhost:${PORT}`);
});
