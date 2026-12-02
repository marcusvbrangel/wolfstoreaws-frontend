# WolfStore — Frontend Vue.js

**Frontend 1.1.0 (versão de referência) | README — revisão operacional de 02/12/2026 | Integração com WolfStoreCatalog**

Loja virtual demonstrativa, com Vue 3, TypeScript, Vite, Pinia e Vue Router. Esta versão preserva a identidade visual, as 60 ilustrações SVG e o fluxo de compra simulado da versão original. A fonte de verdade dos produtos passa a ser o microserviço **WolfStoreCatalog**, e não um array estático no frontend.

> O frontend continua rodando no computador do desenvolvedor. A variável `WOLFSTORE_CATALOG_API_URL` seleciona se o backend será executado pelo SAM Local ou pela Lambda na AWS. Nos dois cenários, o backend atual consulta a tabela remota `catalog` do DynamoDB.

## Sumário

1. [Começar rapidamente](#1-começar-rapidamente)
2. [Requisitos e preparação](#2-requisitos-e-preparação)
3. [Arquitetura e responsabilidades](#3-arquitetura-e-responsabilidades)
4. [Variáveis de ambiente](#4-variáveis-de-ambiente)
5. [Frontend local + backend remoto AWS](#5-frontend-local--backend-remoto-aws)
6. [Frontend local + backend local SAM](#6-frontend-local--backend-local-sam)
7. [Alternar ambientes e atualizar a URL](#7-alternar-ambientes-e-atualizar-a-url)
8. [Contrato REST](#8-contrato-rest)
9. [Organização do código](#9-organização-do-código)
10. [Fluxo do catálogo, detalhes e carrinho](#10-fluxo-do-catálogo-detalhes-e-carrinho)
11. [Comandos npm e build](#11-comandos-npm-e-build)
12. [Testes automatizados e manuais](#12-testes-automatizados-e-manuais)
13. [Diagnóstico e observabilidade](#13-diagnóstico-e-observabilidade)
14. [Segurança, dados e custos](#14-segurança-dados-e-custos)
15. [Rotina diária](#15-rotina-diária)
16. [Implantação futura no Amplify](#16-implantação-futura-no-amplify)
17. [Alterações desta versão e status de validação](#17-alterações-desta-versão-e-status-de-validação)
18. [Referências](#18-referências)

### Acesso direto aos procedimentos essenciais

- [Caminhos dos projetos](#12-caminhos-usados-no-computador-do-laboratório)
- [Configuração Vite validada](#42-configuração-vite-que-resolveu-o-problema-no-laboratório)
- [Login Developer](#44-preparação-comum--autenticar-o-desenvolvedor)
- [Conferir stack permanente](#45-preparação-comum--conferir-a-stack-permanente)
- [Provisionar permanente](#46-provisionamento-permanente--somente-se-realmente-não-existir)
- [Seed](#47-carga-inicial--somente-em-ambiente-novo-ou-carga-incompleta-diagnosticada)
- [Provisionar efêmera](#52-terminal-a--provisionar-efêmera-somente-quando-necessário)
- [Iniciar frontend remoto](#55-terminal-b--iniciar-o-frontend-remoto)
- [Criar env-local.json](#63-terminal-a--criar-env-localjson-obrigatório)
- [Iniciar SAM Local](#64-terminal-a--iniciar-a-api-local)
- [Iniciar frontend local](#66-terminal-b--iniciar-o-frontend-local)
- [Erros reais e soluções](#132-erros-reais-do-laboratório-e-respectivas-soluções)
- [Excluir efêmera](#155-excluir-somente-a-stack-efêmera)
- [Logout](#157-logout-e-limpeza-de-sessão)

---

## 1. Começar rapidamente

> **Regra principal:** existem dois projetos, dois tipos de comandos e dois ambientes. Maven e SAM são executados na raiz do backend Java. npm é executado na raiz do frontend Vue. O frontend sempre roda localmente nesta etapa. Nunca execute npm dentro da pasta do backend.

### 1.1. Escolha o roteiro antes de iniciar

| Situação | Stack permanente | Stack efêmera | SAM Local / Docker | Roteiro |
|---|---|---|---|---|
| Frontend local → backend local → DynamoDB AWS | Obrigatória | Não necessária | Obrigatório | Capítulo 6 |
| Frontend local → backend remoto → DynamoDB AWS | Obrigatória | Obrigatória | Não necessário | Capítulo 5 |
| Primeiro uso, sem tabela permanente | Criar e carregar uma única vez | Conforme o modo | Conforme o modo | Capítulo 4, preparação comum |

```mermaid
flowchart TD
    A[Início do dia] --> B{Qual backend?}
    B -->|Local| C[Login Developer + validar permanente]
    C --> D[SAM Build e SAM Local com env-local.json]
    D --> E[Testar API porta 3000]
    B -->|Remoto| F[Login Developer para inspeção ou deploy]
    F --> G{Efêmera existe e API funciona?}
    G -->|Sim| H[Obter URL atual]
    G -->|Não existe| I[Validar permanente e provisionar efêmera]
    I --> H
    H --> J[Testar API HTTPS]
    E --> K[Entrar na pasta frontend]
    J --> K
    K --> L[Executar npm run dev com URL explícita]
    L --> M[Navegador 127.0.0.1:5173]
```

### 1.2. Caminhos usados no computador do laboratório

**Backend:**

```bash
cd "$HOME/Documentos/desenvolvimento/estudos/aws-serverless/base-wolfstore/backend/base-wolfstore-catalog-backend"
pwd
ls -l samconfig.toml wolfstore-stack-permanente.yaml wolfstore-stack-efemera.yaml CatalogFunction/pom.xml
```

**Frontend:**

```bash
cd "$HOME/Documentos/desenvolvimento/estudos/aws-serverless/vue-estudo/wolf-store"
pwd
ls -l package.json vite.config.ts
```

Se você extraiu o ZIP em outra pasta, adapte exclusivamente o caminho do `cd`. O nome da pasta no ZIP de referência é `base-wolf-store-frontend`. Não confunda o nome da pasta com o nome lógico do projeto WolfStore.

### 1.3. Comandos oficiais para iniciar o frontend no laboratório

Os comandos abaixo pressupõem que a API correspondente já tenha sido testada diretamente e que o Vite esteja configurado como na seção 4.2. Em um novo terminal, entre primeiro na pasta do frontend. Instale dependências com `npm ci` na primeira execução ou quando mudar o lockfile.

**Modo local:**

```bash
WOLFSTORE_CATALOG_API_URL=http://127.0.0.1:3000/catalog npm run dev
```

**Modo remoto:** com a URL atual em `CATALOG_API_URL` no mesmo terminal, obtida no capítulo 5:

```bash
WOLFSTORE_CATALOG_API_URL="$CATALOG_API_URL" npm run dev
```

Abra `http://127.0.0.1:5173/`. Observe primeiro a mensagem `[WolfStore] Backend:` no terminal Vite para confirmar o destino. A URL de referência do laboratório de 02/12/2026 foi `https://fjjkh6e7mi.execute-api.us-east-1.amazonaws.com/Prod/catalog`; ela não é uma garantia de disponibilidade futura.

**Por que preferir `npm run dev`?** Na cópia efetivamente executada no laboratório, `npm run dev:remote` retornou `Missing script`. Depois da correção de `vite.config.ts`, a execução com variável explícita e `npm run dev` funcionou. Os scripts `dev:local`, `dev:remote`, `preview:local`, `preview:remote` e `iniciar.sh` são conveniências do ZIP 1.1.0 de referência, não requisitos do roteiro. Verifique sua existência e compatibilidade antes de usá-los. Não reinstale dependências ou reprovisione a AWS apenas para corrigir um script npm ausente.

### 1.4. O que já foi observado em execução real

- A API AWS retornou os 60 produtos e a consulta individual funcionou.
- O frontend local passou a funcionar com o backend SAM Local após renovar o login e fornecer `env-local.json`.
- O frontend local passou a funcionar com o backend AWS após corrigir o proxy Vite. As telas mostram 60 produtos, quatro categorias de 15 e carrinho com três unidades, totalizando R$ 847,00 na demonstração.
- Não foi necessário modificar código Java, permissões IAM nem os templates AWS para corrigir esses problemas de integração.

Este README incorpora o procedimento real; a revisão documental não altera o código-fonte, não cria recursos AWS e não executa os comandos na sua máquina.

## 2. Requisitos e preparação

| Ferramenta | Finalidade |
|---|---|
| Node.js 22 recomendado (mínimo declarado: 20) | Executar Vite e testes |
| npm | Instalar dependências reproduzíveis pelo lockfile |
| Navegador moderno | Executar a SPA |
| curl e jq | Testes HTTP pelo terminal, opcionais |
| Java 25, Maven e SAM CLI | Build, testes e provisionamento do backend |
| Docker | Executar o backend SAM Local |
| AWS CLI V2 com `aws login` | Somente para administrar/deploy do backend ou consultar a URL |

Confirme no terminal:

```bash
node --version
npm --version
```

Extraia o arquivo ZIP em uma pasta de trabalho. Se você já tem uma cópia do repositório Git, preserve-a e faça as alterações a partir de uma branch. O ZIP contém a árvore de arquivos do projeto, não contém histórico `.git`, `node_modules`, `dist` ou credenciais.

```bash
npm ci
npm pkg get scripts
```

Execute `npm run typecheck` e `npm test` se os respectivos scripts estiverem presentes (capítulo 11).

`npm ci` instala as versões exatas do `package-lock.json`. Não é necessário atualizar dependências para realizar a integração. Em caso de erro de rede, verifique DNS, proxy corporativo e acesso ao registry do npm. Não desabilite a validação TLS.

### Stack tecnológica

| Componente | Versão / referência |
|---|---|
| Vue | 3.x, conforme package-lock.json |
| Pinia | 3.x |
| Vue Router | 4.x |
| Vite | 6.x |
| TypeScript | 5.x |
| Vue TSC | 2.x |
| Fetch API, AbortController | APIs nativas do navegador |
| CSS | CSS tradicional da versão original |

O projeto não necessita Axios, AWS SDK JavaScript, frameworks CSS ou bibliotecas adicionais para esta integração.

## 3. Arquitetura e responsabilidades

```mermaid
flowchart TD
    V[Vue 3 SPA] --> P[Pinia - ProductStore]
    V --> C[Pinia - CartStore]
    C --> P
    P --> S[CatalogService - Fetch]
    V --> S
    S --> X[Vite Proxy /api/catalog]
    X -->|Modo backend-local| L[SAM Local / Docker Java 25]
    X -->|Modo backend-remote| A[API Gateway REST /Prod]
    A --> F[CatalogFunction - Java 25]
    L --> D[(DynamoDB remoto - catalog + GSI1)]
    F --> D
    F --> O[CloudWatch Logs e Metrics EMF]
    C --> LS[LocalStorage - IDs e quantidades]
    V --> OS[OrderStore - pedidos simulados]
    OS --> LS
```

**Frontend:** apresentação, filtros, ordenação, navegação, estado do catálogo, carrinho e checkout fictício.

**CatalogService:** centraliza as chamadas HTTP, valida o formato das respostas e trata timeout, cancelamento, falhas de rede e erros HTTP.

**Proxy Vite:** converte o caminho relativo usado pela SPA no caminho completo do backend escolhido. Somente o servidor Vite precisa conhecer a URL de destino. O navegador faz requisições à mesma origem, evitando CORS no desenvolvimento.

**WolfStoreCatalog:** consulta produtos na tabela `catalog` usando `GetItem` ou quatro `Query` no GSI1, via DynamoDB Enhanced Client e Java Virtual Threads. É responsável pela persistência real.

**IAM:** o frontend não precisa assumir uma role. No SAM Local, o backend recebe as credenciais temporárias da Developer Role. Na AWS, a Lambda utiliza a Execution Role `WolfStoreCatalogApiExecutionRole` limitada por Permissions Boundary.

**CloudWatch:** recebe os logs e métricas da Lambda remota. A execução local emite logs no terminal, não no CloudWatch automaticamente.

## 4. Variáveis de ambiente

Existe apenas uma variável necessária para selecionar o backend:

```dotenv
WOLFSTORE_CATALOG_API_URL=http://127.0.0.1:3000/catalog
```

O valor precisa incluir o endpoint completo da listagem, terminando em `/catalog`. Para a AWS, inclua o stage `/Prod` quando ele fizer parte do endereço fornecido pelo CloudFormation.

### Arquivos entregues no ZIP de referência 1.1.0 (confira sua cópia local)

| Arquivo | Finalidade | Git |
|---|---|---|
| `.env.example` | Exemplo genérico para novos desenvolvedores | Sim |
| `.env.backend-local` | Configuração padrão SAM Local | Sim |
| `.env.backend-remote` | Endpoint de referência do laboratório AWS | Pode ser versionado, sem credenciais |
| `.env.local` | Overrides pessoais gerais, opcional | Não |
| `.env.backend-local.local` | Overrides pessoais para o modo local, opcional | Não |
| `.env.backend-remote.local` | Overrides pessoais para o modo remoto, opcional | Não |

Os arquivos de ambiente estão na raiz, ao lado do `package.json` e `vite.config.ts`. Os arquivos `.local` são ignorados no Git. Uma variável exportada no terminal tem prioridade sobre os arquivos. Para o roteiro validado, prefira a variável explícita no comando `npm run dev`. Use os scripts por modo apenas se estiverem presentes e se o Vite carregar o modo corretamente. O Vite carrega primeiro as configurações genéricas, depois as do modo selecionado e seus overrides locais.

### Backend local

Conteúdo de `.env.backend-local`:

```dotenv
WOLFSTORE_CATALOG_API_URL=http://127.0.0.1:3000/catalog
```

### Backend remoto

Conteúdo de `.env.backend-remote` nesta entrega:

```dotenv
WOLFSTORE_CATALOG_API_URL=https://fjjkh6e7mi.execute-api.us-east-1.amazonaws.com/Prod/catalog
```

A URL do API Gateway é um endereço de serviço, não uma credencial. Não insira chaves AWS, tokens, senhas, URLs com usuário/senha ou parâmetros secretos em arquivos de ambiente. Utilize HTTPS para destinos remotos e HTTP somente para o loopback. O helper do ZIP de referência valida essa restrição; a configuração simplificada reproduzida abaixo pressupõe que o desenvolvedor use destinos confiáveis.

### Como funciona a reescrita

| Navegador | Proxy em modo local | Proxy em modo AWS |
|---|---|---|
| `/api/catalog` | `/catalog` | `/Prod/catalog` |
| `/api/catalog/N001` | `/catalog/N001` | `/Prod/catalog/N001` |
| `/api/catalog/N999` | `/catalog/N999` | `/Prod/catalog/N999` |

O `target` recebe somente a origem (esquema, host e porta). `rewrite` preserva o caminho do endpoint, inclusive o stage, e acrescenta o ID quando houver. O proxy encaminha o prefixo `/api/catalog`; imagens, rotas Vue e pedidos simulados não dependem dele. O helper do ZIP de referência também contém regras específicas de validação dos caminhos.

`changeOrigin: true` ajusta o Host da requisição encaminhada. `secure: true` mantém a verificação TLS. No ZIP de referência, o timeout do serviço HTTP no navegador é de 40 segundos; o proxy tem limite de 45 segundos. Confira o serviço na cópia efetivamente instalada. Esses limites não alteram o timeout de 20 segundos da Lambda implantada.

### 4.1. Conferência obrigatória do frontend — uma única vez

Abra o terminal na pasta do frontend, nunca na pasta do backend:

```bash
cd "$HOME/Documentos/desenvolvimento/estudos/aws-serverless/vue-estudo/wolf-store"
pwd
npm pkg get name version scripts
cat vite.config.ts
```

O `package.json` precisa ter ao menos o script `dev`. A configuração Vite precisa ler `WOLFSTORE_CATALOG_API_URL`. Se já funciona nos dois ambientes, preserve os arquivos atuais. Se encontrar um proxy fixo em `http://127.0.0.1:3000`, aplique a seção 4.2. Não substitua toda a aplicação só por causa do proxy.

Na primeira instalação (com `package-lock.json` presente) ou após mudança de dependências:

```bash
npm ci
```

Não rode `npm ci` a cada troca de backend. Não é preciso instalar SDK AWS no frontend.

### 4.2. Configuração Vite que resolveu o problema no laboratório

O arquivo completo abaixo é a correção simplificada aplicada na sessão de 02/12/2026. Use somente se o seu proxy ainda estiver fixo no backend local ou se precisar reproduzir a configuração que funcionou. Preserve uma versão mais completa do ZIP se ela já estiver funcional. Este arquivo configura o servidor de desenvolvimento, não o proxy de preview.

**Arquivo: `vite.config.ts`, raiz do frontend.**

```typescript
import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'WOLFSTORE_');

  const catalogApiUrl = new URL(
    process.env.WOLFSTORE_CATALOG_API_URL ||
    env.WOLFSTORE_CATALOG_API_URL ||
    'http://127.0.0.1:3000/catalog'
  );

  const catalogPath =
    catalogApiUrl.pathname.replace(/\/+$/, '');

  console.info(
    `[WolfStore] Backend: ${catalogApiUrl.href}`
  );

  return {
    plugins: [vue()],

    resolve: {
      alias: {
        '@': fileURLToPath(
          new URL('./src', import.meta.url)
        ),
      },
    },

    server: {
      host: '127.0.0.1',
      port: 5173,
      strictPort: true,

      proxy: {
        '/api/catalog': {
          target: catalogApiUrl.origin,
          changeOrigin: true,
          secure: true,
          timeout: 45000,
          proxyTimeout: 45000,

          rewrite: (path) =>
            path.replace(
              /^\/api\/catalog/,
              catalogPath
            ),
        },
      },
    },
  };
});
```

O código utiliza a origem do endpoint como `target` e o caminho como `rewrite`. Assim, `/api/catalog/N001` vira `/catalog/N001` localmente ou `/Prod/catalog/N001` remotamente. Não inclua `/api` na URL de destino. Não desative `secure` para a AWS. Reinicie o Vite com `Ctrl+C` após modificar o arquivo ou trocar o ambiente.

### 4.3. Preparação comum — perfis IAM e responsabilidades

A preparação a seguir é usada pelos capítulos 5 e 6. Ela pressupõe que os perfis IAM, policies, roles, bucket de artefatos e `samconfig.toml` do laboratório já estejam configurados no projeto backend. Não é um bootstrap de uma conta AWS vazia.

| Perfil / identidade | Quando usar | Como autenticar |
|---|---|---|
| `wolfstore-login` / usuário `WolfstoreDeveloper` | Origem da autenticação humana | `aws login --profile wolfstore-login` com MFA |
| `wolfstore-dev` / `WolfstoreServerlessDeveloperRole` | SAM Build/Local/Deploy/Delete, CloudFormation e leituras DynamoDB | AssumeRole automático a partir de `wolfstore-login` |
| `admin` / identidade administrativa configurada | Inspeções IAM/Lambda/CloudWatch, proteção da permanente e origem do seed | `aws login --profile admin` com MFA, somente quando necessário |
| `wolfstore-seed` / `WolfStoreCatalogSeedRole` | Carga inicial de produtos | AssumeRole a partir de `admin`, MFA conforme trust policy |
| `WolfStoreServerlessCloudFormationRole` | Provisionamento pelo serviço CloudFormation | Não é login humano; o SAM usa a Service Role configurada |
| `WolfStoreCatalogApiExecutionRole` | Execução da Lambda remota | Assumida pelo serviço Lambda; não fazer login humano |

Políticas de referência validadas: Developer V7, CloudFormation V12, Execution Permissions Boundary V4, Seed V1. Não conceda permissões adicionais para solucionar problemas de login, configuração local ou proxy.

### 4.4. Preparação comum — autenticar o desenvolvedor

**Terminal A — raiz do backend.** Todos os comandos `sam`, `mvn` e de provisionamento deste manual são executados aqui.

```bash
cd "$HOME/Documentos/desenvolvimento/estudos/aws-serverless/base-wolfstore/backend/base-wolfstore-catalog-backend"
pwd
ls -l samconfig.toml wolfstore-stack-permanente.yaml wolfstore-stack-efemera.yaml
aws --version
sam --version
java -version
mvn -version
```

Confira os perfis existentes sem exibir arquivos que contenham credenciais:

```bash
aws configure list-profiles
aws configure get source_profile --profile wolfstore-dev
aws configure get role_arn --profile wolfstore-dev
```

Esperado: origem `wolfstore-login`, role terminando em `WolfstoreServerlessDeveloperRole`. Se o perfil não existir, siga o bootstrap do README backend, sem criar credenciais permanentes improvisadas.

Se já estiver autenticado, basta executar a validação STS abaixo. Em início de sessão ou após expiração, execute:

```bash
aws login --profile wolfstore-login --region us-east-1
```

No navegador, selecione o usuário IAM **WolfstoreDeveloper**, autentique com MFA e confirme o retorno do CLI. Não use root nem o administrador para o desenvolvimento diário.

```bash
export AWS_PROFILE=wolfstore-dev
export AWS_REGION=us-east-1
export AWS_PAGER=""
aws sts get-caller-identity --profile wolfstore-login --region us-east-1
aws sts get-caller-identity --profile wolfstore-dev --region us-east-1
```

A primeira identidade deve ser `user/WolfstoreDeveloper`. A segunda deve conter:

```text
assumed-role/WolfstoreServerlessDeveloperRole/WolfstoreDevSession
```

Confira também a conta esperada do laboratório antes de escrever ou provisionar recursos. Não prossiga se o ARN identificar a conta ou role errada. Não execute `aws login --profile wolfstore-dev`: esse perfil é derivado por STS.

### 4.5. Preparação comum — conferir a stack permanente

**Terminal A, backend, perfil `wolfstore-dev`.** A stack permanente é necessária para ambos os modos.

```bash
aws cloudformation describe-stacks \
    --stack-name wolfstore-stack-permanente \
    --profile wolfstore-dev --region us-east-1 \
    --query 'Stacks[0].{Name:StackName,Status:StackStatus,Protected:EnableTerminationProtection,Role:RoleARN,Outputs:Outputs}'
```

Se a stack já estiver `CREATE_COMPLETE` ou `UPDATE_COMPLETE` e protegida, não execute deploy permanente novamente. Passe à verificação do DynamoDB.

```bash
aws dynamodb describe-table \
    --table-name catalog \
    --profile wolfstore-dev --region us-east-1 \
    --query 'Table.{Status:TableStatus,Protected:DeletionProtectionEnabled,Billing:BillingModeSummary.BillingMode,Keys:KeySchema,Indexes:GlobalSecondaryIndexes[].{Name:IndexName,Status:IndexStatus}}'
```

Esperado: tabela `ACTIVE`, GSI1 `ACTIVE`, proteção `true`, PAY_PER_REQUEST. Confirme o produto de referência:

```bash
aws dynamodb get-item \
    --table-name catalog \
    --key '{"PK":{"S":"PRODUCT#N001"},"SK":{"S":"META"}}' \
    --consistent-read --profile wolfstore-dev --region us-east-1 \
    --query 'Item.{Id:id.S,Name:name.S,Price:price.N,Stock:stock.N}'
```

E as quatro categorias, sem `Scan`:

```bash
for CATEGORY in NOTEBOOKS MONITORS PERIPHERALS SMARTPHONES; do
    printf '%-15s: ' "$CATEGORY"
    aws dynamodb query --table-name catalog --index-name GSI1 \
        --key-condition-expression 'GSI1PK = :category' \
        --expression-attribute-values "{\":category\":{\"S\":\"CATEGORY#${CATEGORY}\"}}" \
        --select COUNT --profile wolfstore-dev --region us-east-1 \
        --query Count --output text || break
done
```

Resultado de referência: 15 em cada categoria, total 60. O GSI é eventualmente consistente. `ItemCount` de DescribeTable não é uma contagem em tempo real. Se o acesso falhar por autenticação, renove a sessão; se houver `AccessDenied`, investigue a identidade e a ação. Não conclua que uma stack não existe somente porque um comando falhou.

### 4.6. Provisionamento permanente — somente se realmente não existir

**Terminal A, backend, perfil `wolfstore-dev`.** Execute esta subseção apenas após confirmar a ausência da stack e também da tabela `catalog`. Se houver tabela retida sem stack, pare e avalie recuperação/importação de recurso com o README backend; não tente recriar nem excluir a tabela. Se a stack estiver em rollback ou atualização, investigue primeiro.

```bash
sam validate --config-env permanente
sam deploy --config-env permanente --no-execute-changeset
```

O `samconfig.toml` seleciona o template `wolfstore-stack-permanente.yaml`, o prefixo S3 `dev/wolfstore/catalog/permanente` e a CloudFormation Service Role. Não execute build da Lambda para provisionar somente a tabela.

```bash
aws cloudformation list-change-sets \
    --stack-name wolfstore-stack-permanente \
    --profile wolfstore-dev --region us-east-1 --output table
read -r -p 'Nome do ChangeSet permanente revisado: ' CS_PERMANENT
aws cloudformation describe-change-set \
    --stack-name wolfstore-stack-permanente --change-set-name "$CS_PERMANENT" \
    --profile wolfstore-dev --region us-east-1 \
    --query '{Status:Status,Execution:ExecutionStatus,Changes:Changes}'
```

Em uma criação nova, espere somente `Add CatalogTable (AWS::DynamoDB::Table)`, `CREATE_COMPLETE` e `AVAILABLE`. Não aceite substituição/exclusão de tabela, alterações inesperadas ou um ChangeSet de outra stack.

Somente após revisão:

```bash
aws cloudformation execute-change-set \
    --stack-name wolfstore-stack-permanente --change-set-name "$CS_PERMANENT" \
    --profile wolfstore-dev --region us-east-1
aws cloudformation wait stack-create-complete \
    --stack-name wolfstore-stack-permanente \
    --profile wolfstore-dev --region us-east-1
```

Confira os outputs `CatalogTableName` e `CatalogTableArn` e o estado da tabela pela seção 4.5. Se o waiter falhar, consulte os eventos e não inicie o seed.

**Ativar Termination Protection — perfil `admin`, somente se ainda desabilitada.** Em terminal administrativo, autentique a identidade administrativa autorizada com MFA. Nunca use root para esta rotina.

```bash
aws login --profile admin --region us-east-1
aws sts get-caller-identity --profile admin --region us-east-1
aws cloudformation update-termination-protection \
    --stack-name wolfstore-stack-permanente --enable-termination-protection \
    --profile admin --region us-east-1
```

Volte ao terminal A, perfil `wolfstore-dev`, e repita a inspeção da seção 4.5. Esperado: proteção da stack e da tabela `true`. Retain, UpdateReplacePolicy e proteção contra exclusão são mecanismos distintos; não substituem backup.

### 4.7. Carga inicial — somente em ambiente novo ou carga incompleta diagnosticada

**Terminal A, backend.** O script usa explicitamente `wolfstore-seed`, não `wolfstore-dev`. O perfil seed depende da sessão administrativa; autentique `admin` com MFA se necessário (seção 4.6).

```bash
aws sts get-caller-identity --profile wolfstore-seed --region us-east-1
chmod +x scripts/seed-catalog.sh
bash -n scripts/seed-catalog.sh
./scripts/seed-catalog.sh --dry-run
```

Confirme `assumed-role/WolfStoreCatalogSeedRole/`, quatro categorias de 15 e total de 60. O dry-run não grava nada. Somente após confirmar a tabela ativa e a necessidade da carga:

```bash
./scripts/seed-catalog.sh --apply
```

Em uma tabela nova: 60 inseridos, 0 existentes. Uma segunda execução intencional deve informar 0 inseridos, 60 existentes. A condição `attribute_not_exists(PK)` evita sobrescrita pelo script; não é imposta pela política IAM isoladamente. A carga não é transacional; investigue erros antes de repetir. Não rode seed todos os dias.

Repita as contagens da seção 4.5. Se quiser validar o backend Java completo com a tabela real:

```bash
mvn -f CatalogFunction/pom.xml \
    -Dtest=DynamoDbProductRepositoryIT \
    -Dwolfstore.integration.enabled=true test
```

Resultado de referência: três testes aprovados, sem falhas ou erros. O perfil de leitura é `wolfstore-dev`. Somente execute quando o catálogo de referência estiver completo e sem produtos temporários.


## 5. Frontend local + backend remoto AWS

```mermaid
flowchart LR
    B[Navegador :5173] --> V[Vite Proxy]
    V -->|HTTPS| A[API Gateway REST /Prod]
    A --> F[Lambda Java 25]
    F --> D[(DynamoDB catalog + GSI1)]
    F --> C[CloudWatch Logs e EMF]
```

**Objetivo:** frontend na máquina local, API Gateway e Lambda na AWS, DynamoDB remoto. A stack permanente e a efêmera precisam existir. SAM Local e Docker podem ficar desligados. O consumidor do GET público não precisa de login AWS; a administração e a descoberta da URL pela CLI exigem `wolfstore-dev` autenticado.

### 5.1. Terminal A — confirmar identidade e infraestrutura

Entre no backend e siga as seções 4.4 e 4.5. Se a permanente não existir, siga 4.6 e 4.7 antes de continuar. Se ela já estiver ativa e os 60 produtos estiverem presentes, não faça novo deploy permanente nem seed.

```bash
aws cloudformation describe-stacks \
    --stack-name wolfstore-stack-efemera \
    --profile wolfstore-dev --region us-east-1 \
    --query 'Stacks[0].{Name:StackName,Status:StackStatus,Role:RoleARN,Outputs:Outputs}'
```

**Decisão:**

| Resultado | Ação |
|---|---|
| CREATE_COMPLETE / UPDATE_COMPLETE, sem alteração Java pendente | Pule o build/deploy; vá para 5.3 |
| Stack comprovadamente inexistente | Faça 5.2 |
| Existe e você precisa publicar código novo | Faça 5.2 após testes, revisando o ChangeSet de atualização |
| CREATE_IN_PROGRESS / UPDATE_IN_PROGRESS | Aguarde a operação existente, não envie outro deploy |
| ROLLBACK, DELETE_FAILED, AccessDenied ou erro de login | Diagnostique antes de prosseguir; não trate como ausência |

O laboratório registrou `No changes to deploy. Stack wolfstore-stack-efemera is up to date`. Esse retorno não indica falha; significa que o backend já estava implantado e não precisávamos repetir build/deploy.

### 5.2. Terminal A — provisionar efêmera (somente quando necessário)

**Perfil obrigatório:** `wolfstore-dev`. A role de provisionamento do CloudFormation é `WolfStoreServerlessCloudFormationRole`. Não execute deploy diário com `admin`.

```bash
cd "$HOME/Documentos/desenvolvimento/estudos/aws-serverless/base-wolfstore/backend/base-wolfstore-catalog-backend"
aws sts get-caller-identity --profile wolfstore-dev --region us-east-1
mvn -f CatalogFunction/pom.xml clean test
sam validate --config-env efemera
sam build --config-env efemera
```

Confirme `BUILD SUCCESS` nos testes, template válido e `Build Succeeded` no SAM. O artefato está em `.aws-sam/build/CatalogFunction`, com template `.aws-sam/build/template.yaml`.

```bash
ls -lh .aws-sam/build/
du -sh .aws-sam/build/CatalogFunction
```

Implante pelo fluxo interativo que já usamos:

```bash
sam deploy --config-env efemera
```

Revise o ChangeSet apresentado antes de responder `y`. O ambiente efemera usa `CAPABILITY_NAMED_IAM`, prefixo `dev/wolfstore/catalog/efemera`, região `us-east-1`, Service Role configurada no `samconfig.toml` e rollback habilitado. Para uma criação nova, espere oito recursos: IAM Role, Lambda, Log Group, REST API, Deployment, Stage e duas permissões Lambda. Não deve existir criação, substituição ou exclusão da tabela permanente. Em atualização, espere apenas as mudanças intencionais. Se o resultado for `No changes to deploy`, continue para a inspeção.

**Alternativa para revisão manual (não execute também se já fez o deploy interativo):**

```bash
sam deploy --config-env efemera --no-execute-changeset
aws cloudformation list-change-sets --stack-name wolfstore-stack-efemera \
    --profile wolfstore-dev --region us-east-1 --output table
read -r -p 'Nome do ChangeSet efêmero revisado: ' CS_EPHEMERAL
aws cloudformation describe-change-set --stack-name wolfstore-stack-efemera \
    --change-set-name "$CS_EPHEMERAL" --profile wolfstore-dev --region us-east-1 \
    --query '{Status:Status,Execution:ExecutionStatus,Changes:Changes}'
```

Somente se `CREATE_COMPLETE`, `AVAILABLE` e os recursos estiverem corretos:

```bash
aws cloudformation execute-change-set --stack-name wolfstore-stack-efemera \
    --change-set-name "$CS_EPHEMERAL" --profile wolfstore-dev --region us-east-1
```

Para criação nova, execute:

```bash
aws cloudformation wait stack-create-complete --stack-name wolfstore-stack-efemera \
    --profile wolfstore-dev --region us-east-1
```

Para atualização, substitua o waiter por `stack-update-complete`. Não execute o ChangeSet duas vezes. Se houver falha, consulte os eventos:

```bash
aws cloudformation describe-stack-events --stack-name wolfstore-stack-efemera \
    --profile wolfstore-dev --region us-east-1 \
    --query 'StackEvents[].[LogicalResourceId,ResourceStatus,ResourceStatusReason]' --output table
```

### 5.3. Terminal A — inspecionar a stack e obter a URL real

```bash
aws cloudformation describe-stacks --stack-name wolfstore-stack-efemera \
    --profile wolfstore-dev --region us-east-1 \
    --query 'Stacks[0].{Status:StackStatus,Role:RoleARN,Protected:EnableTerminationProtection,Outputs:Outputs}'
aws cloudformation list-stack-resources --stack-name wolfstore-stack-efemera \
    --profile wolfstore-dev --region us-east-1 \
    --query 'StackResourceSummaries[].[LogicalResourceId,ResourceType,ResourceStatus]' --output table
```

Espere estado estável, Termination Protection `false` para a efêmera, outputs `CatalogApi`, `CatalogFunction`, `CatalogFunctionIamRole`, `CatalogLogGroup`. O valor `CatalogApi` já contém `/Prod/catalog`.

```bash
aws cloudformation describe-stacks \
    --stack-name wolfstore-stack-efemera \
    --profile wolfstore-dev --region us-east-1 \
    --query "Stacks[0].Outputs[?OutputKey=='CatalogApi'].OutputValue | [0]" \
    --output text
```

Copie a URL completa retornada. Não copie uma URL antiga de uma stack excluída. Não acrescente `/catalog` novamente. O ID do API Gateway pode mudar depois de uma recriação.

### 5.4. Terminal A — testar a API remota antes de iniciar Vue

Para capturar a URL no mesmo terminal:

```bash
CATALOG_API_URL="$(aws cloudformation describe-stacks \
    --stack-name wolfstore-stack-efemera \
    --profile wolfstore-dev --region us-east-1 \
    --query "Stacks[0].Outputs[?OutputKey=='CatalogApi'].OutputValue | [0]" \
    --output text)"
printf 'API remota: %s\n' "$CATALOG_API_URL"
```

Se o comando falhar, a URL estiver vazia, for `None` ou não terminar em `/catalog`, pare. Não inicie o frontend até obter a URL correta. Teste:

```bash
curl -fsS --max-time 45 "$CATALOG_API_URL" | jq '{count, productsLength: (.products | length)}'
curl -fsS --max-time 45 "$CATALOG_API_URL/N001" | jq '{id,name,price,stock,specifications}'
curl -sS -i --max-time 45 "$CATALOG_API_URL/N999"
```

Esperado: 60/60, notebook completo e HTTP 404 para N999. Se a primeira chamada demorar, considere o cold start. Se não retornar corretamente, investigue a API antes de mexer no frontend. O capítulo 13 contém as consultas CloudWatch.

### 5.5. Terminal B — iniciar o frontend remoto

Encerre qualquer Vite antigo com `Ctrl+C`. Encerre também o SAM Local se estiver rodando, para provar que o acesso será exclusivamente remoto. Abra um terminal novo para o frontend:

```bash
cd "$HOME/Documentos/desenvolvimento/estudos/aws-serverless/vue-estudo/wolf-store"
pwd
ls -l package.json vite.config.ts
```

Faça `npm ci` apenas se as dependências ainda não estiverem instaladas. **A variável de um terminal não aparece automaticamente no outro.** Neste terminal B, cole a URL obtida no terminal A quando solicitado:

```bash
read -r -p 'Cole a URL completa do CatalogApi: ' CATALOG_API_URL
printf 'Destino: %s\n' "$CATALOG_API_URL"
```

Confirme visualmente que é a URL HTTPS atual terminada em `/Prod/catalog`. Então execute o comando validado no laboratório:

```bash
WOLFSTORE_CATALOG_API_URL="$CATALOG_API_URL" npm run dev
```

Exemplo concreto **apenas enquanto o endpoint de referência ainda existir**:

```bash
WOLFSTORE_CATALOG_API_URL=https://fjjkh6e7mi.execute-api.us-east-1.amazonaws.com/Prod/catalog npm run dev
```

Use um comando ou o outro, não os dois. Espere a mensagem `[WolfStore] Backend:` seguida do endereço AWS. Se indicar `127.0.0.1:3000`, pare o Vite e revise a seção 4.2. Não use `npm run dev:remote` se o script não existir.

### 5.6. Terminal C — validar o proxy e abrir navegador

Em qualquer terminal, com o Vite ativo:

```bash
curl -fsS --max-time 45 http://127.0.0.1:5173/api/catalog | jq '{count, productsLength: (.products | length)}'
curl -fsS --max-time 45 http://127.0.0.1:5173/api/catalog/N001 | jq '.specifications'
```

Esperado:

```json
{
  "count": 60,
  "productsLength": 60
}
```

Abra `http://127.0.0.1:5173/`. Confira 60 produtos, categorias, imagens e carrinho. O navegador acessa o Vite local; somente o proxy Vite acessa a API remota. Nenhuma credencial AWS é enviada ao navegador.

**Comprovação de que está em modo remoto:** SAM Local desligado, log do Vite apontando HTTPS e resposta correta do proxy. Opcionalmente, acompanhe os logs da Lambda pelo perfil admin (capítulo 13). Não desligue ou exclua a stack permanente para fazer esse teste.

## 6. Frontend local + backend local SAM

```mermaid
flowchart LR
    B[Navegador :5173] --> V[Vite Proxy]
    V --> S[SAM Local API :3000]
    S --> J[Docker Lambda Java 25]
    J -->|Developer Role / STS| D[(DynamoDB remoto catalog + GSI1)]
```

**Objetivo:** executar e depurar Java localmente, consultando os dados reais fictícios da stack permanente. Não é necessário provisionar a stack efêmera, mas é obrigatório ter a tabela AWS ativa, com credenciais temporárias válidas. O ambiente continua gerando consumo de leituras DynamoDB. Logs Java locais aparecem no terminal SAM; não são enviados automaticamente ao CloudWatch remoto.

### 6.1. Terminal A — preparar o backend e o login

Entre na raiz backend conforme 4.4, autentique `wolfstore-login` (usuário WolfstoreDeveloper com MFA) se necessário, selecione `wolfstore-dev` e valide STS. Confira a tabela e o GSI1 na seção 4.5. Se a permanente não existir, use 4.6 e 4.7. Não provisione a efêmera para execução local.

```bash
cd "$HOME/Documentos/desenvolvimento/estudos/aws-serverless/base-wolfstore/backend/base-wolfstore-catalog-backend"
export AWS_PROFILE=wolfstore-dev
export AWS_REGION=us-east-1
export AWS_PAGER=""
aws sts get-caller-identity --profile wolfstore-dev --region us-east-1
docker info
```

Se Docker não estiver em execução, no Ubuntu com serviço Docker Engine instalado, inicie-o com `sudo systemctl start docker` e confira `docker info`. Se a permissão de acesso ao daemon falhar, use a configuração de acesso autorizada do seu ambiente; não altere permissões do socket indiscriminadamente.

### 6.2. Terminal A — testes e build

Na primeira execução ou quando o Java, dependências ou template mudarem:

```bash
mvn -f CatalogFunction/pom.xml clean test
sam validate --config-env efemera
sam build --config-env efemera
```

Espere 36 testes unitários na versão de referência, zero falhas, template válido e build bem-sucedido. O SAM prepara as classes e dependências no diretório `.aws-sam/build`. Não use o `template.yaml` histórico da raiz para implantar a arquitetura atual. Se já tiver um build atual, não é preciso reconstruir só por causa da expiração do login.

### 6.3. Terminal A — criar `env-local.json` (obrigatório)

Esta foi a correção que resolveu o HTTP 500 observado no laboratório. O template AWS usa `Fn::ImportValue` para `CATALOG_TABLE_NAME`; o SAM Local não resolveu esse valor na execução observada. A aplicação exige a variável antes de iniciar o handler.

Crie o arquivo **`env-local.json` na raiz do backend**, ao lado de `samconfig.toml`. Não o coloque dentro de `.aws-sam`, pois a pasta de build pode ser recriada. Se já criou o arquivo com os valores corretos, não precisa recriá-lo diariamente.

Conteúdo completo:

```json
{
    "CatalogFunction": {
        "CATALOG_TABLE_NAME": "catalog",
        "CATALOG_GSI_NAME": "GSI1",
        "POWERTOOLS_SERVICE_NAME": "WolfStoreCatalog",
        "POWERTOOLS_METRICS_NAMESPACE": "WolfStore",
        "POWERTOOLS_LOG_LEVEL": "INFO"
    }
}
```

Alternativa para criar pelo terminal, se o arquivo ainda não existir:

```bash
if [ ! -e env-local.json ]; then
    cat > env-local.json <<'JSON'
{
    "CatalogFunction": {
        "CATALOG_TABLE_NAME": "catalog",
        "CATALOG_GSI_NAME": "GSI1",
        "POWERTOOLS_SERVICE_NAME": "WolfStoreCatalog",
        "POWERTOOLS_METRICS_NAMESPACE": "WolfStore",
        "POWERTOOLS_LOG_LEVEL": "INFO"
    }
}
JSON
fi
jq . env-local.json
```

Esse arquivo contém apenas configuração funcional, nunca tokens ou chaves AWS. A seção `CatalogFunction` corresponde ao Logical ID da Lambda. Os valores são fornecidos localmente sem modificar o template de produção.

### 6.4. Terminal A — iniciar a API local

**Comando utilizado para solucionar o problema no laboratório:**

```bash
sam local start-api \
    --config-env efemera \
    --template .aws-sam/build/template.yaml \
    --env-vars env-local.json \
    --profile wolfstore-dev \
    --region us-east-1 \
    --warm-containers EAGER
```

Se em outra instalação o SAM não localizar `samconfig.toml` quando o template estiver em `.aws-sam/build`, especifique também `--config-file "$PWD/samconfig.toml"`. Esse ajuste é opcional e não foi necessário confirmar na execução reportada. A API usa a porta 3000 no loopback por padrão; não exponha a porta à rede.

| Opção | Responsabilidade |
|---|---|
| `--config-env efemera` | Seleciona ambiente SAM apropriado |
| `--template` | Usa o template do build |
| `--env-vars env-local.json` | Fornece as variáveis que o CloudFormation resolveria na AWS |
| `--profile wolfstore-dev` | Usa credenciais temporárias do desenvolvedor |
| `--region us-east-1` | Seleciona a região da tabela |
| `--warm-containers EAGER` | Inicializa/reutiliza o container Java |

Espere os endpoints:

```text
Mounting CatalogFunction at http://127.0.0.1:3000/catalog [GET]
Mounting CatalogFunction at http://127.0.0.1:3000/catalog/{id} [GET]
```

Mantenha este terminal aberto. Não execute somente `sam local start-api` sem o arquivo de ambiente. O SAM Local fornece credenciais temporárias da Developer Role ao container neste fluxo; não assume a Execution Role remota. A imagem Java pode exigir download no primeiro uso.

### 6.5. Terminal C — confirmar backend local antes do frontend

```bash
curl -fsS --max-time 45 http://127.0.0.1:3000/catalog | jq '{count, productsLength: (.products | length)}'
curl -fsS --max-time 45 http://127.0.0.1:3000/catalog/N001 | jq '{id,name,price,stock,specifications}'
curl -sS -i --max-time 45 http://127.0.0.1:3000/catalog/N999
```

Esperado: 60 produtos, detalhes de N001 e HTTP 404 para N999. Se o backend retornar 500 ou 502, observe o terminal A antes de iniciar Vue. Veja as soluções comprovadas na seção 13.2.

### 6.6. Terminal B — iniciar o frontend local

Encerre qualquer Vite executando no modo remoto. Entre no frontend:

```bash
cd "$HOME/Documentos/desenvolvimento/estudos/aws-serverless/vue-estudo/wolf-store"
pwd
ls -l package.json vite.config.ts
```

Se ainda não instalou as dependências, execute `npm ci`. Depois:

```bash
WOLFSTORE_CATALOG_API_URL=http://127.0.0.1:3000/catalog npm run dev
```

Espere `[WolfStore] Backend: http://127.0.0.1:3000/catalog` e abra `http://127.0.0.1:5173/`. Mantenha o terminal B aberto. Nenhum deploy será realizado por esse comando.

No terminal C, valide o proxy:

```bash
curl -fsS --max-time 45 http://127.0.0.1:5173/api/catalog | jq '{count, productsLength: (.products | length)}'
curl -fsS --max-time 45 http://127.0.0.1:5173/api/catalog/N001 | jq '.specifications'
```

Esperado: 60 produtos e seis especificações do notebook N001. No terminal A devem aparecer as invocações Java correspondentes. Isso comprova o caminho local; a stack efêmera, se existir, não participa dessas chamadas.

### 6.7. Alterar o código Java e renovar sessão

Ao modificar Java, pare SAM Local, execute os testes e `sam build --config-env efemera` novamente. Reinicie com o comando de 6.4. O arquivo `env-local.json` na raiz permanece disponível. O Vite pode continuar rodando; use Tentar novamente após restaurar a API. Mudanças Vue normalmente entram via HMR.

Se aparecer `LoginRefreshRequired`, `CreateOAuth2Token` ou `The refresh token has expired`, pare SAM Local, renove `aws login --profile wolfstore-login --region us-east-1`, valide `wolfstore-dev` e confirme GetItem conforme 4.5. Depois reinicie o comando completo de 6.4. Não precisa rebuild por causa de login. Não grave Access Keys permanentes.

## 7. Alternar ambientes e atualizar a URL

### 7.1. Remoto → local

1. Mantenha a stack permanente ativa e os dados preservados.
2. No terminal A (backend), valide login `wolfstore-dev`, Docker e o build; inicie SAM Local com `env-local.json` conforme 6.4.
3. Teste `http://127.0.0.1:3000/catalog` diretamente.
4. No terminal B (frontend), encerre Vite com `Ctrl+C` e execute:

```bash
WOLFSTORE_CATALOG_API_URL=http://127.0.0.1:3000/catalog npm run dev
```

Confirme o log local. A stack efêmera não precisa existir. Caso não vá utilizá-la mais, siga o encerramento controlado do capítulo 15.

### 7.2. Local → remoto

1. No terminal A, encerre SAM Local. Confira a stack efêmera, provisione se necessário e recupere a URL atual (capítulo 5).
2. Teste a API HTTPS diretamente com curl e confirme os 60 produtos.
3. No terminal B, encerre Vite com `Ctrl+C`. Na raiz do frontend, cole a URL atual:

```bash
read -r -p 'URL atual do CatalogApi: ' CATALOG_API_URL
printf '%s\n' "$CATALOG_API_URL"
```

Confirme o destino HTTPS correto e execute:

```bash
WOLFSTORE_CATALOG_API_URL="$CATALOG_API_URL" npm run dev
```

4. Confirme o log remoto, acesse o navegador e teste `/api/catalog`. O SAM Local deve permanecer desligado.

### 7.3. Alternativa — descobrir URL e iniciar no mesmo terminal

Com login `wolfstore-dev` válido e AWS CLI disponível, este bloco pode ser executado na raiz do **frontend**. Não faz deploy. A subshell impede que a variável fique exportada depois de encerrar o Vite.

```bash
(
    set -o pipefail
    CATALOG_API_URL=$(aws cloudformation describe-stacks \
        --stack-name wolfstore-stack-efemera \
        --profile wolfstore-dev --region us-east-1 \
        --query "Stacks[0].Outputs[?OutputKey=='CatalogApi'].OutputValue | [0]" \
        --output text) || exit 1
    [[ "$CATALOG_API_URL" == https://*/catalog ]] || { echo 'URL inválida; confira a stack'; exit 1; }
    curl -fsS --max-time 45 "$CATALOG_API_URL" | jq -e 'select(.count == 60 and (.products | length) == 60) | {count, productsLength: (.products | length)}' || exit 1
    WOLFSTORE_CATALOG_API_URL="$CATALOG_API_URL" npm run dev
)
```

### 7.4. Alternativa — arquivos .env e scripts do ZIP de referência

Caso a sua versão tenha `dev:local` e `dev:remote`, confira com `npm pkg get scripts`. O `dev:remote` utiliza modo `backend-remote`; para registrar a nova URL sem editar código, configure `.env.backend-remote.local` com a URL real:

```dotenv
WOLFSTORE_CATALOG_API_URL=https://SEU_API_ID.execute-api.us-east-1.amazonaws.com/Prod/catalog
```

Substitua `SEU_API_ID`; não execute o placeholder. Se estiver usando arquivos `.env`, remova overrides antigos do shell:

```bash
unset WOLFSTORE_CATALOG_API_URL
```

Só então use, se o script existir:

```bash
npm run dev:remote
```

O modo local equivalente é `npm run dev:local` com SAM Local em execução. Os scripts não provisionam AWS e não iniciam Docker. Em caso de dúvida, use `npm run dev` com a variável explícita, que é o procedimento principal deste manual.

## 8. Contrato REST

| Operação | URL no frontend | Resultado |
|---|---|---|
| Listar catálogo | `GET /api/catalog` | `ProductListResponse` |
| Consultar produto | `GET /api/catalog/N001` | `ProductDetails` |
| Produto inexistente | `GET /api/catalog/N999` | HTTP 404 |
| ID inválido | `GET /api/catalog/X001` | HTTP 400 no backend |

A listagem contém `count` e `products`. Cada produto tem `id`, `name`, `description`, `category`, `price`, `stock`, `imageUrl` e `tag` (opcional/nulo). A consulta individual acrescenta `specifications`, uma lista de pares `name` e `value`.

Exemplo reduzido da estrutura da listagem (uma unidade somente para ilustrar o contrato):

```json
{
  "count": 1,
  "products": [
    {
      "id": "N001",
      "name": "Notebook Wolf Air 14",
      "description": "Notebook de demonstração",
      "category": "Notebooks",
      "price": 3299,
      "stock": 12,
      "imageUrl": "/assets/products/n001.svg",
      "tag": "Novidade"
    }
  ]
}
```

A consulta individual retorna o objeto do produto diretamente, não um envelope `product`. Exemplo de `specifications`:

```json
[
  { "name": "Tela", "value": "14 polegadas Full HD" },
  { "name": "Memória RAM", "value": "8 GB" }
]
```

As categorias e IDs do catálogo atual:

| Categoria | IDs originais | GSI1PK (backend) |
|---|---|---|
| Notebooks | N001–N015 | CATEGORY#NOTEBOOKS |
| Monitores | M001–M015 | CATEGORY#MONITORS |
| Periféricos | P001–P015 | CATEGORY#PERIPHERALS |
| Smartphones | S001–S015 | CATEGORY#SMARTPHONES |

O cliente valida estrutura, tipos, categorias, IDs e duplicidade. Os caminhos de imagem devem ser SVG locais sob `/assets/products/`, conforme o contrato atual. Novos formatos de mídia ou categorias exigirão evolução do contrato. IDs são normalizados para maiúsculas; o cliente rejeita identificadores inválidos antes de chamar os detalhes. Os testes `curl` podem consultar o backend diretamente para verificar HTTP 400.

Não existe endpoint de escrita neste microserviço. Nenhum POST, PUT, PATCH ou DELETE é utilizado pelo frontend.

## 9. Organização do código

A árvore abaixo descreve o ZIP 1.1.0 de referência. A cópia local pode ter uma estrutura ou scripts diferentes; confira o Git e os arquivos reais antes de substituir qualquer módulo.

```text
base-wolf-store-frontend/
├── .env.example
├── .env.backend-local
├── .env.backend-remote
├── .gitignore
├── config/
│   └── catalogProxy.ts          # Validação da URL e reescrita do proxy
├── docs/
│   └── Apostila_...pdf          # Material histórico da versão original
├── public/
│   ├── favicon.svg
│   └── assets/
│       ├── wolf-mark.svg
│       └── products/            # 60 SVGs originais
├── src/
│   ├── assets/main.css
│   ├── components/
│   │   ├── AppHeader.vue
│   │   ├── AppFooter.vue
│   │   ├── CatalogStatus.vue
│   │   ├── ProductCard.vue
│   │   ├── CartItem.vue
│   │   └── CartSummary.vue
│   ├── services/catalogService.ts
│   ├── stores/
│   │   ├── productStore.ts
│   │   ├── cartStore.ts
│   │   └── orderStore.ts
│   ├── types/
│   │   ├── Product.ts
│   │   └── Order.ts
│   ├── router/index.ts
│   ├── utils/format.ts
│   ├── views/
│   │   ├── CatalogView.vue
│   │   ├── ProductDetailsView.vue
│   │   ├── CartView.vue
│   │   ├── CheckoutView.vue
│   │   └── ConfirmationView.vue
│   ├── App.vue
│   └── main.ts
├── tests/catalog.test.mjs
├── index.html
├── iniciar.sh
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

O antigo `src/data/products.ts` foi removido: o backend é agora a fonte de verdade, e não há fallback silencioso para produtos estáticos quando a API falha.

| Arquivo / módulo | Responsabilidade |
|---|---|
| `main.ts` | Cria Vue, instala Pinia e Router, monta a aplicação |
| `App.vue` | Inicia o carregamento e reconcilia o carrinho após sucesso |
| `catalogProxy.ts` | Valida destino, restringe HTTP e define rewrite |
| `vite.config.ts` | Carrega ambiente, registra proxy de dev (e de preview no ZIP de referência) |
| `catalogService.ts` | Fetch, timeout, cancelamento, contrato e erros |
| `productStore.ts` | Estado assíncrono, catálogo, busca, filtro e ordenação |
| `cartStore.ts` | Carrinho baseado no catálogo recebido; persistência de IDs/quantidades |
| `orderStore.ts` | Persistência local de pedidos fictícios |
| `CatalogStatus.vue` | Estados de carregamento, erro e nova tentativa |
| `CatalogView.vue` | Lista, filtros, atualização e notificação do carrinho |
| `ProductDetailsView.vue` | Consulta individual, descrição longa e ficha técnica |
| `ProductCard.vue` | Cartão de produto da listagem |
| `CartView.vue` | Revisão de produtos, quantidades e total |
| `CheckoutView.vue` | Formulário e confirmação de pedido simulado |
| `ConfirmationView.vue` | Consulta ao pedido local, sem backend de pedidos |
| `main.css` | Layout original e pequenos estilos para integração |

## 10. Fluxo do catálogo, detalhes e carrinho

### 10.1. Listagem

```mermaid
sequenceDiagram
    participant A as App.vue
    participant P as ProductStore
    participant S as CatalogService
    participant V as Vite Proxy
    participant B as WolfStoreCatalog
    A->>P: loadCatalog()
    P->>P: status = loading
    P->>S: fetchCatalog()
    S->>V: GET /api/catalog
    V->>B: GET /catalog (com stage se remoto)
    B-->>V: JSON products + count
    V-->>S: HTTP 200
    S->>S: Validar contrato
    S-->>P: ProductListResponse
    P->>P: status = ready
    P-->>A: Atualizar interface e reconciliar carrinho
```

A loja carrega os produtos na inicialização da SPA. `Atualizar catálogo` repete a consulta. As categorias, busca sem distinção de acentos, ordenação e paginação visual em grupos de 12 itens são calculadas sobre a resposta recebida. Alterar filtros não dispara consultas AWS adicionais.

### 10.2. Detalhes

Ao navegar para `/produto/N001`, `ProductDetailsView.vue` faz uma consulta independente a `GET /api/catalog/N001`. A página pode ser acessada diretamente pelo navegador. A resposta detalhada exibe a descrição completa e as especificações. Se o ID da rota mudar rapidamente, a chamada anterior é cancelada para evitar exibir o produto errado.

### 10.3. Estados assíncronos

| Estado | Interface | Comportamento |
|---|---|---|
| idle/loading | Indicador de carregamento | Aguarda a API |
| ready | Catálogo / carrinho disponíveis | Dados recebidos e validados |
| error | Mensagem e Tentar novamente | Nenhum fallback estático |
| produto inexistente | Mensagem de produto não encontrado | Resposta 404 ou ID inválido |
| lista vazia | Nenhum produto encontrado | HTTP 200 com `count: 0` válido |

### 10.4. Carrinho

O `localStorage` armazena somente IDs e quantidades em `wolf-store:cart:v1`. Os dados de produto para apresentação, preço e limite de estoque são obtidos do `ProductStore`. Ao carregar ou atualizar com sucesso o catálogo, produtos ausentes ou sem estoque são removidos do carrinho e quantidades acima do estoque são reduzidas; a interface informa a atualização. Uma falha de rede não apaga o carrinho persistido.

O checkout fica indisponível enquanto não houver catálogo carregado com sucesso. Os valores são calculados em centavos para evitar pequenas imprecisões de soma. O frete mantém a regra demonstrativa original: R$ 24,90 abaixo de R$ 299 e grátis a partir de R$ 299. O estoque é uma leitura da API, não uma reserva. O checkout não confirma estoque com uma transação nem decrementa DynamoDB. Para atualizar preços/estoque, use o botão de atualização do catálogo.

### 10.5. Checkout e confirmação

O checkout continua completamente simulado. Preencha apenas dados fictícios. O `OrderStore` salva o pedido no navegador (`wolf-store:orders:v1`) com status `SIMULATED`. Não há processamento de cartão, PIX ou boleto, nem criação de pedido AWS. A integração atual é exclusivamente de leitura do catálogo.

## 11. Comandos npm e build

Execute somente na raiz frontend. Antes de usar os scripts opcionais da tabela, confira `npm pkg get scripts`. O roteiro diário comprovado usa `npm run dev` e a variável explícita; os outros scripts são do ZIP de referência.

| Comando | Finalidade |
|---|---|
| `npm ci` | Instalação reproduzível |
| `npm run dev` | Vite padrão, destino local sem overrides |
| `npm run dev:local` | Vite modo backend-local |
| `npm run dev:remote` | Vite modo backend-remote |
| `npm run typecheck` | Checagem Vue/TypeScript sem emitir arquivos |
| `npm test` | Compila serviço/proxy e executa testes Node |
| `npm run build` | Typecheck + empacotamento em dist |
| `npm run preview:local` | Preview local do build com proxy SAM |
| `npm run preview:remote` | Preview local do build com proxy AWS |

```bash
npm run typecheck
npm test
npm run build
```

Os arquivos compilados ficam em `dist/`. Para testar o build sem HMR, apenas se os scripts de preview existirem e seu `vite.config.ts` configurar também `preview.proxy`:

```bash
npm run preview:remote
```

Abra http://127.0.0.1:4173/. Para consultar o backend SAM Local, utilize `npm run preview:local`.

O ZIP de referência tem um proxy de preview; a correção simplificada da seção 4.2 não o configura. Para usar preview na cópia corrigida, será necessário configurar `preview.proxy` e testar o build. Não use preview como substituto do roteiro `npm run dev` já validado. **Isso não significa que os arquivos estáticos `dist/` contenham um servidor proxy.** Em produção será necessário configurar um destino real para `/api/catalog`, conforme capítulo 16.

## 12. Testes automatizados e manuais

Os testes automatizados descritos a seguir pertencem ao ZIP de referência. Confirme que a pasta `tests/` e o script `test` existem na sua cópia; não confunda uma versão anterior com uma falha de teste. Os testes HTTP e visuais são aplicáveis aos dois ambientes.

### 12.1. Testes de serviço e proxy

```bash
npm test
```

Os testes em `tests/catalog.test.mjs` utilizam o test runner nativo Node.js e respostas HTTP simuladas. Não chamam AWS nem iniciam Vite, Lambda ou Docker. O compilador TypeScript emite os módulos testados em `.test-build/`, pasta ignorada pelo Git.

Cobertura de cenários:

| Grupo | Casos |
|---|---|
| Listagem | GET, contrato, catálogo vazio, quantidade incompatível, duplicidade |
| Detalhes | Normalização de ID, especificações, erro 404, ID inválido |
| Robustez | HTTP 500, falha de rede, tipo inválido, HTML indevido, cancelamento |
| Proxy | Modo local, stage AWS, preservação do ID/query, restrição de caminhos e URLs |

Resultado desta entrega: 17 testes aprovados usando Node 22.16.0 e TypeScript 5.8.3 disponíveis no ambiente de geração.

### 12.2. Testes HTTP reais pelo Vite

Com o frontend ativo:

```bash
curl -sS -w '\nHTTP %{http_code} | %{time_total}s\n' \
    -o /tmp/wolfstore-frontend-catalog.json http://127.0.0.1:5173/api/catalog
jq '{count, productsLength: (.products | length)}' /tmp/wolfstore-frontend-catalog.json
curl -fsS http://127.0.0.1:5173/api/catalog/N001 | jq
curl -sS -i http://127.0.0.1:5173/api/catalog/N999
curl -sS -i http://127.0.0.1:5173/api/catalog/X001
```

Contagem por categoria:

```bash
jq '.products | group_by(.category) | map({category: .[0].category, count: length})' \
    /tmp/wolfstore-frontend-catalog.json
```

Com o seed original intacto, são esperados 60 produtos e 15 por categoria. O frontend não força a quantidade 60 no código; aceita a quantidade informada e validada no contrato REST.

### 12.3. Checklist visual end-to-end

- [ ] Abrir catálogo e verificar 60 produtos, sem alterar o layout original.
- [ ] Conferir 15 itens em cada categoria.
- [ ] Pesquisar por notebook e ordenar por preço crescente/decrescente.
- [ ] Mostrar mais produtos; confirmar a paginação visual.
- [ ] Abrir N001 e conferir descrição, preço, estoque e seis especificações.
- [ ] Abrir `/produto/N001` diretamente ou atualizar a página de detalhes.
- [ ] Abrir `/produto/N999` e conferir o estado de produto inexistente.
- [ ] Adicionar ao carrinho, aumentar/diminuir quantidade, validar estoque e totais.
- [ ] Atualizar a página do carrinho e verificar preservação dos itens.
- [ ] Realizar checkout com dados fictícios e verificar a confirmação local.
- [ ] Simular indisponibilidade interrompendo o SAM Local; conferir erro e retry.
- [ ] Restaurar a API, clicar em Tentar novamente, conferir recuperação.
- [ ] Alternar entre os modos local e remoto; conferir o log de destino e as requisições.
- [ ] Executar `npm run build` e testar o preview.

### 12.4. Network no navegador

Abra DevTools (F12) → Network → Fetch/XHR. Filtre por `catalog`. Verifique Request URL, status, response, timing e tamanho da resposta. A URL visível no navegador será `http://127.0.0.1:5173/api/catalog`, mesmo no modo remoto, porque o Vite faz o encaminhamento no servidor.

## 13. Diagnóstico e observabilidade

| Sintoma | Verificação e ação |
|---|---|
| `npm ci` falha | Conferir internet, DNS, Node/npm e registry; preservar lockfile |
| Porta 5173 ocupada | Encerrar outra instância Vite; a porta é fixa por padrão |
| Porta 3000 ocupada | Verificar se SAM Local já está em execução |
| `ECONNREFUSED 127.0.0.1:3000` | No modo local: iniciar SAM Local. No remoto: proxy ainda aponta para local; corrigir Vite (4.2) |
| `Missing script: dev:remote` | Usar `npm run dev` com variável explícita; verificar `npm pkg get scripts` |
| `ENOENT .../backend/.../package.json` | npm executado no backend; entrar no diretório frontend (1.2) |
| HTTP 403 / Missing Authentication Token | Verificar URL, stage `/Prod`, rota e existência da API |
| HTTP 404 nos detalhes | ID não existe ou caminho incorreto; conferir resposta |
| HTTP 500/502/504 | Testar a API diretamente, ler terminal SAM ou logs Lambda; distinguir origem do erro |
| HTML em vez de JSON | Conferir proxy, caminho e endpoint real |
| Catálogo vazio | Verificar DynamoDB, carga inicial e GSI1; não inserir dados via frontend |
| Timeout na primeira consulta | Verificar cold start e relatórios da Lambda; não alterar limites sem medição |
| Preços/estoque desatualizados | Usar Atualizar catálogo; verificar backend e GSI1 |
| Imagem ausente | Verificar `imageUrl` e arquivo SVG correspondente em `public/assets/products` |
| ExpiredToken no SAM Local | Renovar login AWS e reiniciar SAM com Developer Role |
| `Required environment variable: CATALOG_TABLE_NAME` | Criar `env-local.json` e reiniciar SAM com `--env-vars`, seção 6.3 |
| CORS em hospedagem estática | Implementar estratégia de produção; Vite Proxy só existe em dev/preview |

### 13.1. Verificar a Lambda remota e o CloudWatch

Essas consultas são opcionais e exigem o perfil `admin`, conforme as políticas atuais do laboratório. Execute no terminal administrativo, não no navegador.

```bash
aws login --profile admin --region us-east-1
aws lambda get-function-configuration --function-name CatalogFunction \
    --profile admin --region us-east-1 \
    --query '{State:State,LastUpdateStatus:LastUpdateStatus,Runtime:Runtime,Memory:MemorySize,Timeout:Timeout}'
aws logs tail /aws/wolfstore/lambda/CatalogFunction \
    --since 10m --format short --profile admin --region us-east-1
```

Para acompanhar os logs durante a navegação:

```bash
aws logs tail /aws/wolfstore/lambda/CatalogFunction \
    --since 5m --follow --format short --profile admin --region us-east-1
```

As mensagens estruturadas incluem `operation`, `status_code`, `duration_ms`, `function_request_id` e `correlation_id`. As métricas EMF são `CatalogRequests`, `CatalogClientErrors` e `CatalogServerErrors`, no namespace `WolfStore` com dimensão `Service=WolfStoreCatalog`.

```bash
aws cloudwatch list-metrics --namespace WolfStore \
    --dimensions Name=Service,Value=WolfStoreCatalog \
    --profile admin --region us-east-1
```

Um trace ID nos logs não comprova que o X-Ray esteja coletando traces distribuídos. O active tracing não foi implantado nesta etapa. O README operacional do backend contém as consultas completas de observabilidade.

### 13.2. Erros reais do laboratório e respectivas soluções

Os cinco erros abaixo foram encontrados durante a integração. Não faça login, build, deploy, seed e reinstalação npm indiscriminadamente a cada erro. Identifique a camada responsável.

#### A — SAM Local retorna HTTP 502: sessão de login expirada

```text
LoginRefreshRequired: Your session has expired or credentials have changed.
CreateOAuth2Token: The refresh token has expired.
```

O frontend e o proxy encaminharam corretamente a requisição. A falha ocorreu antes de iniciar Java, durante a obtenção de credenciais pelo SAM. Pare SAM Local com `Ctrl+C`, na raiz backend:

```bash
aws login --profile wolfstore-login --region us-east-1
export AWS_PROFILE=wolfstore-dev
export AWS_REGION=us-east-1
aws sts get-caller-identity --profile wolfstore-dev --region us-east-1
aws dynamodb get-item --table-name catalog \
    --key '{"PK":{"S":"PRODUCT#N001"},"SK":{"S":"META"}}' \
    --profile wolfstore-dev --region us-east-1 --query 'Item.id.S'
```

Confirme a Developer Role e `N001`. Reinicie SAM pelo comando completo de 6.4, teste porta 3000 e clique em Tentar novamente. Não é necessário rebuild por causa de expiração de sessão.

#### B — SAM Local retorna HTTP 500: variável obrigatória ausente

```text
java.lang.ExceptionInInitializerError
Caused by: java.lang.IllegalStateException: Required environment variable: CATALOG_TABLE_NAME
```

O login já foi resolvido, mas o handler Java não inicializou. Forneça `env-local.json` da seção 6.3 e reinicie com `--env-vars env-local.json`. O usuário confirmou funcionamento após essa correção. Não troque `Fn::ImportValue` no template de produção nem remova a validação Java.

#### C — npm retorna Missing script: dev:remote

```text
npm error Missing script: "dev:remote"
```

A cópia atual não possui o atalho npm. Na pasta frontend, confirme `npm pkg get scripts` e use o comando `WOLFSTORE_CATALOG_API_URL=... npm run dev` conforme 5.5. Não instale pacotes ou reprovisione a AWS para criar esse atalho.

#### D — npm retorna ENOENT: package.json ausente

O comando foi executado na pasta `base-wolfstore-catalog-backend`, que é Java/Maven. Corrija o diretório:

```bash
cd "$HOME/Documentos/desenvolvimento/estudos/aws-serverless/vue-estudo/wolf-store"
pwd
ls -l package.json
```

Repita somente o comando npm do modo escolhido. Não crie um package.json no backend.

#### E — Vite retorna ECONNREFUSED 127.0.0.1:3000 no modo remoto

```text
[vite] http proxy error: /catalog
Error: connect ECONNREFUSED 127.0.0.1:3000
```

O backend AWS pode estar saudável; o Vite está apontando para o endereço local. Teste a URL AWS diretamente, confirme os 60 produtos, examine o `vite.config.ts` e aplique 4.2 se o proxy estiver fixo. Reinicie o Vite com a variável explícita de 5.5, confira o log HTTPS e mantenha SAM Local desligado. O funcionamento remoto foi confirmado pelo usuário após essa correção.

### 13.3. Diagnosticar de baixo para cima

| Camada | Teste | Resultado esperado |
|---|---|---|
| IAM / STS (administração ou SAM Local) | `aws sts get-caller-identity --profile wolfstore-dev --region us-east-1` | Developer Role correta |
| DynamoDB | GetItem e Query de 4.5 | N001 e 15 por categoria |
| API local | `curl -fsS http://127.0.0.1:3000/catalog` | JSON com 60 produtos |
| API remota | `curl -fsS "$CATALOG_API_URL"` (URL atual no mesmo terminal) | JSON com 60 produtos |
| Proxy Vite | `curl -fsS http://127.0.0.1:5173/api/catalog` | Mesmo contrato da API escolhida |
| SPA | DevTools → Network e tela do catálogo | HTTP 200, produtos e carrinho |

Se a API direta responde e o proxy não, concentre-se em Vite. Se ambos respondem e a tela não, veja contrato, console do navegador e ProductStore. Se a API direta falha, resolva backend antes de alterar Vue. Ao verificar portas em Ubuntu, use `ss -ltnp` e identifique o processo antes de encerrá-lo; não mate processos desconhecidos.


## 14. Segurança, dados e custos

- Não armazenar AWS Access Keys, Secret Keys, Session Tokens, senhas ou tokens de clientes no código/frontend, em arquivos `.env` ou `localStorage`.
- O frontend usa endpoints GET do catálogo público de demonstração. O proxy não adiciona autenticação nem substitui autorização no backend.
- Não ampliar políticas IAM para solucionar problemas de URL, CORS, proxy ou rede.
- Preserve a stack permanente e as proteções da tabela `catalog`.
- Os dois modos podem consultar dados reais do catálogo fictício. Não use dados pessoais verdadeiros no checkout.
- O catálogo de 60 produtos, preços, estoque e pedidos são demonstrativos. Não há transação financeira.
- Os servidores dev/preview escutam somente no loopback por padrão.
- Não desabilite TLS para o endpoint remoto nem exponha o servidor Vite na rede sem necessidade.
- O orçamento AWS de US$ 20 é um alerta, não um bloqueio automático de gastos.
- Não compartilhe logs não revisados ou credenciais do terminal.

Para limpar somente os dados demonstrativos desta loja, use DevTools → Application → Local Storage → origem `http://127.0.0.1:5173`, remova `wolf-store:cart:v1` e/ou `wolf-store:orders:v1`. Atualize a página. Isso não afeta DynamoDB. Os modos local e remoto compartilham o mesmo carrinho quando usam a mesma origem; o carrinho é reconciliado com o catálogo do destino recém-carregado. O preview na porta 4173 é outra origem e tem seu próprio armazenamento.

## 15. Rotina diária

### 15.1. Início do dia — checklist

- [ ] Escolher modo local ou remoto (capítulo 1).
- [ ] Confirmar diretórios backend e frontend, sem misturar comandos.
- [ ] Validar `wolfstore-dev` ou renovar `wolfstore-login` com MFA quando necessário.
- [ ] Confirmar stack permanente, tabela ativa e produtos (4.5).
- [ ] Provisionar a permanente e carregar dados somente se necessário (4.6–4.7).
- [ ] Se modo local: Docker, build atualizado, `env-local.json`, SAM Local (6).
- [ ] Se modo remoto: verificar a efêmera; criar/atualizar somente se necessário; obter URL atual (5).
- [ ] Testar API diretamente antes de iniciar Vue.
- [ ] Iniciar Vite no diretório frontend com `WOLFSTORE_CATALOG_API_URL` explícita.
- [ ] Conferir log do destino, proxy e navegador.

### 15.2. Durante o desenvolvimento

- Alterações Vue, Pinia e CSS: use HMR do Vite.
- Alterações em `.env` ou `vite.config.ts`: reinicie Vite.
- Alterações Java: execute testes e SAM Build no backend; reinicie SAM Local ou faça deploy efêmero conforme o modo.
- Execute typecheck, testes automatizados e build antes de versionar, se os scripts existirem.
- Não refaça seed, login ou deploy apenas para alternar o frontend. Verifique o estado atual primeiro.

### 15.3. Final do dia — parar os processos locais

1. No terminal B, pressione `Ctrl+C` para parar Vite.
2. No terminal A, se estiver executando SAM Local, pressione `Ctrl+C`.
3. Encerre qualquer `aws logs tail --follow` com `Ctrl+C`.
4. Se usou somente modo local e a efêmera não existe, pule para o logout em 15.7.
5. Se a efêmera existe e não é mais necessária, exclua-a de forma controlada (15.4–15.6). Preserve a permanente e os dados.

### 15.4. Inventariar a stack efêmera antes do SAM Delete

**Terminal A, backend, `wolfstore-dev`.** Confirme login/role na seção 4.4 antes de excluir. Se a efêmera não existe, não tente excluir uma stack diferente.

```bash
cd "$HOME/Documentos/desenvolvimento/estudos/aws-serverless/base-wolfstore/backend/base-wolfstore-catalog-backend"
aws sts get-caller-identity --profile wolfstore-dev --region us-east-1
aws cloudformation describe-stacks --stack-name wolfstore-stack-efemera \
    --profile wolfstore-dev --region us-east-1 \
    --query 'Stacks[0].{Name:StackName,Status:StackStatus,Role:RoleARN,Outputs:Outputs}'
aws cloudformation list-stack-resources --stack-name wolfstore-stack-efemera \
    --profile wolfstore-dev --region us-east-1 \
    --output json > /tmp/wolfstore-efemera-inventory.json
jq '.StackResourceSummaries[] | {LogicalResourceId,PhysicalResourceId,ResourceType}' \
    /tmp/wolfstore-efemera-inventory.json
```

Se a criação/atualização estiver em progresso, aguarde e confirme o estado. Guarde a identificação da API e o ARN da stack antes de excluir, no mesmo terminal:

```bash
DELETE_STACK_ID=$(aws cloudformation describe-stacks --stack-name wolfstore-stack-efemera \
    --profile wolfstore-dev --region us-east-1 --query 'Stacks[0].StackId' --output text)
DELETED_API_ID=$(jq -r '.StackResourceSummaries[] | select(.ResourceType=="AWS::ApiGateway::RestApi") | .PhysicalResourceId' \
    /tmp/wolfstore-efemera-inventory.json)
printf 'Stack: %s\nAPI: %s\n' "$DELETE_STACK_ID" "$DELETED_API_ID"
```

Não prossiga se algum valor estiver vazio ou incorreto. Preserve logs úteis antes de excluir o Log Group, sem copiar credenciais ou informações pessoais.

### 15.5. Excluir somente a stack efêmera

O bucket S3 é compartilhado entre as stacks. O `sam delete` pode tentar limpar artefatos; confirme cada prompt. Não autorize exclusão do bucket ou dos artefatos permanentes. Não use `--no-prompts`.

```bash
sam delete --config-env efemera \
    --stack-name wolfstore-stack-efemera \
    --profile wolfstore-dev --region us-east-1 \
    --s3-bucket wolfstore-sam-artifacts-186969931761-us-east-1 \
    --s3-prefix dev/wolfstore/catalog/efemera/
```

Confirme apenas a stack efêmera e a limpeza isolada do prefixo efêmero, se a CLI apresentar essa opção de forma inequívoca. Se a CLI tentar excluir o bucket compartilhado ou outro prefixo, cancele. Não amplie permissões IAM para contornar falha de exclusão de artefatos. O procedimento SAM Delete ainda não foi validado integralmente neste laboratório.

**Alternativa somente se necessária:** se o SAM Delete não permitir isolamento seguro da limpeza S3, consulte o estado da stack novamente. Se ainda existir e não estiver em exclusão, use a alternativa abaixo, que exclui somente a stack CloudFormation, sem limpar S3:

```bash
aws cloudformation delete-stack --stack-name wolfstore-stack-efemera \
    --profile wolfstore-dev --region us-east-1
```

A Service Role associada será utilizada pelo CloudFormation. Não faça login nela. Se a exclusão já começou, não execute o comando novamente. Em `DELETE_FAILED`, consulte eventos e analise a causa. Não exclua a permanente. Deixe a lifecycle do bucket tratar artefatos elegíveis, após verificar seu escopo no README backend.

### 15.6. Verificar a exclusão e a preservação dos dados

No mesmo terminal A, use o ARN capturado antes da exclusão:

```bash
aws cloudformation wait stack-delete-complete --stack-name "$DELETE_STACK_ID" \
    --profile wolfstore-dev --region us-east-1
```

Confirme que não há stack ativa com o nome efêmero. O registro histórico pode permanecer visível como `DELETE_COMPLETE`.

```bash
aws cloudformation describe-stacks --stack-name wolfstore-stack-efemera \
    --profile wolfstore-dev --region us-east-1
```

Espera-se mensagem de stack inexistente após exclusão concluída. `AccessDenied`, erro de sessão e erro de rede **não comprovam exclusão**. Para confirmar recursos físicos, faça somente inspeções com `admin` autenticado (4.6):

```bash
aws lambda get-function-configuration --function-name CatalogFunction \
    --profile admin --region us-east-1
aws apigateway get-rest-api --rest-api-id "$DELETED_API_ID" \
    --profile admin --region us-east-1
aws iam get-role --role-name WolfStoreCatalogApiExecutionRole --profile admin
aws logs describe-log-groups --log-group-name-prefix /aws/wolfstore/lambda/CatalogFunction \
    --profile admin --region us-east-1 \
    --query 'logGroups[?logGroupName==`/aws/wolfstore/lambda/CatalogFunction`].logGroupName'
```

Espera-se `ResourceNotFoundException` na Lambda, `NotFoundException` no API Gateway, `NoSuchEntity` na IAM Role e lista vazia para o Log Group. Se ainda existir algum recurso, investigue; não exclua recursos manualmente sem identificar o proprietário. Métricas históricas do CloudWatch podem continuar visíveis após remover a função; isso não significa que ela ainda esteja provisionada.

**Confirmação obrigatória:** repita os comandos da seção 4.5 com `wolfstore-dev`. A permanente deve continuar protegida e ativa, assim como `catalog`, GSI1 e os 60 produtos. O bucket compartilhado e as roles de desenvolvimento/provisionamento também devem permanecer. O próximo dia de desenvolvimento não exige recriar tabela nem executar seed.

### 15.7. Logout e limpeza de sessão

Faça logout depois das inspeções e da exclusão, não antes. Em qualquer terminal com AWS CLI:

```bash
aws logout --profile wolfstore-login
```

Se utilizou a sessão administrativa, encerre-a também:

```bash
aws logout --profile admin
```

Esses são os perfis de origem do login; `wolfstore-dev` e `wolfstore-seed` são perfis derivados por STS. O logout remove as credenciais locais de login, mas sessões STS já emitidas podem continuar válidas até expirar. Pare processos que receberam credenciais e não confunda logout local com revogação de sessões na AWS.

O cache padrão do login fica em `~/.aws/login/cache`, e o cache AssumeRole da CLI em `~/.aws/cli/cache`. Prefira o logout para limpar o primeiro. Nunca imprima o conteúdo dos arquivos de cache. Para remover o cache STS, somente se você aceitar afetar **todos os perfis que compartilham esse cache local** e já tiver encerrado os processos:

```bash
if [ -d "$HOME/.aws/cli/cache" ]; then
    read -r -p 'Limpar cache local STS de todos os perfis? Digite LIMPAR: ' ANSWER
    if [ "$ANSWER" = LIMPAR ]; then
        find "$HOME/.aws/cli/cache" -maxdepth 1 -type f -name '*.json' -delete
    fi
    unset ANSWER
fi
```

Não exclua `~/.aws/config`, `~/.aws/credentials` ou todo `~/.aws`. Se estiver usando cache personalizado, consulte o README backend e a configuração local. Não use `aws logout --all` como padrão: afeta outros projetos. Não apague o catálogo nem arquivos do projeto para limpar login.

Nos terminais utilizados, limpe as variáveis da sessão:

```bash
unset AWS_PROFILE AWS_DEFAULT_PROFILE AWS_REGION AWS_DEFAULT_REGION AWS_PAGER
unset AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY AWS_SESSION_TOKEN AWS_SECURITY_TOKEN
unset WOLFSTORE_CATALOG_API_URL CATALOG_API_URL CS_PERMANENT CS_EPHEMERAL
unset DELETE_STACK_ID DELETED_API_ID
```

Encerre também a sessão do console no navegador, se estiver terminando o trabalho. Se uma chamada STS ainda funcionar após logout, pode haver sessão temporária em cache ou outra cadeia de credenciais; não presuma que todas as sessões foram revogadas. A variável de frontend passada apenas ao comando `npm run dev` deixa de existir quando esse processo termina. O frontend não cria uma sessão AWS própria.

### 15.8. Checklist final

- [ ] Vite desligado.
- [ ] SAM Local desligado, se utilizado.
- [ ] Stack efêmera excluída, se não for mais necessária.
- [ ] Lambda, API, Execution Role e Log Group verificados, se houve exclusão.
- [ ] Stack permanente protegida e 60 produtos preservados.
- [ ] Custos e recursos remanescentes conferidos.
- [ ] Logout dos perfis de origem utilizados.
- [ ] Variáveis e caches locais tratados quando necessário.

## 16. Implantação futura no Amplify

O objetivo atual é frontend local com backend local/remoto. O Amplify Hosting ainda não foi configurado. A pasta `dist/` é uma SPA estática: `server.proxy` e `preview.proxy` são recursos dos servidores Vite, não do código JavaScript publicado.

Para a próxima fase, escolha explicitamente uma estratégia de produção:

- Proxy/rewrite de hospedagem ou camada reversa que encaminhe `/api/catalog` ao API Gateway, preservando `/Prod/catalog`; ou
- Cliente HTTP com URL pública absoluta e CORS devidamente configurado no API Gateway/Lambda para a origem real da SPA.

Valide também o fallback de SPA para rotas Vue como `/produto/N001`, segurança de autenticação/autorizações com Cognito quando aplicável e variáveis de build. Nenhuma dessas mudanças foi aplicada neste ZIP. Não publique o build atual em uma hospedagem estática esperando que o proxy Vite seja executado nela.

## 17. Alterações desta versão e status de validação

### Alterações

- Novo serviço REST com validação do contrato, timeout, cancelamento e mensagens de erro.
- Configuração local/remota por `WOLFSTORE_CATALOG_API_URL` e scripts npm.
- ProductStore assíncrono, detalhes reais e exibição de especificações técnicas.
- CartStore integrado ao catálogo recebido, com reconciliação e persistência local.
- Novos estados de loading/error/retry e botão Atualizar catálogo.
- Checkout simulado preservado e bloqueado enquanto o catálogo estiver indisponível.
- Remoção do catálogo estático do código de execução.
- Preservação das rotas, identidade visual, componentes existentes e 60 SVGs.
- Novo conjunto de 17 testes automatizados, scripts e este manual operacional.
- Versão do frontend incrementada para 1.1.0, mantendo as dependências do lockfile original.

### Resultados e limitações

| Validação | Estado |
|---|---|
| Contrato REST | Conferido com DTOs Java da referência e resultados HTTP reais fornecidos no laboratório |
| Compilação estrita do serviço e helper de proxy | Aprovada |
| Testes automatizados do serviço/proxy | 17/17 aprovados |
| Instalação completa de dependências | Bloqueada no ambiente de geração por DNS (EAI_AGAIN no registry.npmjs.org) |
| Vue TSC e Vite build completo | Pendentes por falta das dependências |
| Testes de UI em navegador | Catálogo, categorias e carrinho observados nas capturas de 02/12/2026; suíte visual completa ainda pendente |
| Proxy real com Vite e API AWS | Funcionamento confirmado pelo usuário após correção de vite.config.ts |
| SAM Local + DynamoDB remoto | Funcionamento confirmado pelo usuário após renovar login e fornecer env-local.json |
| Desprovisionamento efêmero | Roteiro documentado; validação integral ainda pendente |
| Backend AWS já testado no laboratório | 9 requisições com status esperados, 60 produtos e 3 métricas EMF confirmadas |

Os testes aprovados não substituem os testes end-to-end e o typecheck completo da cópia atualmente instalada. O usuário confirmou a integração nos dois modos; as capturas demonstram a interface, e os logs anteriores demonstram a API remota. Nesta revisão documental não executamos chamadas AWS nem build do frontend. A configuração Vite simplificada foi aplicada no computador do desenvolvedor; não presumimos que todos os scripts ou helpers do ZIP de referência estejam instalados. Não houve alterações no backend, nas políticas IAM ou nas stacks durante a revisão do README.

A apostila PDF original em `docs/` e a imagem `preview-produtos.png` foram preservadas como referências históricas do projeto antes da integração. Elas não descrevem necessariamente a arquitetura e as telas atualizadas; este README é a referência operacional da versão 1.1.0.

## 18. Referências

- Vue: https://vuejs.org/guide/introduction.html
- Pinia: https://pinia.vuejs.org/
- Vue Router: https://router.vuejs.org/
- Vite 6 — variáveis de ambiente e modos: https://v6.vite.dev/guide/env-and-mode.html
- Vite 6 — opções do servidor: https://v6.vite.dev/config/server-options.html
- AWS SAM Local Start API: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/sam-cli-command-reference-sam-local-start-api.html
- AWS CLI — login e logout: https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-sign-in.html
- AWS CLI — logout: https://docs.aws.amazon.com/cli/latest/reference/logout/
- AWS SAM — execução local e variáveis: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/serverless-sam-cli-using-start-api.html
- AWS SAM — configuração: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/serverless-sam-cli-config.html
- AWS SAM — exclusão: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/sam-cli-command-reference-sam-delete.html
- Manual operacional README.md do WolfStoreCatalog (projeto backend).

---

**WolfStore | WolfStoreCatalog — Java 25 · AWS Serverless · Vue 3**
