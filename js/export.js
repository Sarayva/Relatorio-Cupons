// ==========================================
// MÓDULO JS: EXPORTAÇÃO EXCEL (EXCELJS)
// ==========================================

function obterIdentificadorSemana(records) {
    if (!records || !records.length) return 'atual';

    // Usa a mesma deteccao de coluna de data da tela ("DataVenda", "Data", ...)
    let datasValidas = [];
    for (let r of records) {
        const d = parseDateValue(getFieldValue(r, 'data'));
        if (d) datasValidas.push(d);
    }

    if (datasValidas.length > 0) {
        datasValidas.sort((a, b) => a - b);
        let minDate = datasValidas[0];
        let maxDate = datasValidas[datasValidas.length - 1];

        const fmtDDMM = (d) => {
            let day = String(d.getDate()).padStart(2, '0');
            let month = String(d.getMonth() + 1).padStart(2, '0');
            return `${day}-${month}-${String(d.getFullYear()).slice(-2)}`;
        };

        let minStr = fmtDDMM(minDate);
        let maxStr = fmtDDMM(maxDate);

        if (minStr === maxStr) return minStr;
        return `${minStr} a ${maxStr}`;
    }

    return 'atual';
}

// Matriz Categoria x Tabela a partir da Visão Geral, no formato de compararTabelas (comparison.js)
function matrizDaVisaoGeral(porTabela) {
    const tabelas = porTabela.tabelas.map(tb => tb.nome);
    const porCat = {};
    porTabela.tabelas.forEach(tb => tb.categorias.forEach(c => {
        if (!porCat[c.nome]) porCat[c.nome] = { cat: c.nome, porTabela: {}, total: 0 };
        porCat[c.nome].porTabela[tb.nome] = c.itens;
        porCat[c.nome].total += c.itens;
    }));
    const linhas = Object.values(porCat).map(l => {
        const nTabelas = Object.keys(l.porTabela).length;
        return { ...l, nTabelas, destaque: nTabelas >= MATRIZ_MIN_TABELAS };
    }).sort((a, b) => b.nTabelas - a.nTabelas || b.total - a.total || a.cat.localeCompare(b.cat));
    return { tabelas, linhas };
}

// Estilo comum dos relatórios Excel: cabeçalho vermelho, zebra, bordas e largura automática
function criarEstiloExcel(workbook) {
    const HEADER_BG = 'FFC0392B';
    const HEADER_FONT = { name: 'Segoe UI', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    const TITLE_FONT = { name: 'Segoe UI', size: 15, bold: true, color: { argb: 'FFFFFFFF' } };
    const SUBTITLE_FONT = { name: 'Segoe UI', size: 10, italic: true, color: { argb: 'FF566573' } };
    const THIN_BORDER = {
        top: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        right: { style: 'thin', color: { argb: 'FFE5E7EB' } }
    };

    const formatHeaderRow = (row, height = 28) => {
        row.height = height;
        row.eachCell((cell) => {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_BG } };
            cell.font = HEADER_FONT;
            cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
            cell.border = {
                top: { style: 'thin', color: { argb: 'FFA6ACAF' } },
                left: { style: 'thin', color: { argb: 'FFA6ACAF' } },
                bottom: { style: 'medium', color: { argb: 'FF922B21' } },
                right: { style: 'thin', color: { argb: 'FFA6ACAF' } }
            };
        });
    };

    const applyZebraAndBorders = (sheet, startRow = 2) => {
        sheet.eachRow((row, rowNum) => {
            if (rowNum < startRow) return;
            const isEven = rowNum % 2 === 0;
            const bgColor = isEven ? 'FFFFFFFF' : 'FFF9F9FB';
            row.eachCell((cell) => {
                if (!cell.fill || !cell.fill.fgColor) {
                    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgColor } };
                }
                cell.border = THIN_BORDER;
                if (!cell.font || !cell.font.bold) {
                    cell.font = { name: 'Segoe UI', size: 10 };
                }
            });
        });
    };

    // ignorarLinhas: linhas de título de seção, que podem ocupar as células vazias ao lado
    const autoFitColumns = (sheet, ignorarLinhas = new Set()) => {
        sheet.columns.forEach(column => {
            let maxLength = 0;
            column.eachCell({ includeEmpty: true }, cell => {
                // Títulos mesclados ocupam várias colunas: não devem alargar só a primeira
                if (cell.isMerged || ignorarLinhas.has(Number(cell.row))) return;
                let val = cell.value;
                if (val !== null && val !== undefined) {
                    let str = typeof val === 'object' ? (val.result || JSON.stringify(val)) : String(val);
                    if (str.length > maxLength) maxLength = str.length;
                }
            });
            column.width = Math.max(maxLength + 5, 14);
        });
    };

    // Cria uma aba de ranking simples: cabecalho + linhas, com formatos por coluna (1-based)
    const addSheetTabela = (nome, cabecalho, linhas, formatos = {}) => {
        const ws = workbook.addWorksheet(nome, { views: [{ state: 'frozen', ySplit: 1 }] });
        formatHeaderRow(ws.addRow(cabecalho));
        linhas.forEach(valores => {
            const row = ws.addRow(valores);
            Object.entries(formatos).forEach(([col, fmt]) => { row.getCell(Number(col)).numFmt = fmt; });
        });
        applyZebraAndBorders(ws, 2);
        autoFitColumns(ws);
        return ws;
    };

    return { HEADER_BG, HEADER_FONT, TITLE_FONT, SUBTITLE_FONT, THIN_BORDER, formatHeaderRow, applyZebraAndBorders, autoFitColumns, addSheetTabela };
}

