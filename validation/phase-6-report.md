# Fase 6 · Frontend de referência

## Resumo da entrega

A demonstração local exibe a Central de Comunicações usando a API REST v1 real. Públicos, menu, destaques e estados temporais vêm do WordPress. O frontend apresenta home, notícias, assuntos, comunicações e lives, com listagens paginadas, detalhes e ações condicionais. A validação editorial usou conteúdo fictício em uma instalação DDEV descartável com MariaDB.

## Arquitetura e arquivos

O navegador consulta o Next.js em loopback. O servidor Next.js lê a API do WordPress por HTTPS. O App Router renderiza os dados em Server Components. A seleção de público, o compartilhamento e a recuperação de erros são as interações implementadas em Client Components. Tokens CSS globais e CSS Modules cuidam da apresentação.

```text
examples/communications-frontend/
├── .env.example, README.md, package.json, package-lock.json
├── eslint.config.mjs, next.config.ts, playwright.config.ts, tsconfig.json
├── src/
│   ├── app/                    Rotas, layout e estados compartilhados
│   ├── components/             Navegação, cartões, ações e renderer editorial
│   ├── features/communications.tsx
│   ├── lib/                    Cliente HTTP, datas, sanitização e calendário
│   └── types/api.generated.ts
├── tests/                      Testes isolados, Chromium e seed descartável
└── validation/                 Relatório e capturas
```

| Dependência ou ferramenta | Versão e uso |
| --- | --- |
| Node.js e npm | 22.22.2 e 10.9.7 no ambiente validado. |
| Next.js | 16.5.1 para App Router, roteamento dinâmico e renderização no servidor. |
| React e React DOM | 19.3.1 para componentes de interface e memoização por renderização. |
| TypeScript | 5.9.3, com `strict` e pacotes `@types` no lockfile. |
| ESLint e configuração Next.js | 9.39.5 e 16.5.1. A versão 9 é aceita pelos plugins de importação, acessibilidade e React do preset. O pacote ESLint 9 está marcado como descontinuado no npm. |
| `server-only` | 0.0.1 para impedir a importação do cliente autenticado por Client Components. |
| `sanitize-html` | 2.18.2 para filtrar HTML inline no servidor. |
| `openapi-typescript` | 7.13.0 para gerar os tipos a partir do documento modular da API. |
| `tsx` e Playwright | 4.23.15 para os testes isolados com o runner nativo do Node.js e 1.65.2 para integração no Chromium 159.0.8154.6. |

## Rotas e API

O prefixo dos endpoints é `/wp-json/blog-hub/communications/v1`. O catálogo `GET /audiences` alimenta o seletor e a validação do público. A home usa `data.navigation` e as páginas internas usam `GET /navigation`. A agenda usa `GET /lives/current` para mostrar a transmissão ativa.

| Rota | Endpoints específicos |
| --- | --- |
| `/` | `/audiences`. Abre PF quando existe, ou o primeiro público disponível. |
| `/[audience]` | `/home`. |
| `/[audience]/noticias` | `/news`, com paginação. |
| `/[audience]/noticias/[slug]` | `/news/{slug}`. |
| `/[audience]/assuntos/[slug]` | `/subjects/{slug}` e `/news` com o filtro `subject`. |
| `/[audience]/comunicacoes` | `/client-communications`, com status e paginação. |
| `/[audience]/comunicacoes/[id]` | `/client-communications/{id}`. |
| `/[audience]/lives` | `/lives` e `/lives/current`, com status e paginação para a listagem. |
| `/[audience]/lives/[id]` | `/lives/{id}`. |

## Contrato editorial e atualização

`npm run generate:types` resolve as referências do [OpenAPI modular](../../../www/wp-content/docs/openapi.json) e atualiza `src/types/api.generated.ts`. As respostas usam os tipos gerados. O cliente verifica status HTTP, JSON, envelope e metadados básicos de paginação em execução.

O renderer discrimina parágrafos, títulos, listas, citações, imagens, separadores e tabelas. Preserva ordem, listas aninhadas, legendas, dimensões e as seções da tabela. Omite blocos desconhecidos. Rich text inline passa pela allowlist no servidor e links e referências externas passam pela validação HTTPS. O layout do detalhe segue `side-image` ou `wide-image` conforme o contrato. PDFs, compartilhamento e ICS aparecem quando os dados permitem. Datas civis preservam o dia informado pelo WordPress. Horários usam `Intl.DateTimeFormat` no fuso configurado e o ICS usa UTC.

As rotas fazem renderização dinâmica, as chamadas da API usam `no-store` e os links internos desabilitam prefetch. O catálogo e a navegação podem ser reutilizados na mesma renderização. Consultas independentes, como metadados de assunto e lista de notícias, são feitas em paralelo. Uma recarga reflete alterações editoriais. O build e os tamanhos observados são locais.

## Autenticação, HTTPS e limites

