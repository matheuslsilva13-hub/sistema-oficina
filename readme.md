# AutoGest — Sistema Web para Oficina Mecânica

Aplicação web em **Node.js**, **Express** e **EJS** voltada ao gerenciamento operacional de uma oficina mecânica, centralizando o acesso ao sistema, o cadastro de clientes e veículos e o controle de agendamentos de serviços.

## Sumário

- [Sobre o Projeto](#sobre-o-projeto)
- [Módulos e Telas](#módulos-e-telas)
- [Stack e Pacotes](#stack-e-pacotes)
- [Mapa de Diretórios](#mapa-de-diretórios)
- [Instalação e Execução Local](#instalação-e-execução-local)
- [Boas Práticas e Manutenção](#boas-práticas-e-manutenção)

- > **Aviso:** Este é um projeto acadêmico em construção. Algumas telas e rotas ainda estão sendo implementadas ao longo do desenvolvimento.

## Sobre o Projeto

O sistema foi concebido para organizar o atendimento diário da oficina em áreas bem definidas, separando a camada de rotas e servidor (`app.js`), os templates dinâmicos (`views/`) e os arquivos estáticos (`public/`).

- **Interface de acesso:** Tela de entrada (`views/login.ejs`) com alternância entre formulário de login e criação de conta, estilizada com tema escuro em `public/style.css`.
- **Evolução modular:** As telas de clientes, veículos e agendamentos já possuem arquivos de visão preparados para receber as rotas e regras de negócio correspondentes.
- **Persistência e sessão:** Base preparado para trabalhar com banco relacional (`mysql2`), sessões HTTP (`express-session`) e senhas tratadas com `bcryptjs`.

## Módulos e Telas

| Módulo | Arquivos de View | Objetivo na Aplicação |
| :--- | :--- | :--- |
| **Autenticação e Conta** | `views/login.ejs` | Entrada no sistema e alternância para cadastro de novo usuário. |
| **Clientes** | `views/clientes/criar.ejs`, `views/clientes/editar.ejs`, `views/clientes/lista.ejs` | Cadastro, atualização e consulta da base de clientes. |
| **Veículos** | `views/veiculos/criar.ejs`, `views/veiculos/listar.ejs` | Registro e listagem dos veículos atendidos pela oficina. |
| **Agendamentos** | `views/agendamentos/criar.ejs`, `views/agendamentos/lista.ejs` | Marcação e acompanhamento de serviços agendados. |
| **Auxiliares** | `views/nome.ejs` | Template complementar dentro do diretório `views/`. |

## Stack e Pacotes

As dependências declaradas no `package.json` suportam a operação e o desenvolvimento do projeto:

- **`express`** — Configuração do servidor HTTP, middlewares, arquivos estáticos (`public/`) e rotas.
- **`ejs`** — Renderização de páginas dinâmicas a partir dos arquivos em `views/`.
- **`mysql2`** — Comunicação com o banco de dados MySQL/MariaDB.
- **`express-session`** — Controle de sessão do usuário durante o uso do sistema.
- **`bcryptjs`** — Hash e conferência de senhas de acesso.
- **`nodemon`** — Reinicialização automática do servidor durante alterações no código em desenvolvimento.

## Mapa de Diretórios

```text
sistema/
├── public/
│   └── style.css               # Estilos da interface (servido em /style.css)
├── views/
│   ├── agendamentos/
│   │   ├── criar.ejs
│   │   └── lista.ejs
│   ├── clientes/
│   │   ├── criar.ejs
│   │   ├── editar.ejs
│   │   └── lista.ejs
│   ├── veiculos/
│   │   ├── criar.ejs
│   │   └── listar.ejs
│   ├── login.ejs
│   └── nome.ejs
├── .gitignore
├── app.js
├── package.json
├── package-lock.json
└── readme.md
