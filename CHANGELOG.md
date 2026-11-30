# Changelog

Todas as mudanças relevantes deste projeto são registradas aqui.
O formato segue [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/)
e o versionamento segue [Semantic Versioning](https://semver.org/lang/pt-BR/).

A versão exibida na aplicação fica em `js/version.js`.

## [1.2.2] - 2026-11-30

### Corrigido
- Coluna "EAN" saía vazia na aba "Por Produto" quando a planilha não traz
  esse dado. Agora ela só aparece quando há EAN.

## [1.2.1] - 2026-11-30

### Corrigido
- Produto, código e quantidade não eram lidos no relatório "Vendas e
  descontos por período", e o detalhe dos gráficos abria vazio.

## [1.2.0] - 2026-11-30

### Adicionado
- Suporte à planilha "Tipo de desconto": itens, produtos, recorrência no
  período e abas correspondentes no Excel.
- Detalhe de cupons e produtos ao clicar nos gráficos da Visão Geral.
- Colunas "Cód. Interno" e "EAN" na aba "Por Produto" do Excel.
- Execução em Docker.

### Alterado
- Indicadores em R$ ficam ocultos por padrão (`js/config.js`).
- Produtos passam a ser agrupados pelo código interno; sem ele, pelo nome.

### Corrigido
- Comparativo mensal entre 2 planilhas não abria.

## [1.1.0] - 2026-09-28

### Adicionado
- Versionamento da aplicação, exibido na tela inicial e no cabeçalho do painel.

### Alterado
- Tela inicial redimensionada para ocupar melhor telas grandes e largas.

### Corrigido
- Gráficos não eram exportados para a aba "Gráficos" do Excel quando a
  Visão Geral estava oculta.

## [1.0.0] - 2026-09-28

Primeira versão versionada: painel de cupons com análise semanal, comparativo
mensal entre 2 planilhas, resumo executivo e exportação para Excel.