O servidor envia HTTP Basic com a Application Password da conta de serviço. O namespace e a origem vêm da configuração privada. Caminhos e queries são codificados. O cliente recusa redirecionamentos, aplica timeout e mostra mensagens de erro controladas. Os scripts `dev` e `start` usam as CAs do sistema. Em uma instalação com a CA do DDEV separada, use `NODE_EXTRA_CA_CERTS`. O Chromium valida as referências HTTPS de mídia diretamente com a CA da fixture em um banco NSS isolado. [Gerenciamento de certificados do Chromium no Linux](https://chromium.googlesource.com/chromium/src/+/refs/heads/main/docs/linux/cert_management.md)

O frontend escuta em loopback. O teste de rede observou que o navegador não consulta diretamente o namespace REST e não envia `Authorization`. Os testes inspecionaram o HTML, os recursos estáticos e os logs do Next.js para verificar a ausência da credencial descartável. A home respondeu com `Cache-Control` contendo `no-store`. O endpoint de públicos do DDEV principal respondeu HTTP 401 por HTTPS em uma checagem sem credenciais.

O seletor é editorial. A disponibilização remota depende de autenticação de usuário final, autorização por público, proteção de arquivos, infraestrutura e revisão corporativa. O uso da conta de serviço no DDEV principal depende de uma credencial emitida pelo responsável. A validação de autenticação foi feita com uma credencial descartável. O runtime e o banco do WordPress principal foram preservados.

## Resultados da validação

| Verificação | Resultado |
| --- | --- |
| `npm ci` e `npm run generate:types` | Instalação a partir do lockfile e regeneração do contrato aprovadas. |
| `npm run lint` | Aprovado. |
| `npm run typecheck` | Aprovado. |
| `npm run build` | Aprovado. As nove rotas da aplicação foram compiladas para renderização sob demanda. |
| `npm run dev` e `npm run start` | Aprovados. A home PF foi renderizada com a API HTTPS do DDEV principal usando a CA do sistema. O modo dev também foi verificado na fixture. |
| `npm test` | Sete testes aprovados. Cobrem URLs, erros, públicos, menu, datas, rich text, blocos e iCalendar. |
| `bash tests/run-real.sh` | Cinco cenários aprovados em Chromium com WordPress 7.1.5, MariaDB 10.6.25 e PHP 8.3.30. Cobrem a autenticação válida, inválida e ausente, origem indisponível, navegação, paginação, conteúdo e ações condicionais. |
| Responsividade e atualização | Larguras de 390, 768 e 1440 px, navegação básica por teclado, console sem erros no percurso de navegação e alteração editorial refletida na recarga. A notícia sintética foi restaurada pelo teste. |
| `composer check` | 34 testes unitários e 23 testes de integração MariaDB aprovados, 1.668 asserções. PHPCS e artefato do tema aprovados. |

As capturas mostram dados da API real na fixture. [Home desktop](screenshots/home-desktop.png) · [Home mobile](screenshots/home-mobile.png) · [Side-image](screenshots/noticia-side-image.png) · [Wide-image](screenshots/noticia-wide-image.png) · [Blocos editoriais](screenshots/blocos-editoriais-mobile.png) · [Assunto](screenshots/assunto.png) · [Comunicação](screenshots/comunicacao.png) · [Lives](screenshots/lives.png)

Uma cópia limpa dos fontes passou por `npm ci` e `npm run check`. O artefato WordPress foi conferido separadamente e contém 81 entradas de runtime.

Nenhuma inconsistência do backend foi identificada nos fluxos validados. O projeto foi criado fora da raiz Git em `www/wp-content`, conforme a localização pedida para a demonstração. O arquivo `www/wp-content/build/communications-frontend-source.tar.gz` inclui o código-fonte e as evidências. A homologação de produção, a acessibilidade completa e métricas de produção ficam fora do escopo da demonstração.

## Executar e revisar

Execute na raiz do ambiente principal. Preencha `BLOG_HUB_API_USER` e `BLOG_HUB_API_PASSWORD` com a conta de serviço existente antes de iniciar. [Configuração completa e passos da fixture](../README.md)

```bash
ddev start
cd examples/communications-frontend
npm ci
cp .env.example .env.local
npm run dev
```

1. Abra `http://127.0.0.1:3000` e confira o menu e as seções da home conforme o público. Troque entre PF, PJ e outros públicos cadastrados.
2. Abra uma notícia em destaque e navegue por assunto. Confira a próxima página quando houver mais de dez notícias elegíveis.
3. Abra notícias com os dois layouts. Confira os blocos editoriais em tela estreita e as ações de compartilhamento e PDF em uma notícia com essas ações.
4. Filtre comunicações e lives. Confira as peças na ordem editorial, a live atual quando houver, a transmissão e o ICS de uma live com horário válido.
5. Use a fixture descartável para editar uma notícia de teste e recarregar a página. Restaure o conteúdo após a verificação.

## Critérios de aceitação

- [x] Aplicação independente, API real, HTTPS validado, credenciais server-side e tipos gerados.
- [x] Home, navegação e públicos dinâmicos, destaques do WordPress e troca de público.
- [x] Notícias, assuntos, paginação, dois layouts, sete componentes, rich text, listas, tabelas, imagens e legendas.
- [x] Compartilhamento e PDF condicionais, comunicações e peças, lives e calendário.
- [x] Estados vazios e de erro, responsividade e atualização após recarga.
- [x] Lint, typecheck, build, testes isolados e integração real com evidências.
- [x] WordPress funcional, artefato independente e instruções de execução e validação.
