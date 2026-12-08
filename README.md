# Flashcards AI

Envie um PDF e a IA (Claude) extrai os conceitos-chave e gera um baralho de
flashcards pronto para estudo.

- **Backend:** Node.js + TypeScript, Express, Prisma (SQLite), autenticação
  JWT, geração de flashcards via [Claude](https://www.anthropic.com/) (`@langchain/anthropic`).
- **Frontend:** React 18 + Vite + Tailwind CSS.

## Pré-requisitos

- [Node.js](https://nodejs.org/) 20 ou superior
- Uma chave de API da Anthropic — crie em [console.anthropic.com](https://console.anthropic.com)
  (Settings → API Keys). **Importante:** a chave precisa estar vinculada a um
  workspace específico, senão a API retorna erro pedindo o header de workspace.

## 1. Clonar o projeto

```bash
git clone <url-do-repositorio>
cd flashcards-ai
```

## 2. Configurar e rodar o backend

```bash
cd backend
npm install
```

Copie o `.env.example` para `.env` e preencha sua chave da Anthropic:

```bash
cp .env.example .env
```

```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="troque-por-uma-string-aleatoria-longa"
ANTHROPIC_API_KEY="sua-chave-aqui"
```

Crie o banco de dados (aplica as migrations do Prisma):

```bash
npx prisma generate
npx prisma migrate deploy
```

Suba o servidor:

```bash
npm run dev
```

O backend fica disponível em `http://localhost:3333`. Teste com:

```bash
curl http://localhost:3333/health
```

## 3. Configurar e rodar o frontend

Em outro terminal:

```bash
cd frontend
npm install
```

Copie o `.env.example` — o valor padrão já aponta para o backend local:

```bash
cp .env.example .env
```

Suba o frontend:

```bash
npm run dev
```

Acesse `http://localhost:5173`, crie uma conta e envie um PDF.

## Estrutura do projeto

```
frontend/src/
  pages/        Páginas associadas às rotas
  components/   Componentes organizados por função
  contexts/     Estado compartilhado, como autenticação
  lib/          Cliente HTTP da API
  types/        Tipos compartilhados
backend/
  prisma/       Schema e migrações do banco
  src/
    index.ts    Inicialização do servidor
    app.ts      Configuração do Express
    routes/     Endpoints e composição de middlewares
    controllers/ Tratamento das requisições e respostas
    services/   Extração de PDF e geração de flashcards
    middleware/ Autenticação das requisições
    schemas/    Validação dos flashcards
    lib/        Clientes do Prisma e do Claude
    scripts/    Utilitários de desenvolvimento
```

## Scripts úteis

| Local      | Comando              | O que faz                              |
| ---------- | -------------------- | --------------------------------------- |
| `backend`  | `npm run dev`         | Sobe a API com hot-reload (nodemon)     |
| `frontend` | `npm run dev`         | Sobe o app em modo desenvolvimento      |
| `frontend` | `npm run build`       | Type-check + build de produção          |
| `backend`  | `npx prisma studio`   | Interface visual para ver o banco SQLite |

## Variáveis de ambiente

**`backend/.env`**

| Variável            | Obrigatória | Descrição                                                   |
| ------------------- | ----------- | ------------------------------------------------------------ |
| `DATABASE_URL`      | Sim         | Caminho do banco SQLite (padrão `file:./dev.db`)              |
| `JWT_SECRET`        | Sim         | String secreta usada para assinar os tokens de login          |
| `ANTHROPIC_API_KEY` | Sim         | Chave da API da Anthropic (Claude), vinculada a um workspace  |
| `CLAUDE_MODEL`      | Não         | Sobrescreve o modelo padrão (`claude-sonnet-5`)                |

**`frontend/.env`**

| Variável        | Obrigatória | Descrição                          |
| --------------- | ----------- | ------------------------------------ |
| `VITE_API_URL`  | Sim         | URL do backend (padrão `http://localhost:3333`) |

## Limitações conhecidas

- Não há upload de arquivo persistente: o PDF é processado em memória e descartado após gerar o baralho.
- O resumo da rodada fica no frontend. Cada avaliação individual é salva no SQLite, inclusive quando o aluno sai antes de concluir.

## Intervalos de revisão

O horário da avaliação no servidor é a referência para a próxima revisão. **Errei** agenda o cartão para um minuto depois. **Difícil** agenda para 24 horas depois. **Acertei** começa com três dias e dobra o intervalo anterior, com mínimo de três e máximo de 180 dias. Um erro reinicia essa progressão.

Por exemplo, um acerto em 7 de dezembro às 10h agenda o cartão para 10 de dezembro às 10h. Um novo acerto nesse horário agenda 16 de dezembro às 10h. Um erro nessa segunda tentativa agenda 10 de dezembro às 10h01. Corrigir a resposta na mesma rodada recalcula o intervalo a partir da rodada anterior e preserva o horário da primeira avaliação do cartão nessa rodada.
