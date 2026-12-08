# Central de Comunicações

Frontend de referência para demonstrar a API v1 do Blog Hub no ambiente local. As páginas usam exclusivamente os dados do WordPress. Use conteúdo e mídia liberados para demonstração.

## Execução no DDEV principal

Requer Node.js 22.15 ou superior da série 22, ou Node.js 23.9 ou superior, npm, o WordPress DDEV ativo com links permanentes e uma conta de serviço com Application Password. Se a conta já existe, use o login e a credencial dessa integração. O [guia de contas do WordPress](../../www/wp-content/docs/api.md#conta-de-serviço-no-ddev-principal) contém o provisionamento explícito, a emissão e a revogação.

Execute a partir da raiz do projeto.

```bash
cd examples/communications-frontend
npm ci
cp .env.example .env.local
```

Preencha `BLOG_HUB_API_USER` e `BLOG_HUB_API_PASSWORD` em `.env.local`. O arquivo fica fora do controle de versão. Inicie o frontend.

```bash
npm run dev
```

Acesse [http://127.0.0.1:3000](http://127.0.0.1:3000). Os scripts `dev` e `start` escutam em loopback e usam as CAs do sistema para validar o HTTPS do WordPress. Se a CA do DDEV estiver fora desse armazenamento, passe o arquivo ao iniciar o Node.js. [Certificados do sistema no Node.js](https://nodejs.org/download/release/latest-jod/docs/api/cli.html#--use-system-ca)

```bash
NODE_EXTRA_CA_CERTS="$(mkcert -CAROOT)/rootCA.pem" npm run dev
```

| Variável | Valor e finalidade |
| --- | --- |
| `BLOG_HUB_API_URL` | Base HTTPS confiável com o namespace v1. O exemplo aponta para `https://blog-hub.ddev.site/wp-json/blog-hub/communications/v1`. |
| `BLOG_HUB_API_USER` | Login de uma conta de serviço autorizada. |
| `BLOG_HUB_API_PASSWORD` | Application Password da integração. Armazene em variável privada. |
| `BLOG_HUB_DISPLAY_TIMEZONE` | Fuso IANA dos instantes. O padrão é `America/Sao_Paulo`. Datas civis são exibidas sem conversão local. |
| `NODE_EXTRA_CA_CERTS` | Opcional. Arquivo da CA mkcert usada pelo DDEV. Defina no shell antes de iniciar o Node.js. |

Para verificar a CA e o namespace, uma chamada sem credenciais ao endpoint deve estabelecer TLS e responder 401.

```bash
curl --cacert "$(mkcert -CAROOT)/rootCA.pem" --include \
  'https://blog-hub.ddev.site/wp-json/blog-hub/communications/v1/audiences'
```

### HTTP em loopback no desenvolvimento

Em um WordPress local que já serve os dados autenticados por HTTP, defina `BLOG_HUB_ALLOW_LOCAL_HTTP=1` e use uma base como `http://127.0.0.1:8088/wp-json/blog-hub/communications/v1` em `.env.local`. Reinicie com `npm run dev`. A exceção vale apenas para essa origin de loopback IPv4 em modo de desenvolvimento. Use dados e credenciais descartáveis.

O tema Blog Hub distribuído exige HTTPS nos endpoints de dados. Se `GET /audiences` devolver `403 bh_cc_https_required`, o WordPress precisa receber a requisição por HTTPS, por exemplo por um proxy local. Confira o endpoint de dados. A resposta do índice do namespace pode conter apenas metadados de descoberta. [Contrato HTTP](../../www/wp-content/docs/api.md#contrato-http)

## Rotas e arquitetura

O navegador navega no Next.js. Server Components consultam o WordPress em HTTPS com HTTP Basic e Application Password. O cliente usa `server-only`, destino configurado no servidor, timeout de 8 segundos, rejeição de redirects e `cache: no-store`. O frontend devolve mensagens de interface sem incluir o corpo bruto das falhas. A configuração usa Next.js 16, React 19, TypeScript strict, ESLint e CSS Modules. A troca de público, o compartilhamento e a recuperação de erros usam Client Components.

| Rota | Dados consultados |
| --- | --- |
| `/` | `/audiences`. Escolhe PF quando cadastrado, depois o primeiro da API. |
| `/[audience]` | `/audiences` e `/home`, incluindo a navegação da própria home. |
| `/[audience]/noticias` | `/news` com paginação de 10 e parâmetro `page`. |
| `/[audience]/noticias/[slug]` | `/news/{slug}`, incluindo os dois layouts, componentes e ações. |
| `/[audience]/assuntos/[slug]` | `/subjects/{slug}` e `/news` filtrado por assunto. |
| `/[audience]/comunicacoes` e `…/[id]` | `/client-communications` e detalhe. O filtro temporal fica em `status`. |
| `/[audience]/lives` e `…/[id]` | `/lives`, `/lives/current` na agenda e detalhe. Filtro temporal e calendário ICS. |

Páginas internas usam também `/audiences` e `/navigation`. O menu respeita ordem e destinos fornecidos pelo WordPress. Destinos semânticos sem rota correspondente ficam fora da navegação. Na home, assuntos vazios ficam visíveis com a indicação de ausência. Trocar o público abre a home do novo público. Um público desconhecido ou um recurso indisponível abre o estado de recurso inexistente.

O renderer usa os sete tipos do contrato, elementos HTML semânticos, listas aninhadas e tabelas com rolagem própria. Um componente desconhecido é omitido e o restante do artigo continua disponível. `sanitize-html` aplica a allowlist inline no servidor. As imagens e os arquivos são solicitados pelo navegador diretamente aos URLs HTTPS da API, com dimensões e texto alternativo quando disponíveis. O calendário é gerado localmente e o compartilhamento usa a URL do frontend. [Contrato editorial](../../www/wp-content/docs/content-contract.md) · [RFC iCalendar](https://www.rfc-editor.org/rfc/rfc5545.html)

As rotas são dinâmicas, os links desabilitam prefetch e uma recarga consulta o WordPress novamente. O React pode reutilizar catálogo e menu durante a mesma renderização. Os grupos e estados temporais vêm do backend. [Navegação e prefetch no Next.js](https://nextjs.org/docs/app/getting-started/linking-and-navigating)

## Build, tipos e testes

```bash
npm run generate:types
npm run check
npm run start
```

`generate:types` lê `../../www/wp-content/docs/openapi.json` e resolve os schemas locais via `openapi-typescript`. O arquivo gerado está incluído no projeto e permite o build a partir de uma cópia nova. A tipagem documenta o contrato em compilação. O cliente ainda verifica status, JSON e a estrutura básica dos envelopes em runtime.

`check` roda ESLint, compilação TypeScript sem emissão, testes isolados e build Next.js. `test:e2e` roda Playwright e usa os servidores locais esperados pelo teste. Para a integração completa, prepare a [fixture MariaDB](../../www/wp-content/README.md#wordpress-descartável-com-mariadb), provisione o tema e carregue o seed editorial de teste.

```bash
# No diretório da demonstração
npx playwright install chromium
export BLOG_HUB_TEST_FIXTURE=/caminho/para/fixture
cp tests/seed-wordpress.php "$BLOG_HUB_TEST_FIXTURE/.seed-frontend.php"
(
  cd "$BLOG_HUB_TEST_FIXTURE"
  test -f .blog-hub-test-fixture &&
  ddev exec wp --path=/var/www/html/www theme activate blog-hub &&
  ddev exec wp --path=/var/www/html/www blog-hub communications provision &&
  ddev exec wp --path=/var/www/html/www eval-file /var/www/html/.seed-frontend.php
)
export BLOG_HUB_API_USER=blog_hub_frontend_test
(
  cd "$BLOG_HUB_TEST_FIXTURE"
  test -f .blog-hub-test-fixture &&
  ddev exec wp --path=/var/www/html/www user create "$BLOG_HUB_API_USER" frontend-test@example.invalid \
    --role=bh_cc_api_consumer --porcelain
)
BLOG_HUB_API_PASSWORD=$(
  cd "$BLOG_HUB_TEST_FIXTURE"
  test -f .blog-hub-test-fixture &&
  ddev exec wp --path=/var/www/html/www user application-password create "$BLOG_HUB_API_USER" 'Frontend fixture' --porcelain
)
export BLOG_HUB_API_PASSWORD
npm run build
bash tests/run-real.sh
unset BLOG_HUB_API_USER BLOG_HUB_API_PASSWORD
```

O runner verifica o marcador e a identidade do DDEV, usa a CA da fixture, abre as portas locais 3086 a 3089 e encerra os servidores ao terminar. No Linux, use `certutil` (`libnss3-tools` no Debian e Ubuntu) para criar o banco NSS do Chromium na fixture. Em outros sistemas, o Chromium usa o armazenamento de certificados da plataforma. O teste requer que ele confie na CA do DDEV. [Gerenciamento de certificados do Chromium no Linux](https://chromium.googlesource.com/chromium/src/+/refs/heads/main/docs/linux/cert_management.md)

A integração cobre falhas de configuração, credencial inválida e origem indisponível, além da navegação real. Um cenário edita e restaura uma notícia sintética. As capturas ficam em [validation/screenshots](validation/screenshots/).

## Operação local

- **Consulta indisponível.** Confira o DDEV, o namespace, a CA do mkcert e a credencial configurada. Reinicie o Node.js após mudar `NODE_EXTRA_CA_CERTS`.
- **401 ou 403.** Valide a Application Password e a capability `bh_cc_read_api` da conta dedicada.
- **Sem notícias ou lives.** Confira publicação, vínculo de público, vigência e elegibilidade de mídia no WordPress.
- **Exposição a outros usuários.** Qualquer uso remoto exige autenticação do usuário final, autorização de público, política de arquivos, infraestrutura e revisão corporativa. O seletor é editorial. A credencial WordPress fica no servidor, e as referências de mídia direta dependem da proteção no host dos arquivos. [Política de mídia e segurança](../../www/wp-content/docs/security.md)

A demonstração fica fora de `www`, do Git de `www/wp-content` e do artefato do tema. O arquivo local `www/wp-content/build/communications-frontend-source.tar.gz` reúne o código, o lockfile e as evidências. Para preservar os links entre documentos e regenerar os tipos, extraia-o em `examples/` de uma cópia com o contrato da API no caminho original. [Relatório da Fase 6](validation/phase-6-report.md) · [Matriz de prontidão corporativa](../../www/wp-content/docs/production-readiness.md)