async function exportarExcelProfissional() {
    if (!GLOBAL_RECORDS.length) return;

    const btnExport = document.getElementById('btn-export');
    const origText = btnExport.innerHTML;
    btnExport.disabled = true;
    btnExport.innerHTML = '⏳ Gerando Excel Profissional...';

    try {
        const workbook = new ExcelJS.Workbook();
        workbook.creator = 'FarmaPaulo - Análise de Cupons';
        workbook.lastModifiedBy = 'FarmaPaulo';
        workbook.created = new Date();

        const { arrLojas, arrVend, arrCats, arrLinha, diaData, financeiroLoja, kpisQtd, tiposDesconto, recorrencia, periodoTexto, porTabela } = GLOBAL_EXPORT_DATA;
        const mostrarValores = APP_CONFIG.mostrarValores;
        // Comparativo mensal (2 planilhas): os períodos são meses, não semanas
        const ehMensal = typeof FONTE_DADOS !== 'undefined' && FONTE_DADOS?.modo === 'mensal';
        const totCupons = arrLojas.reduce((a, b) => a + b.q, 0);

        // Coluna "Tabela de desconto" nas abas com loja: só com o .txt das tabelas carregado
        const comTabela = !!porTabela;
        const colTabela = nome => comTabela ? [getTabelaPorNomeLoja(nome)] : [];
        const colTabelas = lojas => comTabela ? [listarTabelasDasLojas(lojas)] : [];
        const t = comTabela ? 1 : 0;

        const { HEADER_BG, HEADER_FONT, TITLE_FONT, SUBTITLE_FONT, THIN_BORDER, formatHeaderRow, applyZebraAndBorders, autoFitColumns, addSheetTabela } = criarEstiloExcel(workbook);

        // 1. ABA RESUMO EXECUTIVO
        const wsResumo = workbook.addWorksheet('Resumo Executivo', { views: [{ showGridLines: true }] });
        wsResumo.mergeCells('A1:E1');
        const titleCell = wsResumo.getCell('A1');
        titleCell.value = 'RELATÓRIO EXECUTIVO - ANÁLISE DE CUPONS E DESCONTOS';
        titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_BG } };
        titleCell.font = TITLE_FONT;
        titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
        wsResumo.getRow(1).height = 40;

        wsResumo.mergeCells('A2:E2');
        const subCell = wsResumo.getCell('A2');
        subCell.value = 'Farmácias São Paulo | Controle Gerencial de Descontos e Exceções Operacionais';
        subCell.font = SUBTITLE_FONT;
        subCell.alignment = { vertical: 'middle', horizontal: 'center' };
        wsResumo.getRow(2).height = 22;

        const sumVendidoStr = document.getElementById('kpi-vendido')?.innerText || 'R$ 0';
        const sumDescStr = document.getElementById('kpi-desconto')?.innerText || 'R$ 0';
        const sumMargemStr = document.getElementById('kpi-margem')?.innerText || 'R$ 0';

        // Com filtro de tabela, os números do relatório não são da rede inteira: deixa isso visível
        const ROTULO_FILTRO = 'Filtro de Tabela Aplicado';
        const kpis = [
            ['Data de Emissão do Relatório', new Date().toLocaleDateString('pt-BR')],
            ['Período das Vendas Analisadas', periodoTexto || 'Período Completo'],
            ...(ehMensal ? [['Períodos Comparados', `${FONTE_DADOS.nameA}  x  ${FONTE_DADOS.nameB}`]] : []),
            ...(comTabela ? [
                ['Tabelas de Desconto', `${TABELAS_DESCONTO.tabelas.length} tabelas, ${totalLojasMapeadas()} lojas (importadas em ${fmtDataCurta(TABELAS_DESCONTO.importadoEm)})`],
                [ROTULO_FILTRO, FILTRO_TABELAS ? [...FILTRO_TABELAS].join(', ') : 'Nenhum (todas as tabelas)']
            ] : []),
            ['Tipo de Desconto', tiposDesconto.length ? tiposDesconto.join(', ') : 'Não informado'],
            ['Total de Cupons Únicos Emitidos', totCupons],
            ...(kpisQtd.temQtd ? [['Itens Vendidos', kpisQtd.sumQtd]] : []),
            ...(kpisQtd.totalProdutos ? [['Produtos Distintos', kpisQtd.totalProdutos]] : []),
            ...(mostrarValores ? [
                ['Total Vendido Bruto', sumVendidoStr],
                ['Total Concedido em Descontos', sumDescStr],
                ['Margem Bruta Consolidada', sumMargemStr]
            ] : []),
            ['Lojas Ativas com Emissão', arrLojas.length],
            ['Vendedores com Concessão de Descontos', arrVend.length]
        ];

        let currRow = 4;
        kpis.forEach(([label, val]) => {
            const r = wsResumo.getRow(currRow);
            r.getCell(1).value = label;
            r.getCell(2).value = val;
            r.getCell(1).font = { name: 'Segoe UI', size: 10, bold: true };
            r.getCell(2).font = { name: 'Segoe UI', size: 10 };
            if (typeof val === 'number') r.getCell(2).numFmt = '#,##0';
            if (label === ROTULO_FILTRO && FILTRO_TABELAS) {
                [1, 2].forEach(c => {
                    r.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFCE5CD' } };
                    r.getCell(c).font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: 'FFB9770E' } };
                });
            }
            currRow++;
        });

        applyZebraAndBorders(wsResumo, 4);
        autoFitColumns(wsResumo);

        // 2. ABA POR LOJA
        const wsLojas = workbook.addWorksheet('Por Loja', { views: [{ state: 'frozen', ySplit: 1 }] });
        const hLojas = wsLojas.addRow(['Posição', 'Loja / Unidade', ...(comTabela ? ['Tabela de desconto'] : []), 'Qtd. Cupons', '% do Total na Rede', 'Status Operacional']);
        formatHeaderRow(hLojas);

        const mediaLoja = totCupons / (arrLojas.length || 1);
        arrLojas.forEach((l, idx) => {
            const pct = totCupons > 0 ? (l.q / totCupons) : 0;
            let statusText = 'Normal';
            let statusBg = 'FFD5F5E3';
            let statusFg = 'FF1E8449';

            if (pct > 0.10) {
                statusText = 'CRÍTICO (>10%)';
                statusBg = 'FFFADBD8';
                statusFg = 'FFC0392B';
            } else if (l.q > mediaLoja * 1.25) {
                statusText = 'ALERTA (Acima Média)';
                statusBg = 'FFFCE5CD';
                statusFg = 'FFB9770E';
            }

            const row = wsLojas.addRow([idx + 1, l.nome, ...colTabela(l.nome), l.q, pct, statusText]);
            row.getCell(3 + t).numFmt = '#,##0';
            row.getCell(4 + t).numFmt = '0.0%';

            const cellQtd = row.getCell(3 + t);
            const cellStatus = row.getCell(5 + t);

            cellQtd.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: statusBg } };
            cellQtd.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: statusFg } };

            cellStatus.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: statusBg } };
            cellStatus.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: statusFg } };
            cellStatus.alignment = { horizontal: 'center' };
        });

        applyZebraAndBorders(wsLojas, 2);
        autoFitColumns(wsLojas);

        // 3. ABA POR VENDEDOR
        const wsVend = workbook.addWorksheet('Por Vendedor', { views: [{ state: 'frozen', ySplit: 1 }] });
        const hVend = wsVend.addRow(['Posição', 'Vendedor', 'Qtd. Cupons', '% do Total', 'Status de Desempenho']);
        formatHeaderRow(hVend);

        const mediaVend = totCupons / (arrVend.length || 1);
        arrVend.forEach((v, idx) => {
            const pct = totCupons > 0 ? (v.q / totCupons) : 0;
            let statusText = 'Normal';
            let statusBg = 'FFD5F5E3';
            let statusFg = 'FF1E8449';

            if (v.q > mediaVend * 1.5) {
                statusText = 'ALERTA (Muito Acima Média)';
                statusBg = 'FFFADBD8';
                statusFg = 'FFC0392B';
            } else if (v.q > mediaVend * 1.1) {
                statusText = 'Atenção';
                statusBg = 'FFFCE5CD';
                statusFg = 'FFB9770E';
            }

            const row = wsVend.addRow([idx + 1, v.nome, v.q, pct, statusText]);
            row.getCell(3).numFmt = '#,##0';
            row.getCell(4).numFmt = '0.0%';

            const cellQtd = row.getCell(3);
            const cellStatus = row.getCell(5);

            cellQtd.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: statusBg } };
            cellQtd.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: statusFg } };

            cellStatus.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: statusBg } };
            cellStatus.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: statusFg } };
            cellStatus.alignment = { horizontal: 'center' };
        });

        applyZebraAndBorders(wsVend, 2);
        autoFitColumns(wsVend);

        // 4. ABA POR LINHA DE MEDICAMENTO
        const wsTipo = workbook.addWorksheet('Por Linha de Medicamento', { views: [{ state: 'frozen', ySplit: 1 }] });
        const hTipo = wsTipo.addRow(['Posição', 'Linha de Medicamento', 'Qtd. Cupons', '% do Total']);
        formatHeaderRow(hTipo);

        arrLinha.forEach((l, idx) => {
            const pct = totCupons > 0 ? (l.q / totCupons) : 0;
            const row = wsTipo.addRow([idx + 1, l.nome, l.q, pct]);
            row.getCell(3).numFmt = '#,##0';
            row.getCell(4).numFmt = '0.0%';
        });

        applyZebraAndBorders(wsTipo, 2);
        autoFitColumns(wsTipo);

        // 5. ABA POR DIA DA SEMANA
        const wsDia = workbook.addWorksheet('Por Dia da Semana', { views: [{ state: 'frozen', ySplit: 1 }] });
        const hDia = wsDia.addRow(['Dia da Semana', 'Média de Cupons / Dia', '% do Total']);
        formatHeaderRow(hDia);

        const sumMediaDia = diaData.reduce((a, b) => a + b.v, 0);

        diaData.forEach((d) => {
            const pct = sumMediaDia > 0 ? (d.v / sumMediaDia) : 0;
            const row = wsDia.addRow([d.n, d.v, pct]);
            row.getCell(2).numFmt = '#,##0.0';
            row.getCell(3).numFmt = '0.0%';
        });

        applyZebraAndBorders(wsDia, 2);
        autoFitColumns(wsDia);

        // 5b. ABA POR CATEGORIA
        addSheetTabela('Por Categoria',
            ['Posição', 'Cód. Categoria', 'Categoria', 'Qtd. Cupons', '% do Total'],
            arrCats.map((c, idx) => [idx + 1, codigoCategoriaExcel(c.nome), c.nome, c.q, totCupons > 0 ? c.q / totCupons : 0]),
            { 4: '#,##0', 5: '0.0%' });

        // 5c. ABAS DE PRODUTO E RECORRÊNCIA NO PERÍODO
        const totalDias = recorrencia.totalDias;
        const marcaRecorrente = item => isRecorrente(item, totalDias) ? 'RECORRENTE' : '';
        const listaLojas = lojas => lojas.join(', ');

        if (recorrencia.produtos.length) {
            // A coluna EAN so existe quando a planilha traz o dado
            const temEan = recorrencia.produtos.some(p => p.ean);
            const c = temEan ? 1 : 0;
            addSheetTabela('Por Produto',
                ['Posição', 'Cód. Interno', ...(temEan ? ['EAN'] : []), 'Produto', 'Fabricante', 'Linha', 'Qtd. Cupons', 'Itens Vendidos', `Dias com Desconto (de ${totalDias})`, 'Qtd. Lojas', 'Lojas', ...(comTabela ? ['Tabelas de desconto'] : []), 'Recorrência'],
                recorrencia.produtos.map((p, idx) => [idx + 1, p.cod, ...(temEan ? [p.ean] : []), p.nome, p.fabricante, p.linha, p.cupons, p.qtd, p.dias, p.lojas.length, listaLojas(p.lojas), ...colTabelas(p.lojas), marcaRecorrente(p)]),
                // Codigos como texto: evita notacao cientifica no Excel
                { 2: '@', ...(temEan ? { 3: '@' } : {}), [6 + c]: '#,##0', [7 + c]: '#,##0', [8 + c]: '#,##0', [9 + c]: '#,##0' });
        }

        addSheetTabela('Recorrência Vendedores',
            ['Posição', 'Vendedor', `Dias com Desconto (de ${totalDias})`, 'Qtd. Cupons', 'Itens Vendidos', 'Lojas', ...(comTabela ? ['Tabelas de desconto'] : []), 'Recorrência'],
            recorrencia.vendedores.map((v, idx) => [idx + 1, v.nome, v.dias, v.cupons, v.qtd, listaLojas(v.lojas), ...colTabelas(v.lojas), marcaRecorrente(v)]),
            { 3: '#,##0', 4: '#,##0', 5: '#,##0' });

        addSheetTabela('Recorrência Lojas',
            ['Posição', 'Loja', ...(comTabela ? ['Tabela de desconto'] : []), `Dias com Desconto (de ${totalDias})`, 'Qtd. Cupons', 'Itens Vendidos', 'Qtd. Vendedores', 'Recorrência'],
            recorrencia.lojas.map((l, idx) => [idx + 1, l.nome, ...colTabela(l.nome), l.dias, l.cupons, l.qtd, l.vendedores.length, marcaRecorrente(l)]),
            { [3 + t]: '#,##0', [4 + t]: '#,##0', [5 + t]: '#,##0', [6 + t]: '#,##0' });

        // 5d. ABAS POR TABELA DE DESCONTO (só com o .txt das tabelas carregado)
        if (comTabela) {
            addSheetTabela('Por Tabela',
                ['Posição', 'Tabela de desconto', 'Lojas na Tabela', 'Lojas com Desconto', 'Qtd. Cupons', 'Itens com Desconto', 'Qtd. Vendida', 'Itens por Loja'],
                porTabela.tabelas.map((tb, idx) => [idx + 1, tb.nome, tb.lojasTabela, tb.lojasAtivas, tb.cupons, tb.itens, tb.qtd, tb.itensPorLoja]),
                { 3: '#,##0', 4: '#,##0', 5: '#,##0', 6: '#,##0', 7: '#,##0', 8: '#,##0.0' });

            // Categorias e produtos de cada tabela, uma linha por item. A tabela se repete em
            // toda linha para o filtro do Excel funcionar; a cor de fundo muda a cada tabela.
            const temCliente = porTabela.temCliente;
            const addSheetBlocosTabela = (nome, cabecalho, linhas, formatos = {}, colunasCor = {}) => {
                const ws = workbook.addWorksheet(nome, { views: [{ state: 'frozen', xSplit: 1, ySplit: 1 }] });
                formatHeaderRow(ws.addRow(cabecalho));
                ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: cabecalho.length } };
                let bloco = -1, tabelaAnterior = null;
                linhas.forEach(({ tabela, valores }) => {
                    const novaTabela = tabela !== tabelaAnterior;
                    if (novaTabela) { bloco++; tabelaAnterior = tabela; }
                    const row = ws.addRow(valores);
                    const bg = bloco % 2 === 0 ? 'FFFFFFFF' : 'FFF2F4F7';
                    for (let c = 1; c <= cabecalho.length; c++) {
                        const cell = row.getCell(c);
                        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
                        cell.font = { name: 'Segoe UI', size: 10, bold: c === 1 };
                        cell.border = {
                            ...THIN_BORDER,
                            ...(novaTabela ? { top: { style: 'medium', color: { argb: 'FF922B21' } } } : {})
                        };
                        if (formatos[c]) cell.numFmt = formatos[c];
                        const cor = colunasCor[c]?.(cell.value);
                        if (cor) cell.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: cor } };
                    }
                });
                autoFitColumns(ws);
                return ws;
            };

            // Espalhado (várias lojas/clientes) indica preço; Concentrado indica caso de cliente/loja
            const corClasse = v => v === 'Espalhado' ? 'FFC0392B' : v === 'Concentrado' ? 'FF1F618D' : null;

            const linhasCat = [];
            porTabela.tabelas.forEach(tb => tb.categorias.forEach((c, idx) => linhasCat.push({
                tabela: tb.nome,
                valores: [tb.nome, idx + 1, codigoCategoriaExcel(c.nome), c.nome, c.itens, tb.itens ? c.itens / tb.itens : 0, c.qtd, c.cupons, c.lojas,
                    ...(temCliente ? [c.clientes] : []), c.classe]
            })));
            const cc = temCliente ? 1 : 0;
            addSheetBlocosTabela('Por Tabela - Categorias',
                ['Tabela de desconto', 'Pos.', 'Cód. Categoria', 'Categoria', 'Itens com Desconto', '% dos Itens da Tabela', 'Qtd. Vendida', 'Qtd. Cupons', 'Qtd. Lojas',
                    ...(temCliente ? ['Qtd. Clientes'] : []), 'Classificação'],
                linhasCat,
                { 5: '#,##0', 6: '0.0%', 7: '#,##0', 8: '#,##0', 9: '#,##0', ...(temCliente ? { 10: '#,##0' } : {}) },
                { [10 + cc]: corClasse });

            // Produtos na ordem tabela -> categoria (mesma ordem da aba de categorias) -> itens
            const linhasProd = [];
            porTabela.tabelas.forEach(tb => {
                const ordemCat = new Map(tb.categorias.map((c, i) => [c.nome, i]));
                [...tb.produtos]
                    .sort((a, b) => (ordemCat.get(a.topCategoria) ?? 1e9) - (ordemCat.get(b.topCategoria) ?? 1e9) ||
                        b.itens - a.itens || b.qtd - a.qtd || String(a.nome).localeCompare(String(b.nome)))
                    .forEach(p => linhasProd.push({
                        tabela: tb.nome,
                        valores: [tb.nome, codigoCategoriaExcel(p.topCategoria), p.topCategoria, p.cod, p.nome, p.fabricante || '', p.itens, p.qtd, p.cupons, p.lojas,
                            ...(temCliente ? [p.clientes] : [])]
                    }));
            });
            addSheetBlocosTabela('Por Tabela - Produtos',
                ['Tabela de desconto', 'Cód. Categoria', 'Categoria', 'Cód. Interno', 'Produto', 'Fabricante', 'Itens com Desconto', 'Qtd. Vendida', 'Qtd. Cupons', 'Qtd. Lojas',
                    ...(temCliente ? ['Qtd. Clientes'] : [])],
                linhasProd,
                // Código como texto: evita notação científica no Excel
                { 4: '@', 7: '#,##0', 8: '#,##0', 9: '#,##0', 10: '#,##0', ...(temCliente ? { 11: '#,##0' } : {}) });

            // Matriz do Comparativo (períodos selecionados); planilha sem datas usa o total da Visão Geral
            const periodosExp = (typeof GLOBAL_SELECTED_WEEKS !== 'undefined' && GLOBAL_SELECTED_WEEKS.length) ? GLOBAL_SELECTED_WEEKS : Object.keys(GLOBAL_SEMANAS_MAP);
            const matriz = (periodosExp.length && processarComparativoMultiSemanas(GLOBAL_SEMANAS_MAP, periodosExp)?.matrizCatTabela) || matrizDaVisaoGeral(porTabela);
            const wsMatriz = addSheetTabela('Tabela x Categoria',
                ['Cód. Categoria', 'Categoria', ...matriz.tabelas, 'Total Itens', 'Nº Tabelas', `Em ${MATRIZ_MIN_TABELAS}+ tabelas`],
                matriz.linhas.map(l => [codigoCategoriaExcel(l.cat), l.cat, ...matriz.tabelas.map(tb => l.porTabela[tb] || 0), l.total, l.nTabelas, l.destaque ? 'SIM' : '']),
                Object.fromEntries(Array.from({ length: matriz.tabelas.length + 2 }, (_, i) => [i + 3, '#,##0'])));
            // Categorias em 3+ tabelas em destaque, como na tela
            wsMatriz.eachRow((row, rowNum) => {
                if (rowNum === 1 || row.getCell(matriz.tabelas.length + 5).value !== 'SIM') return;
                [2, matriz.tabelas.length + 5].forEach(c => {
                    row.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFADBD8' } };
                    row.getCell(c).font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: 'FFC0392B' } };
                });
            });
        }

        // 6. ABA COMPARATIVO COMPLETO (LOJAS, VENDEDORES E LINHAS)
        const listaSemanasExp = Object.keys(GLOBAL_SEMANAS_MAP);
        if (listaSemanasExp.length >= 1) {
            const wsComp = workbook.addWorksheet('Comparativo Completo', { views: [{ showGridLines: true }] });
            const selWeeks = (typeof GLOBAL_SELECTED_WEEKS !== 'undefined' && GLOBAL_SELECTED_WEEKS.length) ? GLOBAL_SELECTED_WEEKS : listaSemanasExp;
            const compMultiRes = processarComparativoMultiSemanas(GLOBAL_SEMANAS_MAP, selWeeks);

            if (compMultiRes) {
                const sems = compMultiRes.semanasSelecionadas;

                // TÍTULO DO COMPARATIVO
                const colCount = sems.length + 2 + t;
                wsComp.mergeCells(1, 1, 1, colCount);
                const tCompCell = wsComp.getCell('A1');
                tCompCell.value = ehMensal
                    ? `RELATÓRIO COMPARATIVO MENSAL (${sems.join(' | ')})`
                    : `RELATÓRIO COMPARATIVO SEMANAL MULTI-BARRAS (${sems.join(' | ')})`;
                tCompCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_BG } };
                tCompCell.font = TITLE_FONT;
                tCompCell.alignment = { vertical: 'middle', horizontal: 'center' };
                wsComp.getRow(1).height = 36;

                let rIdx = 3;
                let nSecao = 1;
                const titulosSecao = new Set();

                // SEÇÃO 0: TABELA EVOLUTIVA SEMANAL
                const rHEvol = wsComp.getRow(rIdx);
                rHEvol.getCell(1).value = `${nSecao++}. ${ehMensal ? 'INDICADORES DE EVOLUÇÃO MENSAL' : 'INDICADORES DE EVOLUÇÃO SEMANAL'}`;
                rHEvol.getCell(1).font = { name: 'Segoe UI', size: 12, bold: true, color: { argb: 'FFC0392B' } };
                titulosSecao.add(rIdx);
                rIdx++;

                const hEvol = wsComp.getRow(rIdx);
                const colPeriodo = ehMensal ? 'Período' : 'Semana / Período';
                const colVariacao = ehMensal ? 'Variação vs Período Ant.' : 'Variação vs Sem. Ant.';
                hEvol.values = mostrarValores
                    ? [colPeriodo, 'Dias', 'Dias Úteis c/ Venda', 'Cupons Emitidos', 'Cupons / Dia Útil', 'Total Vendido (R$)', 'Desconto (R$)', '% Desconto', 'Margem Bruta (R$)', colVariacao, 'Variação por Dia Útil']
                    : [colPeriodo, 'Dias', 'Dias Úteis c/ Venda', 'Cupons Emitidos', 'Cupons / Dia Útil', colVariacao, 'Variação por Dia Útil'];
                formatHeaderRow(hEvol);
                rIdx++;

                compMultiRes.evolucaoSemanal.forEach((ev, idxEv) => {
                    const row = wsComp.getRow(rIdx);
                    // O 1º período não tem anterior para comparar: "—" em vez de 0,0%
                    const delta = idxEv === 0 ? '—' : (ev.deltaPrev ? ev.deltaPrev / 100 : 0);
                    // "Dias": número, ou "3 (parcial)" na semana com menos de 7 dias
                    const dias = ev.dias === null ? '—' : ev.parcial ? `${ev.dias} (parcial)` : ev.dias;
                    const porDia = ev.cuponsDia === null ? '—' : ev.cuponsDia;
                    const diasVenda = ev.diasUteisVenda === null ? '—' : ev.diasUteisVenda;
                    const deltaDia = ev.deltaDiaPrev === null ? '—' : ev.deltaDiaPrev / 100;
                    let colDelta;
                    if (mostrarValores) {
                        row.values = [ev.semana, dias, diasVenda, ev.cupons, porDia, ev.vendaTotal, ev.descontoTotal, ev.pctDesc / 100, ev.margemTotal, delta, deltaDia];
                        row.getCell(6).numFmt = 'R$ #,##0.00';
                        row.getCell(7).numFmt = 'R$ #,##0.00';
                        row.getCell(8).numFmt = '0.0%';
                        row.getCell(9).numFmt = 'R$ #,##0.00';
                        colDelta = 10;
                    } else {
                        row.values = [ev.semana, dias, diasVenda, ev.cupons, porDia, delta, deltaDia];
                        colDelta = 6;
                    }
                    [colDelta, colDelta + 1].forEach(c => {
                        row.getCell(c).numFmt = '+0.0%;-0.0%;0.0%';
                        if (typeof row.getCell(c).value !== 'number') row.getCell(c).alignment = { horizontal: 'center' };
                    });
                    row.getCell(2).alignment = { horizontal: 'center' };
                    row.getCell(3).alignment = { horizontal: 'center' };
                    if (ev.parcial) row.getCell(2).font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: 'FFB9770E' } };
                    row.getCell(4).numFmt = '#,##0';
                    row.getCell(5).numFmt = '#,##0.0';
                    rIdx++;
                });

                rIdx += 2;

                // SEÇÃO POR TABELA DE DESCONTO (como na tela; só com o .txt das tabelas carregado)
                if (compMultiRes.tabelas) {
                    const comparavel = sems.length >= 2;
                    const rHTab = wsComp.getRow(rIdx);
                    rHTab.getCell(1).value = `${nSecao++}. ITENS COM DESCONTO POR TABELA DE DESCONTO`;
                    rHTab.getCell(1).font = { name: 'Segoe UI', size: 12, bold: true, color: { argb: 'FFC0392B' } };
                    titulosSecao.add(rIdx);
                    rIdx++;

                    const hTab = wsComp.getRow(rIdx);
                    hTab.values = ['Tabela de desconto', ...sems.map(s => `Itens (${s})`), 'Total Itens',
                        `Variação %${sems.length > 2 ? ' (1º → último)' : ''}`, 'Categoria que mais cresceu'];
                    formatHeaderRow(hTab);
                    rIdx++;

                    const fmtN = n => Number(n || 0).toLocaleString('pt-BR');
                    compMultiRes.tabelas.forEach(tb => {
                        const row = wsComp.getRow(rIdx);
                        const v = tb.variacao;
                        const valVariacao = v === null ? '—' : v === Infinity ? 'novo' : v / 100;
                        const cat = tb.catMaisCresceu;
                        row.values = [tb.tabela, ...sems.map(s => tb.porSemana[s] || 0), tb.total, valVariacao,
                            cat ? `${rotuloCategoria(cat.cat)} (+${fmtN(cat.delta)}: ${fmtN(cat.de)} → ${fmtN(cat.para)})`
                                : (comparavel ? 'nenhuma cresceu' : '—')];
                        for (let c = 2; c <= sems.length + 2; c++) row.getCell(c).numFmt = '#,##0';
                        const cVar = row.getCell(sems.length + 3);
                        cVar.alignment = { horizontal: 'center' };
                        if (typeof valVariacao === 'number') cVar.numFmt = '+0.0%;-0.0%;0.0%';
                        // Mais itens com desconto = vermelho, menos = verde (mesmas cores da tela)
                        if (v === Infinity || v > 0 || v < 0) {
                            const cor = v > 0 ? 'FFC0392B' : 'FF1E8449';
                            cVar.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: cor } };
                        }
                        rIdx++;
                    });

                    rIdx += 2;
                }

                // SEÇÃO 1: COMPARATIVO POR LOJA
                const rHLoja = wsComp.getRow(rIdx);
                rHLoja.getCell(1).value = `${nSecao++}. TABELA COMPARATIVA POR LOJA / UNIDADE`;
                rHLoja.getCell(1).font = { name: 'Segoe UI', size: 12, bold: true, color: { argb: 'FFC0392B' } };
                titulosSecao.add(rIdx);
                rIdx++;

                const hCompLojas = wsComp.getRow(rIdx);
                hCompLojas.values = ['Loja / Unidade', ...(comTabela ? ['Tabela de desconto'] : []), ...sems.map(s => `Cupons (${s})`), 'Total Cupons'];
                formatHeaderRow(hCompLojas);
                rIdx++;

                compMultiRes.lojas.forEach(l => {
                    const row = wsComp.getRow(rIdx);
                    row.values = [l.loja, ...colTabela(l.loja), ...sems.map(s => l.porSemana[s] || 0), l.total];
                    for (let c = 2 + t; c <= sems.length + 2 + t; c++) {
                        row.getCell(c).numFmt = '#,##0';
                    }
                    rIdx++;
                });

                rIdx += 2;

                // SEÇÃO 2: COMPARATIVO POR VENDEDOR
                const rHVend = wsComp.getRow(rIdx);
                const LIMITE_VEND = 20;
                const totVendComp = compMultiRes.vendedores.length;
                rHVend.getCell(1).value = `${nSecao++}. TABELA COMPARATIVA POR VENDEDOR` +
                    (totVendComp > LIMITE_VEND ? ` (TOP ${LIMITE_VEND} DE ${totVendComp}; LISTA COMPLETA NA ABA "POR VENDEDOR")` : '');
                rHVend.getCell(1).font = { name: 'Segoe UI', size: 12, bold: true, color: { argb: 'FFC0392B' } };
                titulosSecao.add(rIdx);
                rIdx++;

                const hCompVend = wsComp.getRow(rIdx);
                hCompVend.values = ['Vendedor', ...sems.map(s => `Cupons (${s})`), 'Total Cupons'];
                formatHeaderRow(hCompVend);
                rIdx++;

                compMultiRes.vendedores.slice(0, LIMITE_VEND).forEach(v => {
                    const row = wsComp.getRow(rIdx);
                    row.values = [v.vend, ...sems.map(s => v.porSemana[s] || 0), v.total];
                    for (let c = 2; c <= sems.length + 2; c++) {
                        row.getCell(c).numFmt = '#,##0';
                    }
                    rIdx++;
                });

                rIdx += 2;

                // SEÇÃO 3: COMPARATIVO POR LINHA DE MEDICAMENTO
                const rHLinha = wsComp.getRow(rIdx);
                rHLinha.getCell(1).value = `${nSecao++}. TABELA COMPARATIVA POR LINHA DE MEDICAMENTO`;
                rHLinha.getCell(1).font = { name: 'Segoe UI', size: 12, bold: true, color: { argb: 'FFC0392B' } };
                titulosSecao.add(rIdx);
                rIdx++;

                const hCompLinha = wsComp.getRow(rIdx);
                hCompLinha.values = ['Linha de Medicamento', ...sems.map(s => `Cupons (${s})`), 'Total Cupons'];
                formatHeaderRow(hCompLinha);
                rIdx++;

                compMultiRes.linhas.forEach(ln => {
                    const row = wsComp.getRow(rIdx);
                    row.values = [ln.linha, ...sems.map(s => ln.porSemana[s] || 0), ln.total];
                    for (let c = 2; c <= sems.length + 2; c++) {
                        row.getCell(c).numFmt = '#,##0';
                    }
                    rIdx++;
                });

                applyZebraAndBorders(wsComp, 4);
                autoFitColumns(wsComp, titulosSecao);
            }
        }

        // 7. ABA GRÁFICOS
        const wsGraficos = workbook.addWorksheet('Gráficos', { views: [{ showGridLines: true }] });

        const getExportableChartImage = (canvas) => {
            if (!canvas || !canvas.width || !canvas.height) return null;
            try {
                const tempCanvas = document.createElement('canvas');
                tempCanvas.width = canvas.width;
                tempCanvas.height = canvas.height;
                const ctx = tempCanvas.getContext('2d');

                const isDark = !document.body.classList.contains('light-theme');
                ctx.fillStyle = isDark ? '#181818' : '#ffffff';
                ctx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
                ctx.drawImage(canvas, 0, 0);
                return tempCanvas.toDataURL('image/png');
            } catch (e) {
                console.warn('Não foi possível obter imagem do gráfico:', canvas.id, e);
                return null;
            }
        };

        // Renderiza o gráfico num canvas fora da tela com tamanho fixo: o canvas
        // original fica 0x0 quando a aba Visão Geral está oculta (display: none)
        const CHART_EXPORT_W = 590;
        const CHART_EXPORT_H = 320;
        const renderChartForExport = (chartId) => {
            const liveChart = chartsObj[chartId];
            if (!liveChart) return null;

            const holder = document.createElement('div');
            holder.style.cssText = `position:fixed;left:-10000px;top:0;width:${CHART_EXPORT_W}px;height:${CHART_EXPORT_H}px;`;
            const canvas = document.createElement('canvas');
            canvas.width = CHART_EXPORT_W;
            canvas.height = CHART_EXPORT_H;
            holder.appendChild(canvas);
            document.body.appendChild(holder);

            let tmpChart = null;
            try {
                const cfg = liveChart.config;
                tmpChart = new Chart(canvas, {
                    type: cfg.type,
                    data: {
                        labels: [...cfg.data.labels],
                        datasets: cfg.data.datasets.map(ds => ({ ...ds, data: [...ds.data] }))
                    },
                    options: {
                        ...cfg.options,
                        responsive: false,
                        maintainAspectRatio: false,
                        animation: false,
                        devicePixelRatio: 2
                    }
                });
                return getExportableChartImage(tmpChart.canvas);
            } catch (e) {
                console.warn('Não foi possível renderizar o gráfico para exportação:', chartId, e);
                return null;
            } finally {
                if (tmpChart) tmpChart.destroy();
                holder.remove();
            }
        };

        const listaGraficos = [
            { id: 'chartLojas', title: 'Ranking de Cupons por Loja' },
            { id: 'chartVend', title: 'Top Vendedores com Mais Cupons' },
            { id: 'chartCat', title: 'Distribuição por Categoria de Produto' },
            { id: 'chartLinhas', title: 'Distribuição por Linha de Medicamentos' },
            { id: 'chartDias', title: 'Média de Cupons por Dia da Semana' },
            { id: 'chartProdutos', title: 'Top Produtos com Desconto' },
            ...(comTabela && chartsObj.chartTabelas ? [{ id: 'chartTabelas', title: 'Itens com Desconto por Tabela (nº de lojas · itens por loja)' }] : []),
            ...(mostrarValores ? [{ id: 'chartFin', title: 'Análise Financeira: Vendido vs Margem vs Desconto' }] : [])
        ];
        // Numera e agrupa de 2 em 2 (esquerda/direita)
        const chartPairs = [];
        listaGraficos.forEach((g, i) => {
            const item = { ...g, title: `${i + 1}. ${g.title}` };
            if (i % 2 === 0) chartPairs.push([item]); else chartPairs[chartPairs.length - 1].push(item);
        });

        let startRow = 1;

        for (const pair of chartPairs) {
            const leftChart = pair[0];
            const rightChart = pair[1];

            if (leftChart) {
                const cellL = wsGraficos.getCell(`A${startRow}`);
                cellL.value = leftChart.title;
                cellL.font = { name: 'Segoe UI', size: 11, bold: true, color: { argb: 'FF000000' } };

                const imgDataL = renderChartForExport(leftChart.id);
                if (imgDataL) {
                    const imageIdL = workbook.addImage({ base64: imgDataL, extension: 'png' });
                    wsGraficos.addImage(imageIdL, {
                        tl: { col: 0, row: startRow },
                        ext: { width: CHART_EXPORT_W, height: CHART_EXPORT_H }
                    });
                }
            }

            if (rightChart) {
                const cellR = wsGraficos.getCell(`O${startRow}`);
                cellR.value = rightChart.title;
                cellR.font = { name: 'Segoe UI', size: 11, bold: true, color: { argb: 'FF000000' } };

                const imgDataR = renderChartForExport(rightChart.id);
                if (imgDataR) {
                    const imageIdR = workbook.addImage({ base64: imgDataR, extension: 'png' });
                    wsGraficos.addImage(imageIdR, {
                        tl: { col: 14, row: startRow },
                        ext: { width: CHART_EXPORT_W, height: CHART_EXPORT_H }
                    });
                }
            }

            wsGraficos.getRow(startRow).height = 20;
            startRow += 19;
        }

        const semanaId = obterIdentificadorSemana(GLOBAL_RECORDS);
        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `relatorio ${ehMensal ? 'mensal' : 'semana'} ${semanaId}.xlsx`;
        link.click();
        URL.revokeObjectURL(link.href);

    } catch (err) {
        console.error('Erro ao gerar Excel profissional:', err);
        alert('Ocorreu um erro ao gerar o relatório Excel: ' + err.message);
    } finally {
        btnExport.disabled = false;
        btnExport.innerHTML = origText;
    }
}
