# 🐾 AdotaPet

## Descrição
O AdotaPet é uma aplicação web para cadastrar animais disponíveis para adoção.
O usuário cria uma conta, faz login e gerencia os seus pets (cadastrar, listar, editar e excluir).
Ao informar o CEP, a cidade do pet é preenchida automaticamente pela API pública **ViaCEP**.

**Problema resolvido:** protetores independentes e pequenas ONGs costumam controlar os animais para adoção em cadernos ou planilhas soltas. O AdotaPet centraliza esse cadastro num lugar simples e acessível pela web.

## Tecnologias utilizadas
| Parte | Tecnologia |
|---|---|
| Frontend | React + Vite |
| Backend | Node.js + Express (API REST) |
| Banco de dados | PostgreSQL (hospedado no Supabase) |
| Autenticação | JWT + senha criptografada com bcrypt |
| API externa | ViaCEP (https://viacep.com.br) |
| Deploy | Vercel (frontend) e Render (backend) |

## Rotas da API
| Método | Rota | Descrição | Precisa de login? |
|---|---|---|---|
| POST | `/auth/cadastro` | Cria usuário | Não |
| POST | `/auth/login` | Faz login e devolve o token | Não |
| GET | `/pets` | Lista os pets do usuário | Sim |
| POST | `/pets` | Cadastra pet | Sim |
| PUT | `/pets/:id` | Altera pet | Sim |
| DELETE | `/pets/:id` | Exclui pet | Sim |

## Como executar localmente

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env   # coloque a DATABASE_URL do Supabase e um JWT_SECRET
npm start              # API em http://localhost:3000
```
As tabelas são criadas automaticamente na primeira execução.

### 2. Frontend
```bash
cd frontend
npm install
npm run dev            # abre em http://localhost:5173
```

## Links publicados
- Frontend: https://SEU-PROJETO.vercel.app
- Backend: https://SEU-PROJETO.onrender.com

## Integrante
- Eduarda Tóppor (projeto individual)
