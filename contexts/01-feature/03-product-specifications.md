# 03 - Especificações técnicas no detalhe do produto

## Status

Implementada e validada em 28/11/2026.

## Contexto

O endpoint individual do catálogo passou a retornar características técnicas
específicas de cada produto:

```text
GET /catalog/{id}
```

```json
{
  "id": "P006",
  "name": "Fone Wolf Buds",
  "specifications": [
    { "name": "Tipo", "value": "Fone de ouvido" },
    { "name": "Conectividade", "value": "Bluetooth" },
    { "name": "Recursos adicionais", "value": "Estojo de carregamento" }
  ]
}
```

A primeira versão visual usava dados estáticos apenas para validar a posição e
o estilo da tabela abaixo da imagem. Esta evolução remove os dados de teste e
usa exclusivamente o contrato do backend.

## Modelo e contrato

`src/types/Product.ts` define:

```ts
interface ProductSpecification {
  name: string;
  value: string;
}
```

`Product.specifications` é opcional. Essa decisão mantém compatibilidade com a
listagem `GET /catalog`, que pode enviar somente os dados necessários aos cards.
A resposta individual completa o produto armazenado na Pinia.

Quando `specifications` estiver presente, `catalogService` exige:

- um array;
- cada item como objeto;
- `name` como string não vazia;
- `value` como string não vazia.

Uma estrutura inválida interrompe o parsing e segue o tratamento de erro já
existente na `productStore`.

## Fluxo de apresentação

```text
ProductDetailsView
  -> productStore.loadProductById(id)
  -> catalogService.getProductById(id)
  -> parseProduct()
  -> valida specifications
  -> atualiza productStore.products
  -> renderiza tabela reativa
```

`ProductDetailsView.vue` percorre `product.specifications` com `v-for`. O nome é
renderizado em um `th` com `scope="row"` e o valor em um `td`. A seção inteira
usa `v-if` e não aparece quando o campo estiver ausente ou vazio.

## Layout responsivo

A tabela fica abaixo da imagem, dentro da coluna visual esquerda do detalhe. Em
desktop, nome e valor ocupam duas colunas. Até 560 px, cada célula vira um bloco
para evitar texto comprimido e rolagem horizontal.

Os estilos ficam em `src/assets/main.css`, nas classes `details-media` e
`product-specifications`.

## Arquivos alterados

- `src/types/Product.ts`;
- `src/services/catalogService.ts`;
- `src/views/ProductDetailsView.vue`;
- `src/assets/main.css`.

## Critérios de aceite

1. O detalhe usa as especificações recebidas do backend.
2. Nenhuma especificação de teste permanece fixa no template.
3. Produtos sem especificações continuam abrindo normalmente.
4. Respostas com especificações malformadas são rejeitadas pelo serviço.
5. A tabela utiliza marcação semântica e se adapta a telas pequenas.
6. `npm run build` passa sem erros.

## Validação

- contrato conferido com `GET /catalog/P006`;
- checagem Vue/TypeScript concluída;
- build de produção concluído com sucesso.
