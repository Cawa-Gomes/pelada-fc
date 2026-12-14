# Pelada FC ⚽

Aplicativo web mobile-first em tema escuro esportivo para gerenciar seu grupo de futebol: agenda de jogos, confirmação de presença, vaquinha coletiva, controle de pagamentos e perfil de jogadores.

## Funcionalidades

- **Autenticação e Papéis (`Admin` e `Membro`)**
  - Cadastro com nome, e-mail e senha.
  - O primeiro usuário que cria o grupo (padrão `Pelada FC` ou nome personalizado) se torna **Admin**.
  - Novos jogadores entram via **código do grupo** ou **link de convite** (`?convite=CODIGO`) como **Membro**.
  - Acesso rápido ao grupo de demonstração (`PELADA26`) para explorar todos os recursos imediatamente.
- **Perfil do Jogador**
  - Nome, foto de perfil opcional (com recorte quadrado e compressão local) e posição favorita (`Goleiro`, `Zagueiro`, `Lateral`, `Volante`, `Meia`, `Atacante`, `Ponta`).
  - Edição pelo próprio usuário, cópia rápida de código/link de convite e lista do elenco.
- **Módulo 1 — Jogos**
  - Criação de partidas pelo Admin (data, horário, local, valor opcional por jogador e observações) com notificação instantânea no aplicativo para todos os membros.
  - Confirmação de presença **Vou ✅** (com animação de joinha 👍) e **Não vou ❌**.
  - Lista de jogadores confirmados, total confirmado e quem ainda não respondeu.
  - Aba separada **Histórico** para partidas anteriores.
- **Módulo 2 — Vaquinha**
  - Criação de caixinhas com nome, meta em `R$` e descrição opcional.
  - Barra de progresso com valor arrecadado vs. meta e registro manual de contribuições pelo Admin.
  - Selo **Meta atingida ✅** e celebração com confete ao atingir o objetivo.
- **Módulo 3 — Pagamento do Jogo**
  - Lista de jogadores confirmados por jogo com marcação individual **Pago ✅** / **Pendente ⏳** pelo Admin.
  - Status de pagamento do próprio jogador em destaque tanto na aba **Pagamentos** quanto ao abrir um jogo.
  - Resumo `"X de Y jogadores pagaram"`.

## Como executar

```bash
cd pelada-fc
npm install
npm run dev
```

Para gerar o build de produção:

```bash
npm run build
```

## Gerar APK Android na nuvem (GitHub Actions)

O projeto já está configurado com [capacitor.config.json](./capacitor.config.json) e o workflow [.github/workflows/build-apk.yml](./.github/workflows/build-apk.yml).

1. Crie um repositório vazio no GitHub (ex: `pelada-fc`).
2. Na pasta `pelada-fc`, envie o projeto para o GitHub:
   ```powershell
   cd C:\Users\chgomes\Desktop\Python\pelada-fc
   git init -b main
   git add .
   git commit -m "Versao inicial Pelada FC"
   git remote add origin https://github.com/SEU_USUARIO/pelada-fc.git
   git push -u origin main
   ```
3. No GitHub, abra a aba **Actions** → clique em **Build Pelada FC APK** (leva ~2–3 minutos).
4. Ao terminar, role até **Artifacts** e clique em **Pelada-FC-APK** para baixar o `.zip` contendo o `Pelada-FC.apk`.
5. Envie o `Pelada-FC.apk` para o seu celular Android e instale (autorizando "Instalar apps desconhecidos" se solicitado).

