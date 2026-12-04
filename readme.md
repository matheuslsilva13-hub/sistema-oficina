# AutoGest — Sistema Web para Oficina Mecânica

Aplicação web em **Node.js**, **Express** e **EJS** voltada ao gerenciamento operacional de uma oficina mecânica, centralizando o acesso ao sistema, o cadastro de clientes e veículos e o controle de agendamentos de serviços.

> **Aviso:** Este é um projeto acadêmico em construção. Algumas telas e rotas ainda estão sendo implementadas ao longo do desenvolvimento.

## Sumário

- [Sobre o Projeto](#sobre-o-projeto)
- [Módulos e Telas](#módulos-e-telas)
- [Stack e Pacotes](#stack-e-pacotes)
- [Mapa de Diretórios](#mapa-de-diretórios)
- [Instalação e Execução Local](#instalação-e-execução-local)
- [Boas Práticas e Manutenção](#boas-práticas-e-manutenção)


## Sobre o Projeto

O sistema foi concebido para organizar o atendimento diário da oficina em áreas bem definidas, separando a camada de rotas e servidor (`app.js`), os templates dinâmicos (`views/`) e os arquivos estáticos (`public/`).

- **Interface de acesso:** Tela de entrada (`views/login.ejs`) com alternância entre formulário de login e criação de conta, estilizada com tema escuro em `public/style.css`.
- **Evolução modular:** As telas de clientes, veículos e agendamentos já possuem arquivos de visão preparados para receber as rotas e regras de negócio correspondentes.
- **Persistência e sessão:** Base preparado para trabalhar com banco relacional (`mysql2`), sessões HTTP (`express-session`) e senhas tratadas com `bcryptjs`.

## Módulos e Telas

| Módulo | Rotas | O que faz |
| :--- | :--- | :--- |
| **Login / Cadastro** | `/login`, `/cadastrar` | Acesso ao sistema; senhas com bcrypt (contas antigas são migradas no primeiro login). |
| **Painel** | `/` | Cards com totais, próximos serviços e atalhos. |
| **Clientes** | `/cliente/lista`, `/criar`, `/editar/:id` | CRUD com CPF criptografado, busca instantânea, vista em cards ou tabela. |
| **Veículos** | `/veiculo/lista`, `/criar`, `/editar/:id` | CRUD ligado ao cliente, com placa e busca. |
| **Agendamentos** | `/agendamento/lista`, `/criar` | Serviços por veículo; status alterado na hora (Agendado, Em andamento, Concluído, Cancelado). |

Interações: busca instantânea, ordenação por coluna, filtros por status, confirmação de exclusão em modal, avisos (toast) e máscaras de CPF, telefone e placa.

## Instalação e Execução Local

1. Instale as dependências: `npm install`
2. Banco novo: importe `database/schema.sql`. Banco já existente: rode `database/migracao.sql`.
3. (Opcional) Configure por variáveis de ambiente: `DB_HOST`, `DB_USER`, `DB_PASS`, `DB_NAME`, `SESSION_SECRET`.
4. Inicie: `npm start` (ou `npm run dev`) e abra http://localhost:3000

## Mapa de Diretórios

```text
database/schema.sql      # tabelas do banco
public/style.css         # estilos
public/app.js            # interações do front-end
views/partials/          # layout (menu lateral) e formulário de cliente
views/                   # telas EJS
app.js                   # servidor e rotas
```
