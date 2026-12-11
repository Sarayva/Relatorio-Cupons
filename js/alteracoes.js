// ==========================================
// MÓDULO JS: RELATÓRIO DE ALTERAÇÕES (O QUE MUDAR EM CADA TABELA)
// ==========================================
// Usa a mesma regra da Visão Geral: desconto "Espalhado" (2+ lojas e 3+ clientes)
// indica preço errado na tabela; "Concentrado" é caso pontual de cliente/loja.
//
// Nível da alteração, dentro de cada tabela:
//   - Categoria: a categoria está espalhada e 3+ produtos dela também estão,
//     ou o desconto se espalha pela categoria sem nenhum produto se destacar.
//   - Produto: a categoria está espalhada, mas só 1 ou 2 produtos dela estão.
// Tabela com uma loja só nunca teria 2 lojas: nela basta 3+ clientes
// (ou 3+ dias, quando a planilha não traz cliente).

const ALT_MIN_PRODUTOS_CATEGORIA = 3;
const ALT_MIN_CLIENTES = 3;
const ALT_MIN_DIAS_SEM_CLIENTE = 3;
const ALT_MIN_TABELAS = 3;
const ALT_MAX_CLIENTES_LISTADOS = 5;

const ORDEM_PRIORIDADE = { 'Alta': 0, 'Média': 1, 'Baixa': 2 };

function novoAcumuladoAlteracao() {
    return { itens: 0, qtd: 0, lojas: new Map(), clientes: new Set(), dias: new Set() };
}

function somarAlteracao(acc, reg) {
    acc.itens++;
    acc.qtd += reg.qtd;
    if (reg.cliente) acc.clientes.add(reg.cliente);
    if (reg.dia) acc.dias.add(reg.dia);
    if (!acc.lojas.has(reg.loja)) acc.lojas.set(reg.loja, { itens: 0, qtd: 0, clientes: new Set() });
    const l = acc.lojas.get(reg.loja);
    l.itens++;
    l.qtd += reg.qtd;
    if (reg.cliente) l.clientes.add(reg.cliente);
}

// Agrupa os registros em tabela -> categoria -> produto
function agruparParaAlteracoes(records) {
    const temCliente = records.some(r => getFieldValue(r, 'cliente'));
    const tabelas = {};

    records.forEach(r => {
        const num = getNumeroLoja(r);
        const tabela = getTabelaPorNumero(num);
        const cat = getFieldValue(r, 'categoria') || 'SEM CATEGORIA';
        const produto = getFieldValue(r, 'produto');
        const data = parseDateValue(getFieldValue(r, 'data'));
        const qtdRaw = getFieldValue(r, 'qtd');
        const reg = {
            qtd: qtdRaw !== null ? parseStrToNum(qtdRaw) : 0,
            loja: num ?? 'N/A',
            cliente: getFieldValue(r, 'cliente'),
            dia: data ? data.toISOString().split('T')[0] : null
        };

        if (!tabelas[tabela]) tabelas[tabela] = { categorias: {} };
        const t = tabelas[tabela];
        if (!t.categorias[cat]) t.categorias[cat] = { acc: novoAcumuladoAlteracao(), produtos: {} };
        const c = t.categorias[cat];
        somarAlteracao(c.acc, reg);

        if (produto) {
            const chave = getChaveProduto(r);
            if (!c.produtos[chave]) {
                c.produtos[chave] = {
                    chave,
                    nome: produto,
                    cod: getFieldValue(r, 'codProduto') || '',
                    fabricante: getFieldValue(r, 'fabricante') || '',
                    acc: novoAcumuladoAlteracao()
                };
            }
            somarAlteracao(c.produtos[chave].acc, reg);
        }
    });

    return { tabelas, temCliente };
}

function lojasDaTabela(nome) {
    return TABELAS_DESCONTO.tabelas.find(t => t.nome === nome)?.lojas.length || 0;
}

function ehEspalhadoNaTabela(acc, temCliente, lojasTabela) {
    if (lojasTabela === 1) {
        return temCliente ? acc.clientes.size >= ALT_MIN_CLIENTES : acc.dias.size >= ALT_MIN_DIAS_SEM_CLIENTE;
    }
    return acc.lojas.size >= 2 && (!temCliente || acc.clientes.size >= ALT_MIN_CLIENTES);
}

