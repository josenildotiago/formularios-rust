# Formulários

Sistema para criar pesquisas e formulários dinâmicos. No painel administrativo você monta o formulário, e os formulários publicados aparecem na página inicial para as pessoas responderem.

## Funcionalidades

- **Construtor de formulários.** Tipos de pergunta:
  - texto curto e texto longo
  - e-mail, número e data
  - múltipla escolha, caixas de seleção e lista suspensa
  - escala de 1 a 5
- **Opções de cada pergunta:** obrigatória, texto de ajuda, texto de exemplo e rótulos da escala.
- **Perguntas dinâmicas:** podem ser editadas, duplicadas e reordenadas (arrastando) mesmo depois de o formulário já ter respostas, sem perder as respostas antigas.
- **Publicação:** rascunho ou publicado, data de encerramento e mensagem personalizada após o envio.
- **Resultados:** resumo por pergunta (porcentagens e média da escala), respostas individuais e exportação em CSV.
- **Painel protegido por login,** com limite de tentativas.

## Tecnologias

- [Laravel for Rust](https://laravel.com/rust) no backend
- Inertia, React, TypeScript e Tailwind CSS no frontend
- SQLite (ou PostgreSQL/MySQL, mudando a feature do `laravel-rust` no `Cargo.toml` e o `.env`)

## Como rodar

Requisitos: Rust, Node.js 22 ou mais novo e o [Laravel CLI](https://laravel.com/rust/docs/installation).

```bash
cp .env.example .env
laravel key:generate
npm install
laravel migrate --seed   # cria as tabelas e o usuário admin@example.com / password
npm run dev              # http://localhost:8000
```

O painel fica em `/admin/forms`. Para criar um administrador com uma senha sua:

```bash
laravel admin:create voce@exemplo.com --name "Seu nome" --super
```

Troque ou remova o usuário de exemplo antes de colocar o sistema em produção.

## Testes

```bash
cargo test
npm run types:check && npm run check
```
