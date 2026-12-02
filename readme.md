# Sistema de Gestão para Oficina Mecânica

![Status](https://img.shields.io/badge/status-em%20constru%C3%A7%C3%A3o-yellow)
![Node.js](https://img.shields.io/badge/Node.js-CommonJS-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5.x-000000?logo=express&logoColor=white)
![EJS](https://img.shields.io/badge/EJS-Templates-B4CA65)
![MySQL](https://img.shields.io/badge/MySQL%20%2F%20MariaDB-mysql2-4479A1?logo=mysql&logoColor=white)

Projeto acadêmico em desenvolvimento para o gerenciamento de uma **Oficina Mecânica**, com foco no controle de usuários, clientes, veículos e agendamentos de serviços.

> **Aviso:** Este é um projeto acadêmico em construção. Algumas telas, rotas e arquivos de banco de dados ainda estão sendo organizados ou concluídos ao longo do desenvolvimento.

---

## Índice

- [Status do Projeto](#status-do-projeto)
- [Tecnologias e Bibliotecas](#tecnologias-e-bibliotecas)
- [Estrutura do Projeto](#estrutura-do-projeto)
- [Pré-requisitos](#pré-requisitos)
- [Como Clonar, Instalar e Executar](#como-clonar-instalar-e-executar)
- [Fluxo para Continuar o Desenvolvimento](#fluxo-para-continuar-o-desenvolvimento)
- [Observações de Segurança (Ambiente Acadêmico)](#observações-de-segurança-ambiente-acadêmico)

---

## Status do Projeto

### Já iniciado / presente no repositório
- Estrutura inicial do servidor Express em `app.js` (rodando localmente na porta `3000`).
- Tela de login e alternância para cadastro em `views/login.ejs` (`#form-login`, `#form-cadastro` e `#titulo-form`).
- Folha de estilos em `public/style.css` e estrutura inicial de templates em `views/`.

### Em construção
- Módulo de **Clientes** (`views/clientes/criar.ejs`, `views/clientes/editar.ejs`, `views/clientes/lista.ejs`).
- Módulo de **Veículos** (`views/veiculos/criar.ejs`, `views/veiculos/listar.ejs`).
- Módulo de **Agendamentos** (`views/agendamentos/criar.ejs`, `views/agendamentos/lista.ejs`).
- Rotas completas e integração com o banco de dados em `app.js`.

---

## Tecnologias e Bibliotecas

As dependências e scripts do projeto estão configurados em `package.json`:

| Tecnologia / Pacote | Finalidade Geral | Como é usado neste projeto |
| :--- | :--- | :--- |
| **`express`** | Framework web para Node.js. | Cria o servidor HTTP (na porta `3000`), serve arquivos estáticos de `public/` e gerencia as rotas da aplicação. |
| **`ejs`** | Motor de templates (*Embedded JavaScript*). | Renderiza as views `.ejs` localizadas na pasta `views/` (`login.ejs`, `nome.ejs` e módulos internos). |
| **`mysql2`** | Driver MySQL/MariaDB para Node.js. | Conecta a aplicação ao banco de dados para consultas e persistência de registros. |
| **`express-session`** | Middleware de sessão no Express. | Gerencia a sessão do usuário autenticado na aplicação. |
| **`bcryptjs`** | Hashing de senhas em JavaScript. | Protege e valida senhas de usuários no cadastro e no login. |
| **`nodemon`** | Utilitário de desenvolvimento. | Reinicia o servidor automaticamente ao detectar alterações nos arquivos. |

---

## Estrutura do Projeto

```text
sistema/
├── public/
│   └── style.css               # Folha de estilos servida em /style.css
├── views/
│   ├── agendamentos/
│   │   ├── criar.ejs           # Formulário de agendamento
│   │   └── lista.ejs           # Listagem de agendamentos
│   ├── clientes/
│   │   ├── criar.ejs           # Cadastro de cliente
│   │   ├── editar.ejs          # Edição de cliente
│   │   └── lista.ejs           # Listagem de clientes
│   ├── veiculos/
│   │   ├── criar.ejs           # Cadastro de veículo
│   │   └── listar.ejs          # Listagem de veículos
│   ├── login.ejs               # Tela de login e cadastro de usuário
│   └── nome.ejs                # View auxiliar do projeto
├── .gitignore                  # Ignora node_modules/ e arquivos sensíveis
├── app.js                      # Arquivo principal da aplicação Express
├── package.json                # Dependências e scripts npm
├── package-lock.json           # Versões exatas das dependências instaladas
└── README.md                   # Documentação do projeto