// Alta: metade ou mais das lojas da tabela, ou 3+ lojas por 3+ dias. Média: 3+ lojas ou 3+ dias.
function prioridadeAlteracao(acc, lojasTabela) {
    const lojas = acc.lojas.size;
    const dias = acc.dias.size;
    if ((lojas >= 2 && lojasTabela && lojas / lojasTabela >= 0.5) || (lojas >= 3 && dias >= 3)) return 'Alta';
    if (lojas >= 3 || dias >= 3) return 'Média';
    return 'Baixa';
}

// Classifica um agrupamento: alterações (categoria ou produto) e casos pontuais.
// SEM TABELA fica de fora: não há tabela para alterar (vai para Pendências).
function classificarAlteracoes(agrupado) {
    const { tabelas, temCliente } = agrupado;
    const alteracoes = [];
    const pontuais = [];
    // Produtos espalhados por tabela, mesmo quando a linha sai no nível categoria (para "Várias Tabelas")
    const produtosEspalhados = [];

    Object.entries(tabelas).forEach(([tabela, t]) => {
        if (tabela === SEM_TABELA) return;
        const lojasTabela = lojasDaTabela(tabela);

        Object.entries(t.categorias).forEach(([cat, c]) => {
            const produtos = Object.values(c.produtos);
            const catEspalhada = ehEspalhadoNaTabela(c.acc, temCliente, lojasTabela);
            const espalhados = catEspalhada ? produtos.filter(p => ehEspalhadoNaTabela(p.acc, temCliente, lojasTabela)) : [];
            espalhados.forEach(p => produtosEspalhados.push({ tabela, cat, p }));

            const nivelCategoria = catEspalhada &&
                (espalhados.length >= ALT_MIN_PRODUTOS_CATEGORIA || espalhados.length === 0);

            if (nivelCategoria) {
                alteracoes.push({
                    chave: `${tabela}|C|${cat}`, tabela, nivel: 'Categoria', categoria: cat,
                    produto: '', cod: '', fabricante: '',
                    produtosEspalhados: espalhados.length, produtosTotal: produtos.length,
                    acc: c.acc, lojasTabela, prioridade: prioridadeAlteracao(c.acc, lojasTabela)
                });
                return;
            }

            const chavesEspalhados = new Set(espalhados.map(p => p.chave));
            espalhados.forEach(p => alteracoes.push({
                chave: `${tabela}|P|${p.chave}`, tabela, nivel: 'Produto', categoria: cat,
                produto: p.nome, cod: p.cod, fabricante: p.fabricante,
                acc: p.acc, lojasTabela, prioridade: prioridadeAlteracao(p.acc, lojasTabela)
            }));
            produtos.filter(p => !chavesEspalhados.has(p.chave)).forEach(p => pontuais.push({
                tabela, categoria: cat, produto: p.nome, cod: p.cod, fabricante: p.fabricante, acc: p.acc
            }));
        });
    });

    return { alteracoes, pontuais, produtosEspalhados, temCliente };
}

// Situação entre os períodos: Persistente (2+), Nova (só no último), Só em <período>
// ou Só no acumulado (nenhum período sozinho chega ao critério, só a soma deles)
function situacaoNosPeriodos(chave, porPeriodo) {
    const presentes = porPeriodo.filter(p => p.chaves.has(chave)).map(p => p.nome);
    const total = porPeriodo.length;
    let situacao;
    if (presentes.length >= 2) situacao = 'Persistente';
    else if (presentes.length === 1 && presentes[0] === porPeriodo[total - 1].nome) situacao = 'Nova';
    else if (presentes.length === 1) situacao = `Só em ${presentes[0]}`;
    else situacao = 'Só no acumulado';
    return { situacao, periodos: `${presentes.length} de ${total}` };
}

function rotuloLoja(numero) {
    return numero === 'N/A' ? 'Loja N/A' : nomeLojaPorNumero(numero);
}

const ordenarLojasNum = (a, b) => (a === 'N/A') - (b === 'N/A') || a - b;

