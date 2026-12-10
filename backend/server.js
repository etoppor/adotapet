// AdotaPet - Backend (API REST)
// Tudo em um arquivo só para ficar fácil de explicar.

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Pool } = require('pg');

const app = express();
app.use(cors());          // permite o front (outro domínio) chamar a API
app.use(express.json());  // lê o corpo das requisições em JSON

// ---------- 1. BANCO DE DADOS ----------
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DB_SSL === 'false' ? false : { rejectUnauthorized: false },
});

// Cria as tabelas automaticamente ao iniciar (se ainda não existirem)
async function criarTabelas() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id SERIAL PRIMARY KEY,
      nome TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      senha TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS pets (
      id SERIAL PRIMARY KEY,
      nome TEXT NOT NULL,
      especie TEXT NOT NULL,
      idade INTEGER,
      cep TEXT,
      cidade TEXT,
      usuario_id INTEGER REFERENCES usuarios(id) ON DELETE CASCADE
    );
  `);
}

// ---------- 2. AUTENTICAÇÃO ----------
const SEGREDO = process.env.JWT_SECRET || 'segredo-dev';

// Cadastro de usuário
app.post('/auth/cadastro', async (req, res) => {
  const { nome, email, senha } = req.body;
  if (!nome || !email || !senha) return res.status(400).json({ erro: 'Preencha todos os campos' });

  const hash = await bcrypt.hash(senha, 10); // nunca salvamos a senha pura
  try {
    await pool.query('INSERT INTO usuarios (nome, email, senha) VALUES ($1, $2, $3)', [nome, email, hash]);
    res.status(201).json({ mensagem: 'Usuário criado' });
  } catch {
    res.status(400).json({ erro: 'E-mail já cadastrado' });
  }
});

// Login: confere a senha e devolve um token JWT
app.post('/auth/login', async (req, res) => {
  const { email, senha } = req.body;
  const { rows } = await pool.query('SELECT * FROM usuarios WHERE email = $1', [email]);
  const usuario = rows[0];

  if (!usuario || !(await bcrypt.compare(senha || '', usuario.senha))) {
    return res.status(401).json({ erro: 'E-mail ou senha inválidos' });
  }
  const token = jwt.sign({ id: usuario.id }, SEGREDO, { expiresIn: '1d' });
  res.json({ token, nome: usuario.nome });
});

// Middleware: só deixa passar quem mandou um token válido
function autenticar(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  try {
    req.usuarioId = jwt.verify(token, SEGREDO).id;
    next();
  } catch {
    res.status(401).json({ erro: 'Faça login' });
  }
}

// ---------- 3. CRUD DE PETS (rotas protegidas) ----------

// Consultar (READ)
app.get('/pets', autenticar, async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM pets WHERE usuario_id = $1 ORDER BY id', [req.usuarioId]);
  res.json(rows);
});

// Cadastrar (CREATE)
app.post('/pets', autenticar, async (req, res) => {
  const { nome, especie, idade, cep, cidade } = req.body;
  const { rows } = await pool.query(
    'INSERT INTO pets (nome, especie, idade, cep, cidade, usuario_id) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',
    [nome, especie, idade || null, cep, cidade, req.usuarioId]
  );
  res.status(201).json(rows[0]);
});

// Alterar (UPDATE)
app.put('/pets/:id', autenticar, async (req, res) => {
  const { nome, especie, idade, cep, cidade } = req.body;
  const { rows } = await pool.query(
    'UPDATE pets SET nome=$1, especie=$2, idade=$3, cep=$4, cidade=$5 WHERE id=$6 AND usuario_id=$7 RETURNING *',
    [nome, especie, idade || null, cep, cidade, req.params.id, req.usuarioId]
  );
  if (!rows[0]) return res.status(404).json({ erro: 'Pet não encontrado' });
  res.json(rows[0]);
});

// Excluir (DELETE)
app.delete('/pets/:id', autenticar, async (req, res) => {
  await pool.query('DELETE FROM pets WHERE id=$1 AND usuario_id=$2', [req.params.id, req.usuarioId]);
  res.status(204).end();
});

app.get('/', (req, res) => res.send('API AdotaPet funcionando 🐾'));

// ---------- 4. INICIA O SERVIDOR ----------
const PORTA = process.env.PORT || 3000;
criarTabelas().then(() => {
  app.listen(PORTA, () => console.log(`API rodando na porta ${PORTA}`));
});
