# Hair Club — Protótipo de Análise Capilar para Salões

Protótipo demonstrável, mobile-first e instalável (PWA) para apresentar a experiência de análise capilar assistida por IA para salões de beleza.

## Rodar localmente

```bash
npm install
npm run dev
```

Abra `http://localhost:3000`.

## Configurar IA (opcional)

Copie `.env.example` para `.env.local` e preencha no servidor (nunca no código nem no repositório):

```env
AI_API_KEY=sua_chave
AI_MODEL=nome_do_modelo
AI_PROVIDER=gemini
```

Sem `AI_API_KEY` ou `AI_MODEL`, o aplicativo entra automaticamente em **modo demonstração** com um relatório realista claramente identificado como exemplo.

## Personalizar para outro salão

Abra a aba **Salão** (`/configuracoes`) para alterar nome, responsável, cores, logo, WhatsApp, serviços, marcas preferidas, rodapé e exibição de preços. As alterações refletem imediatamente em todo o aplicativo e no relatório.

## Deploy na Vercel

1. Conecte o repositório GitHub na Vercel.
2. Framework detectado automaticamente: **Next.js**.
3. (Opcional) Adicione `AI_API_KEY`, `AI_MODEL` e `AI_PROVIDER` em **Settings → Environment Variables**.
4. Clique em **Deploy**.

> **Privacidade e escopo:** este protótipo usa persistência local no navegador (`localStorage`), não armazena fotos por padrão e não realiza diagnóstico médico ou dermatológico.