// records: registros já filtrados pelo filtro de tabela.
// periodos: [{ nome, registros }] em ordem cronológica; com 2+ marca a situação entre eles.
function calcularAlteracoes(records, periodos = []) {
    if (!temTabelasDesconto()) return null;

    const res = classificarAlteracoes(agruparParaAlteracoes(records));
    const comPeriodos = periodos.length >= 2;
    const porPeriodo = comPeriodos ? periodos.map(p => {
        const r = classificarAlteracoes(agruparParaAlteracoes(p.registros));
        const chaves = new Set(r.alteracoes.map(a => a.chave));
        // Uma categoria que num período sai por produto (e vice-versa) continua sendo a mesma alteração
        r.produtosEspalhados.forEach(({ tabela, cat, p: prod }) => {
            chaves.add(`${tabela}|P|${prod.chave}`);
            chaves.add(`${tabela}|C|${cat}`);
        });
        return { nome: p.nome, chaves };
    }) : [];

    // Tabelas na ordem do .txt
    const ordemTabela = new Map(TABELAS_DESCONTO.tabelas.map((t, i) => [t.nome, i]));

    const alteracoes = res.alteracoes.map(a => {
        const lojas = [...a.acc.lojas.keys()].sort(ordenarLojasNum);
        return {
            ...a,
            lojas,
            lojasTexto: lojas.map(rotuloLoja).join(', '),
            cobertura: a.lojasTabela ? lojas.length / a.lojasTabela : 0,
            clientes: a.acc.clientes.size,
            dias: a.acc.dias.size,
            itens: a.acc.itens,
            qtd: a.acc.qtd,
            ...(comPeriodos ? situacaoNosPeriodos(a.chave, porPeriodo) : {})
        };
    }).sort((a, b) => ordemTabela.get(a.tabela) - ordemTabela.get(b.tabela) ||
        ORDEM_PRIORIDADE[a.prioridade] - ORDEM_PRIORIDADE[b.prioridade] ||
        b.lojas.length - a.lojas.length || b.clientes - a.clientes || b.dias - a.dias || b.itens - a.itens);

    // Visão por loja: cada alteração repetida em cada loja onde o desconto apareceu
    const porLoja = [];
    alteracoes.forEach(a => a.acc.lojas.forEach((l, num) => porLoja.push({
        numero: num, loja: rotuloLoja(num), tabela: a.tabela, nivel: a.nivel, categoria: a.categoria,
        produto: a.produto, cod: a.cod, itens: l.itens, qtd: l.qtd, clientes: l.clientes.size,
        prioridade: a.prioridade, situacao: a.situacao
    })));
    porLoja.sort((a, b) => ordenarLojasNum(a.numero, b.numero) ||
        ORDEM_PRIORIDADE[a.prioridade] - ORDEM_PRIORIDADE[b.prioridade] || b.itens - a.itens);

    const variasTabelas = calcularVariasTabelas(alteracoes, res.produtosEspalhados, ordemTabela);

    const pontuais = res.pontuais.map(p => {
        const lojas = [...p.acc.lojas.keys()].sort(ordenarLojasNum);
        const clientes = [...p.acc.clientes];
        return {
            tabela: p.tabela, categoria: p.categoria, produto: p.produto, cod: p.cod, fabricante: p.fabricante,
            lojasTexto: lojas.map(rotuloLoja).join(', '),
            nLojas: lojas.length,
            clientesTexto: clientes.slice(0, ALT_MAX_CLIENTES_LISTADOS).join(', ') +
                (clientes.length > ALT_MAX_CLIENTES_LISTADOS ? ` (+${clientes.length - ALT_MAX_CLIENTES_LISTADOS})` : ''),
            nClientes: clientes.length,
            dias: p.acc.dias.size,
            itens: p.acc.itens,
            qtd: p.acc.qtd
        };
    }).sort((a, b) => ordemTabela.get(a.tabela) - ordemTabela.get(b.tabela) || b.itens - a.itens);

    return {
        alteracoes,
        porLoja,
        variasTabelas,
        pontuais,
        pendencias: listarLojasSemTabela(records),
        categoriasSemCodigo: categoriasSemCodigo(records),
        temCliente: res.temCliente,
        periodos: periodos.map(p => p.nome),
        comPeriodos
    };
}

