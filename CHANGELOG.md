# Changelog

Todas as mudanças relevantes deste projeto são registradas aqui.
O formato segue [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/)
e o versionamento segue [Semantic Versioning](https://semver.org/lang/pt-BR/).

A versão exibida na aplicação fica em `js/version.js`.

## [1.12.0] - 2026-12-17

### Adicionado
- Painel lateral com busca: o campo fixo abaixo do título filtra as
  linhas por produto, laboratório, loja ou qualquer coluna (sem
  diferenciar acento nem maiúsculas) e mostra "X de Y linhas".

### Alterado
- Painel lateral: os nomes das colunas ficam travados no topo ao rolar
  listas longas.

## [1.11.2] - 2026-12-17

### Corrigido
- Painel lateral: a quantidade "(1 un.)" não quebra mais no meio da
  linha; fica inteira e junto do nome do produto.
- Topo do painel lateral com o plural certo ("4 cupons · 8 unidades" em
  vez de "4 cupom(ns) · 8 unidade(s)").

## [1.11.1] - 2026-12-17

### Alterado
- Card "Top Lojas com Cupons" sem o "(Menos = Melhor)" no título; vale
  também para a imagem baixada.

## [1.11.0] - 2026-12-17

### Adicionado
- Botões de baixar (PNG) e copiar imagem em cada card de gráfico. A imagem
  leva título, gráfico e rodapé com o período e o filtro de tabela, nas
  cores do tema, em alta resolução (3×).

### Corrigido
- Nomes longos de categorias e produtos não são mais cortados nos
  gráficos: quebram em até duas linhas (Top Categorias, Top Produtos e
  Top Categorias do Comparativo).

## [1.10.1] - 2026-12-16

### Corrigido
- Filtro "Tabela de desconto" mostra os nomes curtos (PRIME, FLEX...), em
  uma linha, com "(fidelidade / limite)" uma vez só ao lado do título.
- Resumo Executivo indica o filtro de tabela ativo ("Filtro: PRIME"),
  também no texto copiado.
- Manchete do resumo não diz mais "sem nada fora do padrão" quando há
  vendedores acima da média.
- Com uma tabela só, o bloco "Tabelas de desconto" mostra uma frase com
  itens, lojas e alterações, em vez de uma barra única.

## [1.10.0] - 2026-12-16

### Alterado
- Resumo Executivo redesenhado: manchete, lista "O que fazer" com
  prioridade, barras das lojas acima do padrão (com marca da média) e
  das tabelas de desconto, e fatos de apoio. Clicar numa loja ou tabela
  abre o detalhe.
- "Itens com desconto por tabela" virou uma lista com barras: nomes
  curtos, alternância Total / Por loja, lojas atendidas, categorias
  principais, alterações sugeridas e as tabelas sem desconto no período.
- O detalhe abre num painel lateral que empurra o relatório para o lado,
  em vez de cobrir os dados. Fecha pelo X ou Esc.
- Logo maior no cabeçalho e na tela de abertura; a abertura ficou mais
  compacta e cabe em janelas menores.

### Corrigido
- Tela de abertura cortava o topo do logo em janelas baixas e a versão
  ficava por cima dos botões.
- Lista de cupons de uma loja só não repete mais a coluna Loja.

## [1.9.0] - 2026-12-16

### Adicionado
- Resumo Executivo: card "Tabelas de Desconto", com a tabela que teve
  mais itens com desconto, quantas alterações estão sugeridas (e quantas
  de prioridade alta) e o link para "Exportar Alterações".

### Alterado
- Parecer Gerencial montado com o que apareceu no período (lojas e
  vendedores acima do padrão, alterações de tabela, linha que concentra
  40%+ dos cupons), em tópicos. Avisa quando a base é pequena (menos de
  100 cupons ou 7 dias). Antes era sempre o mesmo texto.
- Alertas de concentração: um quadro só, com o mesmo critério do card
  "Concentração por Loja" (5+ cupons e 1,5× a média por loja), mostrando
  quantas vezes a média e o % da rede de cada loja. Antes eram um quadro
  por loja, com 10% do total como critério.

## [1.8.0] - 2026-12-16

### Adicionado
- Tabelas de desconto: o .txt aceita também o nome da tabela numa linha
  e as lojas na linha de baixo, separadas por " - " (ex.: `PRIME
  FIDELIDADE` / `03 - 04 - 06`). O formato `NOME; 3, 4, 6` continua
  valendo.
- Código da tabela entre parênteses no fim do nome, ex.: `PRIME
  FIDELIDADE (2447)`: sai do nome e aparece na lista de tabelas
  carregadas ("ver").

### Alterado
- Loja em mais de uma tabela não recusa mais o arquivo: as tabelas da
  loja viram um grupo só, ex.: "PRIME (FIDELIDADE / LIMITE)", para a
  loja não ser contada duas vezes.

## [1.7.0] - 2026-12-11

### Adicionado
- Botão "Exportar Alterações", na seção "Recorrência por Tabela de
  Desconto": Excel só com o que mudar em cada tabela de desconto, a
  partir da regra Espalhado (2+ lojas e 3+ clientes).
  - Alterações: tabela, nível (categoria inteira ou produto), lojas onde
    apareceu, cobertura na tabela, prioridade (alta, média, baixa) e,
    com vários períodos, se a alteração é persistente ou nova.
  - Por Loja: as mesmas alterações vistas por loja.
  - Várias Tabelas: o que pede alteração em 3+ tabelas (preço base).
  - Casos Pontuais: descontos de 1 loja ou 1–2 clientes, com loja e
    clientes, que não mudam a tabela.
  - Pendências: lojas da planilha fora do .txt das tabelas.
  - Tabela com uma loja só considera 3+ clientes.
- Código da categoria (cadastro em `js/categorias.js`, ligado pelo nome)
  em todo lugar com categoria: gráficos, resumo e detalhe das tabelas,
  matriz Categoria x Tabela, comparativo, Excel completo e relatório de
  alterações. Categorias sem código aparecem em Pendências.

## [1.6.0] - 2026-12-04

### Adicionado
- Comparativo: cada período mostra quantos dias tem, e a semana com
  menos de 7 dias aparece como "parcial" (tela, seletor e Excel).
- Comparativo: colunas "Cupons / Dia Útil" e "Evolução por Dia Útil",
  para comparar períodos de tamanhos diferentes (tela e Excel). A base
  são os dias úteis (seg. a sex.) com pelo menos um cupom, o que tira
  da conta fins de semana e feriados sem movimento.

### Corrigido
- Semanas de planilhas que atravessam o ano (ex.: 15/12 a 20/01)
  ficavam fora de ordem, com janeiro antes de dezembro.

## [1.5.0] - 2026-12-04

### Adicionado
- Detalhe da tabela de desconto (Visão Geral): clicar numa categoria
  abre os produtos dela na tabela; num produto ou numa loja, os cupons.
  Botão "← Voltar" para retornar ao nível anterior.
- Comparativo: clicar numa tabela de desconto abre categorias, lojas e
  produtos período a período, com variação. Clicar num número da
  matriz Categoria x Tabela abre os produtos daquela categoria na
  tabela.

## [1.4.1] - 2026-12-04

### Alterado
- Excel: a aba "Por Tabela" fica só com o resumo numérico. As
  categorias e os produtos de cada tabela passam para as abas
  "Por Tabela - Categorias" e "Por Tabela - Produtos", uma linha por
  item, com filtro e cor alternada por tabela.

## [1.4.0] - 2026-12-04

### Adicionado
- Excel: seção "Itens com desconto por tabela de desconto" no
  Comparativo Completo (itens por período, variação e categoria que
  mais cresceu), igual à da tela.
- Excel: gráfico de itens por tabela de desconto na aba "Gráficos".
- Excel: o Resumo Executivo mostra os períodos comparados, as tabelas
  de desconto carregadas e o filtro de tabela aplicado.
- Excel: a seção de vendedores do comparativo avisa quando mostra só
  os 20 primeiros.

### Corrigido
- Excel do comparativo mensal chamava os meses de "semana" (título,
  colunas e nome do arquivo). O nome do arquivo agora traz o ano.
- Primeira linha da evolução mostrava variação 0,0% em vez de "—".
- Coluna A muito larga no Resumo Executivo e no Comparativo Completo.

## [1.3.1] - 2026-12-04

### Alterado
- Comparativo mensal: o período aparece como data ("01/10/26 a 31/10/26")
  em vez do nome do arquivo ("tipo-desconto-20261001-20261031 (1)").

## [1.3.0] - 2026-12-04

### Adicionado
- Análise por tabela de desconto (PRIME, FLEX, POPULAR, cidades...):
  - Importação do .txt que liga cada loja à sua tabela
    (`NOME DA TABELA; 3, 4, 6, 7`), salvo no navegador. Arquivo com loja
    em mais de uma tabela é recusado.
  - Status "Tabelas carregadas em ... – N lojas" na tela inicial e no
    cabeçalho, com a lista tabela → lojas.
  - Filtro "Tabela de desconto" que vale para todo o painel.
  - Visão Geral: recorrência por tabela (gráfico e resumo) e detalhe com
    top categorias, produtos e ranking das lojas. Categorias marcadas como
    "Espalhado" (indica preço) ou "Concentrado" (caso de cliente/loja).
  - Comparativo: itens por tabela entre os períodos, com variação e a
    categoria que mais cresceu, e matriz Categoria x Tabela.
  - Excel: abas "Por Tabela" e "Tabela x Categoria" e coluna com a
    tabela de desconto nas abas com loja.
  - Aviso das lojas da planilha que não estão em nenhuma tabela.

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
