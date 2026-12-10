import { useState, useEffect } from 'react';

// Endereço da API (no deploy, vem da variável VITE_API_URL)
const API = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const petVazio = { nome: '', especie: '', idade: '', cep: '', cidade: '' };

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [nomeUsuario, setNomeUsuario] = useState(localStorage.getItem('nome'));

  // ---------- TELA DE LOGIN / CADASTRO ----------
  const [modoCadastro, setModoCadastro] = useState(false);
  const [auth, setAuth] = useState({ nome: '', email: '', senha: '' });

  async function enviarAuth(e) {
    e.preventDefault();
    const rota = modoCadastro ? '/auth/cadastro' : '/auth/login';
    const resp = await fetch(API + rota, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(auth),
    });
    const dados = await resp.json();
    if (!resp.ok) return alert(dados.erro);

    if (modoCadastro) {
      alert('Conta criada! Agora faça login.');
      setModoCadastro(false);
    } else {
      localStorage.setItem('token', dados.token);
      localStorage.setItem('nome', dados.nome);
      setToken(dados.token);
      setNomeUsuario(dados.nome);
    }
  }

  function sair() {
    localStorage.clear();
    setToken(null);
  }

  // ---------- CRUD DE PETS ----------
  const [pets, setPets] = useState([]);
  const [form, setForm] = useState(petVazio);
  const [editandoId, setEditandoId] = useState(null);

  // Função auxiliar: chama a API já mandando o token
  function chamarApi(rota, metodo = 'GET', corpo) {
    return fetch(API + rota, {
      method: metodo,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
  }

  async function carregarPets() {
    const resp = await chamarApi('/pets');
    if (resp.status === 401) return sair();
    setPets(await resp.json());
  }

  useEffect(() => {
    if (token) carregarPets();
  }, [token]);

  async function salvarPet(e) {
    e.preventDefault();
    if (editandoId) await chamarApi('/pets/' + editandoId, 'PUT', form);
    else await chamarApi('/pets', 'POST', form);
    setForm(petVazio);
    setEditandoId(null);
    carregarPets();
  }

  function editar(pet) {
    setForm({ ...pet, idade: pet.idade ?? '' });
    setEditandoId(pet.id);
  }

  async function excluir(id) {
    if (!confirm('Excluir este pet?')) return;
    await chamarApi('/pets/' + id, 'DELETE');
    carregarPets();
  }

  // ---------- API EXTERNA: ViaCEP ----------
  async function buscarCep() {
    const cep = form.cep.replace(/\D/g, '');
    if (cep.length !== 8) return alert('CEP deve ter 8 números');
    const resp = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
    const dados = await resp.json();
    if (dados.erro) return alert('CEP não encontrado');
    const bairro = dados.bairro ? `${dados.bairro}, ` : '';
    setForm({ ...form, cidade: `${bairro}${dados.localidade} - ${dados.uf}` });
  }

  const mudar = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // ---------- TELAS ----------
  if (!token) {
    return (
      <div className="pata">
        <div className="dedos">
          <span></span><span></span><span></span><span></span>
        </div>
        <div className="almofada">
          <img src="/adotapet-logo.gif" alt="AdotaPet" className="gatinho" />
          <form onSubmit={enviarAuth}>
            {modoCadastro && (
              <input placeholder="Nome" value={auth.nome}
                onChange={(e) => setAuth({ ...auth, nome: e.target.value })} />
            )}
            <input placeholder="E-mail" type="email" value={auth.email}
              onChange={(e) => setAuth({ ...auth, email: e.target.value })} />
            <input placeholder="Senha" type="password" value={auth.senha}
              onChange={(e) => setAuth({ ...auth, senha: e.target.value })} />
            <button>{modoCadastro ? 'Criar conta' : 'Entrar'}</button>
          </form>
          <p className="link" onClick={() => setModoCadastro(!modoCadastro)}>
            {modoCadastro ? 'Já tenho conta' : 'Criar uma conta'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="caixa">
      <img src="/adotapet-logo.gif" alt="AdotaPet" className="gatinho" />
      <p>Olá, {nomeUsuario}! <button className="sair" onClick={sair}>Sair</button></p>

      <form onSubmit={salvarPet}>
        <h3>{editandoId ? 'Editar pet' : 'Cadastrar pet'}</h3>
        <input name="nome" placeholder="Nome do pet" value={form.nome} onChange={mudar} required />
        <input name="especie" placeholder="Espécie (Canina, Felina...)" value={form.especie} onChange={mudar} required />
        <input name="idade" type="number" placeholder="Idade" value={form.idade} onChange={mudar} />
        <div className="linha">
          <input name="cep" placeholder="CEP" value={form.cep} onChange={mudar} />
          <button type="button" onClick={buscarCep}>Buscar CEP</button>
        </div>
        <input name="cidade" placeholder="Cidade (preenchida pelo CEP)" value={form.cidade} onChange={mudar} />
        <button>{editandoId ? 'Salvar alterações' : 'Cadastrar'}</button>
      </form>

      <h3>Meus pets</h3>
      {pets.length === 0 && <p>Nenhum pet cadastrado.</p>}
      {pets.map((pet) => (
        <div key={pet.id} className="pet">
          <span><b>{pet.nome}</b> — {pet.especie}, {pet.idade ?? '?'} ano(s) — {pet.cidade}</span>
          <span>
            <button onClick={() => editar(pet)}>Editar</button>
            <button onClick={() => excluir(pet.id)}>Excluir</button>
          </span>
        </div>
      ))}
    </div>
  );
}