// Categorias e produtos que pedem alteração em 3+ tabelas: indica preço base errado
function calcularVariasTabelas(alteracoes, produtosEspalhados, ordemTabela) {
    const grupos = {};
    const add = (chave, base, tabela, acc) => {
        if (!grupos[chave]) grupos[chave] = { ...base, tabelas: new Set(), lojas: new Set(), itens: 0 };
        const g = grupos[chave];
        g.tabelas.add(tabela);
        acc.lojas.forEach((_, n) => g.lojas.add(n));
        g.itens += acc.itens;
    };

    // Categoria entra quando tem alteração na tabela, em qualquer nível
    const catsPorTabela = {};
    alteracoes.forEach(a => {
        const k = `${a.tabela}|${a.categoria}`;
        if (catsPorTabela[k]) return;
        catsPorTabela[k] = true;
        add(`C|${a.categoria}`, { nivel: 'Categoria', categoria: a.categoria, produto: '', cod: '' }, a.tabela,
            a.nivel === 'Categoria' ? a.acc : somarAccs(alteracoes.filter(x => x.tabela === a.tabela && x.categoria === a.categoria).map(x => x.acc)));
    });
    produtosEspalhados.forEach(({ tabela, cat, p }) =>
        add(`P|${p.chave}`, { nivel: 'Produto', categoria: cat, produto: p.nome, cod: p.cod }, tabela, p.acc));

    return Object.values(grupos)
        .filter(g => g.tabelas.size >= ALT_MIN_TABELAS)
        .map(g => ({
            ...g,
            nTabelas: g.tabelas.size,
            tabelasTexto: [...g.tabelas].sort((a, b) => ordemTabela.get(a) - ordemTabela.get(b)).join(', '),
            nLojas: g.lojas.size
        }))
        .sort((a, b) => (a.nivel === 'Produto') - (b.nivel === 'Produto') || b.nTabelas - a.nTabelas || b.itens - a.itens);
}

function somarAccs(accs) {
    const total = novoAcumuladoAlteracao();
    accs.forEach(acc => {
        total.itens += acc.itens;
        acc.lojas.forEach((l, n) => { if (!total.lojas.has(n)) total.lojas.set(n, l); });
    });
    return total;
}

// ------------------------------------------
// EXPORTAÇÃO: "Exportar Alterações" (Excel só com o que mudar)
// ------------------------------------------

// Períodos do comparativo (selecionados ou todos), em ordem cronológica
function periodosParaAlteracoes() {
    if (typeof GLOBAL_SEMANAS_MAP === 'undefined') return [];
    const selecionados = GLOBAL_SELECTED_WEEKS.length ? GLOBAL_SELECTED_WEEKS : Object.keys(GLOBAL_SEMANAS_MAP);
    return ordenarPeriodos(selecionados.filter(k => GLOBAL_SEMANAS_MAP[k]), GLOBAL_SEMANAS_MAP)
        .map(k => ({ nome: k, registros: GLOBAL_SEMANAS_MAP[k].registros || [] }));
}

async function exportarAlteracoes() {
    if (!GLOBAL_RECORDS.length) return;
    if (!temTabelasDesconto()) {
        alert('Importe as tabelas de desconto (.txt) para gerar o relatório de alterações.');
        return;
    }

    const btn = document.getElementById('btn-export-alteracoes');
    const origText = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '⏳ Gerando alterações...';

    try {
        const res = calcularAlteracoes(GLOBAL_RECORDS, periodosParaAlteracoes());
        const workbook = new ExcelJS.Workbook();
        workbook.creator = 'FarmaPaulo - Análise de Cupons';
        workbook.created = new Date();
        const { HEADER_BG, TITLE_FONT, SUBTITLE_FONT, THIN_BORDER, formatHeaderRow, autoFitColumns } = criarEstiloExcel(workbook);

        const COR_PRIORIDADE = { 'Alta': 'FFC0392B', 'Média': 'FFB9770E', 'Baixa': 'FF566573' };
        const corPrioridade = v => COR_PRIORIDADE[v] || null;
        const corSituacao = v => v === 'Persistente' ? 'FFC0392B' : v === 'Nova' ? 'FF1F618D' : null;
        const LARGURA_MAX = 60;

        // Aba com cabeçalho, filtro e cor de fundo alternada a cada bloco (tabela ou loja).
        // colunasCor: { coluna: valor => argb } pinta o texto (prioridade, situação).
        const addAba = (nome, cabecalho, linhas, { formatos = {}, colunasCor = {}, colunasTexto = [], vazio = '' } = {}) => {
            const ws = workbook.addWorksheet(nome, { views: [{ state: 'frozen', xSplit: 1, ySplit: 1 }] });
            formatHeaderRow(ws.addRow(cabecalho));
            if (!linhas.length) {
                const row = ws.addRow([vazio]);
                row.getCell(1).font = { name: 'Segoe UI', size: 10, italic: true, color: { argb: 'FF566573' } };
                autoFitColumns(ws, new Set([2]));
                return ws;
            }
            ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: cabecalho.length } };
            let bloco = -1, anterior = null;
            linhas.forEach(({ grupo, valores }) => {
                const novo = grupo !== anterior;
                if (novo) { bloco++; anterior = grupo; }
                const row = ws.addRow(valores);
                const bg = bloco % 2 === 0 ? 'FFFFFFFF' : 'FFF2F4F7';
                for (let c = 1; c <= cabecalho.length; c++) {
                    const cell = row.getCell(c);
                    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
                    cell.font = { name: 'Segoe UI', size: 10, bold: c === 1 };
                    cell.border = { ...THIN_BORDER, ...(novo ? { top: { style: 'medium', color: { argb: 'FF922B21' } } } : {}) };
                    cell.alignment = { vertical: 'top', wrapText: colunasTexto.includes(c) };
                    if (formatos[c]) cell.numFmt = formatos[c];
                    const cor = colunasCor[c]?.(cell.value);
                    if (cor) cell.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: cor } };
                }
            });
            autoFitColumns(ws);
            ws.columns.forEach(col => { if (col.width > LARGURA_MAX) col.width = LARGURA_MAX; });
            return ws;
        };

        const comPer = res.comPeriodos;
        const colsPer = a => comPer ? [a.situacao, a.periodos] : [];
        const cabPer = comPer ? ['Situação nos Períodos', 'Períodos com Alteração'] : [];
        const acao = a => a.nivel === 'Categoria' ? 'Revisar preço da categoria' : 'Revisar preço do produto';
        const produtoTexto = a => a.nivel === 'Categoria'
            ? `(categoria inteira: ${a.produtosTotal} produto${a.produtosTotal === 1 ? '' : 's'} com desconto)`
            : a.produto;

        // RESUMO
        const wsResumo = workbook.addWorksheet('Resumo', { views: [{ showGridLines: false }] });
        wsResumo.mergeCells('A1:D1');
        const tit = wsResumo.getCell('A1');
        tit.value = 'ALTERAÇÕES NAS TABELAS DE DESCONTO';
        tit.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_BG } };
        tit.font = TITLE_FONT;
        tit.alignment = { vertical: 'middle', horizontal: 'center' };
        wsResumo.getRow(1).height = 36;
        wsResumo.mergeCells('A2:D2');
        const sub = wsResumo.getCell('A2');
        sub.value = 'Só o que precisa mudar: categorias e produtos com desconto espalhado em cada tabela';
        sub.font = SUBTITLE_FONT;
        sub.alignment = { horizontal: 'center' };

        const contar = p => res.alteracoes.filter(a => a.prioridade === p).length;
        const resumo = [
            ['Data de emissão', new Date().toLocaleDateString('pt-BR')],
            ['Período analisado', GLOBAL_EXPORT_DATA.periodoTexto || obterIdentificadorSemana(GLOBAL_RECORDS)],
            ...(comPer ? [['Períodos comparados', res.periodos.join('  |  ')]] : []),
            ['Tabelas de desconto', `${TABELAS_DESCONTO.tabelas.length} tabelas, ${totalLojasMapeadas()} lojas (importadas em ${fmtDataCurta(TABELAS_DESCONTO.importadoEm)})`],
            ['Filtro de tabela aplicado', FILTRO_TABELAS ? [...FILTRO_TABELAS].join(', ') : 'Nenhum (todas as tabelas)'],
            [],
            ['Alterações a fazer', res.alteracoes.length],
            ['   Prioridade alta', contar('Alta')],
            ['   Prioridade média', contar('Média')],
            ['   Prioridade baixa', contar('Baixa')],
            ['   Nível categoria', res.alteracoes.filter(a => a.nivel === 'Categoria').length],
            ['   Nível produto', res.alteracoes.filter(a => a.nivel === 'Produto').length],
            ...(comPer ? [['   Persistentes (2+ períodos)', res.alteracoes.filter(a => a.situacao === 'Persistente').length]] : []),
            [`Em ${ALT_MIN_TABELAS}+ tabelas (preço base)`, res.variasTabelas.length],
            ['Casos pontuais (não mudam a tabela)', res.pontuais.length],
            ['Lojas fora do .txt das tabelas', res.pendencias.length],
            ['Categorias sem código no cadastro', res.categoriasSemCodigo.length],
            [],
            ['Critério', `Alteração = desconto em 2+ lojas da tabela e para ${ALT_MIN_CLIENTES}+ clientes${res.temCliente ? '' : ' (planilha sem cliente: só lojas)'}. Tabela de 1 loja: ${ALT_MIN_CLIENTES}+ clientes.`],
            ['Nível', `Categoria quando ${ALT_MIN_PRODUTOS_CATEGORIA}+ produtos dela (ou nenhum isolado) estão espalhados; senão, os produtos.`],
            ['Prioridade', 'Alta: metade ou mais das lojas da tabela, ou 3+ lojas em 3+ dias. Média: 3+ lojas ou 3+ dias. Baixa: o resto.'],
            ...(comPer ? [['Situação', 'Persistente: 2+ períodos. Nova: só no último. Só no acumulado: nenhum período sozinho chega ao critério.']] : []),
            ['Valores', 'A planilha não traz preços: o relatório diz onde mudar, não de quanto.']
        ];
        let linha = 4;
        resumo.forEach(([rotulo, valor]) => {
            const row = wsResumo.getRow(linha++);
            if (rotulo === undefined) return;
            row.getCell(1).value = rotulo;
            row.getCell(2).value = valor;
            row.getCell(1).font = { name: 'Segoe UI', size: 10, bold: !String(rotulo).startsWith(' ') };
            row.getCell(2).font = { name: 'Segoe UI', size: 10 };
            row.getCell(2).alignment = { wrapText: true, vertical: 'top' };
        });
        wsResumo.getColumn(1).width = 38;
        wsResumo.getColumn(2).width = 100;

        // ALTERAÇÕES
        const cabAlt = ['Tabela de desconto', 'Prioridade', 'Nível', 'Ação', 'Cód. Categoria', 'Categoria', 'Produto', 'Cód. Interno', 'Fabricante',
            'Lojas onde apareceu', 'Lojas com Desconto', 'Lojas na Tabela', 'Cobertura', ...(res.temCliente ? ['Clientes'] : []),
            'Dias', 'Itens com Desconto', 'Qtd. Vendida', ...cabPer];
        const cc = res.temCliente ? 1 : 0;
        addAba('Alterações', cabAlt,
            res.alteracoes.map(a => ({
                grupo: a.tabela,
                valores: [a.tabela, a.prioridade, a.nivel, acao(a), codigoCategoriaExcel(a.categoria), a.categoria, produtoTexto(a), a.cod, a.fabricante,
                    a.lojasTexto, a.lojas.length, a.lojasTabela, a.cobertura, ...(res.temCliente ? [a.clientes] : []),
                    a.dias, a.itens, a.qtd, ...colsPer(a)]
            })), {
                formatos: { 8: '@', 11: '#,##0', 12: '#,##0', 13: '0%', [14 + cc]: '#,##0', [15 + cc]: '#,##0', [16 + cc]: '#,##0', ...(cc ? { 14: '#,##0' } : {}) },
                colunasCor: { 2: corPrioridade, [17 + cc]: corSituacao },
                colunasTexto: [7, 10],
                vazio: 'Nenhuma alteração: nenhuma categoria ou produto com desconto espalhado no período.'
            });

        // POR LOJA
        addAba('Por Loja',
            ['Loja', 'Tabela de desconto', 'Prioridade', 'Nível', 'Cód. Categoria', 'Categoria', 'Produto', 'Cód. Interno', 'Itens nesta Loja',
                'Qtd. nesta Loja', ...(res.temCliente ? ['Clientes nesta Loja'] : []), ...(comPer ? ['Situação nos Períodos'] : [])],
            res.porLoja.map(l => ({
                grupo: l.loja,
                valores: [l.loja, l.tabela, l.prioridade, l.nivel, codigoCategoriaExcel(l.categoria), l.categoria,
                    l.nivel === 'Categoria' ? '(categoria inteira)' : l.produto,
                    l.cod, l.itens, l.qtd, ...(res.temCliente ? [l.clientes] : []), ...(comPer ? [l.situacao] : [])]
            })), {
                formatos: { 8: '@', 9: '#,##0', 10: '#,##0', ...(cc ? { 11: '#,##0' } : {}) },
                colunasCor: { 3: corPrioridade, [11 + cc]: corSituacao },
                vazio: 'Nenhuma alteração no período.'
            });

        // VÁRIAS TABELAS
        addAba('Várias Tabelas',
            ['Nível', 'Cód. Categoria', 'Categoria', 'Produto', 'Cód. Interno', 'Nº Tabelas', 'Tabelas', 'Lojas', 'Itens com Desconto'],
            res.variasTabelas.map(v => ({
                grupo: v.nivel,
                valores: [v.nivel, codigoCategoriaExcel(v.categoria), v.categoria, v.nivel === 'Categoria' ? '(categoria inteira)' : v.produto,
                    v.cod, v.nTabelas, v.tabelasTexto, v.nLojas, v.itens]
            })), {
                formatos: { 5: '@', 6: '#,##0', 8: '#,##0', 9: '#,##0' },
                colunasTexto: [7],
                vazio: `Nenhuma categoria ou produto com alteração em ${ALT_MIN_TABELAS}+ tabelas: os problemas são de cada tabela, não do preço base.`
            });

        // CASOS PONTUAIS
        addAba('Casos Pontuais',
            ['Tabela de desconto', 'Cód. Categoria', 'Categoria', 'Produto', 'Cód. Interno', 'Fabricante', 'Lojas', 'Nº Lojas',
                ...(res.temCliente ? ['Clientes', 'Nº Clientes'] : []), 'Dias', 'Itens com Desconto', 'Qtd. Vendida'],
            res.pontuais.map(p => ({
                grupo: p.tabela,
                valores: [p.tabela, codigoCategoriaExcel(p.categoria), p.categoria, p.produto, p.cod, p.fabricante, p.lojasTexto, p.nLojas,
                    ...(res.temCliente ? [p.clientesTexto, p.nClientes] : []), p.dias, p.itens, p.qtd]
            })), {
                formatos: { 5: '@', 8: '#,##0', ...(res.temCliente ? { 10: '#,##0', 11: '#,##0', 12: '#,##0', 13: '#,##0' } : { 9: '#,##0', 10: '#,##0', 11: '#,##0' }) },
                colunasTexto: res.temCliente ? [7, 9] : [7],
                vazio: 'Nenhum caso pontual no período.'
            });

        // PENDÊNCIAS: lojas fora do .txt e categorias fora do cadastro de códigos
        addAba('Pendências', ['Tipo', 'Loja / Categoria', 'Pendência'], [
            ...res.pendencias.map(nome => ({ grupo: 'Loja', valores: ['Loja', nome, 'Loja com desconto na planilha, mas fora do .txt das tabelas'] })),
            ...res.categoriasSemCodigo.map(nome => ({ grupo: 'Categoria', valores: ['Categoria', nome, 'Categoria sem código no cadastro (js/categorias.js)'] }))
        ], { vazio: 'Nenhuma pendência: todas as lojas estão no .txt das tabelas e todas as categorias têm código.' });

        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `alteracoes tabelas ${obterIdentificadorSemana(GLOBAL_RECORDS)}.xlsx`;
        link.click();
        URL.revokeObjectURL(link.href);
    } catch (err) {
        console.error('Erro ao gerar o relatório de alterações:', err);
        alert('Ocorreu um erro ao gerar o relatório de alterações: ' + err.message);
    } finally {
        btn.disabled = false;
        btn.innerHTML = origText;
    }
}
