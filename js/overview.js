// ==========================================
// MÓDULO JS: VISÃO GERAL (OVERVIEW)
// ==========================================

const STORE_MAP = {
    2: "002 - CERRO AZUL", 3: "003 - BORBA GATO", 4: "004 - OPERÁRIA",
    6: "006 - 24HORAS", 7: "007 - PEDRO TAQUES", 8: "008 - SARANDI",
    9: "009 - PRAÇA", 10: "010 - TEIXEIRA MENDES", 11: "011 - MANDACARU",
    12: "012 - FARROUPILHA", 13: "013 - H.U.", 14: "014 - MORANGUEIRA",
    15: "015 - GETULIO VARGAS", 16: "016 - PIÇANDU 1", 17: "017 - TUIUTI",
    18: "018 - SOUZA NAVES", 19: "019 - PALMARES", 20: "020 - DUBAI",
    28: "028 - NEY BRAGA", 31: "031 - SARANDI 2", 32: "032 - CIDADE ALTA",
    33: "033 - KAKOGAWA", 35: "035 - MUFFATO", 36: "036 - SARANDI 3 DRIVE",
    37: "037 - SARANDI 4 UPA", 38: "038 - BOM JARDIM", 39: "039 - MARIALVA",
    40: "040 - PARANÁ", 41: "041 - GASTAO VIDIGAL", 42: "042 - MANDAGUARI",
    43: "043 - TERRA BOA", 44: "044 - SARANDI 5 MARANGONI",
    45: "045 - CAMPO MOURÃO", 46: "046 - MARIALVA 2 HAMADA",
    47: "047 - PIÇANDU 2 CANCAO", 48: "048 - TAPEJARA",
    49: "049 - JANDAIA DO SUL", 50: "050 - SOMACO",
    51: "051 - FIM DA PICADA", 52: "052 - MUFFATO 2 JOÃO PAULINO",
    53: "053 - PORTO RICO", 54: "054 - ITAIPU", 55: "055 - LOANDA",
    56: "056 - PARANAVAÍ", 57: "057 - BOLA DE NEVE",
    59: "059 - NILO RIBEIRO", 60: "060 - AV SÃO PAULO"
};

const CORES_LINHA = {
    "RX": "#378ADD",
    "GENERICO": "#1D9E75",
    "LEITE INFANTIL": "#D85A30",
    "VITAMINAS": "#BA7517",
    "SIMILAR": "#7F77DD",
    "FRALDA": "#D4537E",
    "OTC": "#639922",
    "VACINAS": "#E24B4A",
    "OUTROS": "#888780"
};

// Cor da linha: nome exato, ou o grupo equivalente ("RX - ETICO" -> RX, "FRALDAS" -> FRALDA)
function getCorLinha(nome) {
    return CORES_LINHA[nome] || CORES_LINHA[classificaLinha(nome)] || CORES_LINHA.OUTROS;
}

function getFieldValue(r, fieldType) {
    if (!r) return '';

    if (fieldType === 'categoria') {
        const exactKeys = ['NmCategoria', 'NMCATEGORIA', 'Categoria', 'CATEGORIA', 'DescrCategoria', 'DESCR_CATEGORIA', 'Nome Categoria', 'NomeCategoria', 'Desc Categoria', 'DescCategoria', 'DESCRICAO_CATEGORIA', 'Descrição Categoria', 'DESCRIP_CATEGORIA', 'GRUPO', 'Grupo', 'SUB_CATEGORIA', 'Subcategoria', 'Seção', 'Secao', 'DEPARTAMENTO', 'Departamento'];
        for (let k of exactKeys) {
            if (r[k] !== undefined && r[k] !== null && String(r[k]).trim() !== '') return String(r[k]).trim();
        }
        for (let k in r) {
            let kUpper = k.toUpperCase();
            if ((kUpper.includes('CATEGOR') || kUpper.includes('GRUPO')) && !kUpper.includes('DESC') && r[k] && String(r[k]).trim() !== '') {
                return String(r[k]).trim();
            }
        }
        return 'N/A';
    }

    if (fieldType === 'vendedor') {
        const exactKeys = ['NmVendedor', 'NMVENDEDOR', 'Vendedor', 'VENDEDOR', 'NomeVendedor', 'Nome Vendedor', 'CodVendedor', 'CODVENDEDOR'];
        for (let k of exactKeys) {
            if (r[k] !== undefined && r[k] !== null && String(r[k]).trim() !== '') return String(r[k]).trim();
        }
        for (let k in r) {
            let kUpper = k.toUpperCase();
            if (kUpper.includes('VENDEDOR') && r[k] && String(r[k]).trim() !== '') return String(r[k]).trim();
        }
        return 'N/A';
    }

    if (fieldType === 'loja') {
        const exactKeys = ['CodFilial', 'CODFILIAL', 'Filial', 'FILIAL', 'Loja', 'LOJA', 'CodLoja', 'CODLOJA', 'Unidade'];
        for (let k of exactKeys) {
            if (r[k] !== undefined && r[k] !== null && String(r[k]).trim() !== '') return r[k];
        }
        for (let k in r) {
            let kUpper = k.toUpperCase();
            if ((kUpper.includes('FILIAL') || kUpper.includes('LOJA')) && r[k]) return r[k];
        }
        return 0;
    }

    if (fieldType === 'cupom') {
        const exactKeys = ['NrCupom', 'NRCUPOM', 'Cupom', 'CUPOM', 'NumCupom', 'Número Cupom', 'NumeroCupom', 'COD_CUPOM', 'NRO_CUPOM'];
        for (let k of exactKeys) {
            if (r[k] !== undefined && r[k] !== null && String(r[k]).trim() !== '') return String(r[k]).trim();
        }
        for (let k in r) {
            let kUpper = k.toUpperCase();
            if (kUpper.includes('CUPOM') && r[k] && String(r[k]).trim() !== '') return String(r[k]).trim();
        }
        return null;
    }

    if (fieldType === 'data') {
        const exactKeys = ['DataVenda', 'DATAVENDA', 'Data', 'DATA', 'DataEmissao', 'Data Venda', 'DATA_VENDA'];
        for (let k of exactKeys) {
            if (r[k] !== undefined && r[k] !== null && String(r[k]).trim() !== '') return r[k];
        }
        for (let k in r) {
            let kUpper = k.toUpperCase();
            if (kUpper.includes('DATA') && r[k]) return r[k];
        }
        return null;
    }

    if (fieldType === 'venda') {
        const exactKeys = ['VlrVenda', 'VLRVENDA', 'Venda', 'VENDA', 'ValorVenda', 'Valor Venda', 'Valor venda', 'TotalVenda', 'VLR_VENDA'];
        for (let k of exactKeys) {
            if (r[k] !== undefined && r[k] !== null && String(r[k]).trim() !== '') return r[k];
        }
        for (let k in r) {
            let kUpper = k.toUpperCase();
            // "Qtd vendida" e quantidade, nao valor em R$
            if (kUpper.includes('VENDA') && !kUpper.includes('QTD') && !kUpper.includes('VENDID') && r[k]) return r[k];
        }
        return 0;
    }

    if (fieldType === 'desconto') {
        const exactKeys = ['VlrDescItens', 'VLRDESCITENS', 'Desconto', 'DESCONTO', 'ValorDesconto', 'Valor Desconto', 'VlrDesconto', 'VLR_DESCONTO'];
        for (let k of exactKeys) {
            if (r[k] !== undefined && r[k] !== null && String(r[k]).trim() !== '') return r[k];
        }
        for (let k in r) {
            let kUpper = k.toUpperCase();
            // "Descrição" (produto) e "Tipo desconto" (texto) nao sao valores de desconto
            if (kUpper.includes('DESC') && !kUpper.includes('DESCRI') && !kUpper.includes('TIPO') && r[k]) return r[k];
        }
        return 0;
    }

    if (fieldType === 'margem') {
        const exactKeys = ['VlrMargemBruta', 'VLRMARGEMBRUTA', 'Margem', 'MARGEM', 'ValorMargem', 'Valor Margem', 'MargemBruta', 'MARGEM_BRUTA'];
        for (let k of exactKeys) {
            if (r[k] !== undefined && r[k] !== null && String(r[k]).trim() !== '') return r[k];
        }
        for (let k in r) {
            let kUpper = k.toUpperCase();
            if (kUpper.includes('MARGEM') && r[k]) return r[k];
        }
        return 0;
    }

    if (fieldType === 'pct') {
        const exactKeys = ['%DescontoFinal', '%DESCONTOFINAL', '%Desconto', '% Desconto', 'PctDesconto', 'PERC_DESCONTO'];
        for (let k of exactKeys) {
            if (r[k] !== undefined && r[k] !== null && String(r[k]).trim() !== '') return r[k];
        }
        for (let k in r) {
            let kUpper = k.toUpperCase();
            if (kUpper.includes('%') && r[k]) return r[k];
        }
        return 0;
    }

    // Campos do formato "Consulta de Preço › Tipo de desconto"
    if (fieldType === 'linha') {
        return buscarCampoTexto(r, ['Linha', 'LINHA', 'NmLinha', 'Linha Produto']);
    }

    if (fieldType === 'produto') {
        return buscarCampoTexto(r, ['Descrição', 'Descricao', 'DESCRIÇÃO', 'DESCRICAO', 'Produto', 'PRODUTO', 'NmProduto', 'DescrProduto', 'DescriçãoProduto', 'DescricaoProduto']);
    }

    if (fieldType === 'codProduto') {
        return buscarCampoTexto(r, ['Cód', 'Cod', 'CÓD', 'COD', 'Código', 'Codigo', 'CÓDIGO', 'CODIGO', 'CodProduto', 'Cód. Produto', 'Código Produto', 'CódigoProduto', 'CodigoProduto']);
    }

    if (fieldType === 'ean') {
        return buscarCampoTexto(r, ['EAN', 'Ean', 'EAN13', 'CodBarras', 'Código de Barras', 'Codigo de Barras']);
    }

    if (fieldType === 'fabricante') {
        return buscarCampoTexto(r, ['Fabricante', 'FABRICANTE', 'NmFabricante', 'Laboratorio', 'Laboratório']);
    }

    if (fieldType === 'cliente') {
        return buscarCampoTexto(r, ['Cliente', 'CLIENTE', 'NmCliente', 'NomeCliente', 'Nome Cliente', 'CodCliente']);
    }

    if (fieldType === 'tipoDesconto') {
        return buscarCampoTexto(r, ['Tipo desconto', 'Tipo Desconto', 'TIPO DESCONTO', 'TipoDesconto']);
    }

    if (fieldType === 'qtd') {
        const exactKeys = ['Qtd vendida', 'Qtd Vendida', 'QTD VENDIDA', 'QtdVendida', 'Quantidade', 'QUANTIDADE', 'Qtd', 'QTD', 'QtdeItem', 'QTDEITEM'];
        for (let k of exactKeys) {
            if (r[k] !== undefined && r[k] !== null && String(r[k]).trim() !== '') return r[k];
        }
        return null;
    }

    return r[fieldType];
}

// Retorna o texto da primeira coluna encontrada, ou '' quando a planilha nao tem a coluna
function buscarCampoTexto(r, exactKeys) {
    for (let k of exactKeys) {
        if (r[k] !== undefined && r[k] !== null && String(r[k]).trim() !== '') return String(r[k]).trim();
    }
    return '';
}

// Chave de agrupamento do produto: codigo interno ou, sem ele, o nome.
// O prefixo evita chave numerica, que mudaria a ordem dos empates no ranking.
function getChaveProduto(r) {
    const cod = getFieldValue(r, 'codProduto');
    return cod ? `cod:${cod}` : getFieldValue(r, 'produto');
}

// Linha de produto: usa a coluna "Linha" quando a planilha traz;
// senao deduz pela categoria (formato antigo)
function getLinha(r) {
    const linha = getFieldValue(r, 'linha');
    return linha ? linha.toUpperCase() : classificaLinha(getFieldValue(r, 'categoria'));
}

// "123 – FULANO DE TAL" -> "FULANO DE TAL" (para rotulos de grafico)
function semCodigo(nome) {
    return String(nome || '').replace(/^\s*\d+\s*[–—-]\s*/, '');
}

function classificaLinha(cat) {
    const c = String(cat || '').toUpperCase();
    if (c.includes('LEITE')) return 'LEITE INFANTIL';
    if (c.includes('FRALDA')) return 'FRALDA';
    if (c.includes('VITAMIN')) return 'VITAMINAS';
    if (c.includes('VACINA')) return 'VACINAS';
    if (c.includes('GENERIC') || c.includes('GENÉRIC')) return 'GENERICO';
    if (/ RX /.test(c) || c.includes('ETICO') || c.includes('ÉTICO') || c.startsWith('RX') || c.endsWith('RX') || c === 'RX') return 'RX';
    if (c.includes('SIMILAR')) return 'SIMILAR';
    if (/ OTC /.test(c) || c.startsWith('OTC') || c.endsWith('OTC') || c === 'OTC') return 'OTC';
    return 'OUTROS';
}

function resolveColorSemaforo(val) {
    if (val >= 10) return getComputedStyle(document.body).getPropertyValue('--color-red').trim();
    if (val >= 5) return getComputedStyle(document.body).getPropertyValue('--color-yellow').trim();
    return getComputedStyle(document.body).getPropertyValue('--color-green').trim();
}

function parseStrToNum(val) {
    if (typeof val === 'number') return val;
    if (!val) return 0;
    let s = String(val).replace(/R\$/g, '').trim();
    return parseFloat(s) || 0;
}

const fmtBL = Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

// Quebra um rótulo longo em até maxLinhas linhas (o Chart.js desenha um array como
// várias linhas), cortando nas palavras; só o que não couber nem assim ganha "…"
function quebrarRotulo(texto, porLinha = 24, maxLinhas = 2) {
    const linhas = [];
    let atual = '';
    for (const palavra of String(texto).trim().split(/\s+/)) {
        const p = palavra.length > porLinha ? palavra.slice(0, porLinha) : palavra;
        const tentativa = atual ? `${atual} ${p}` : p;
        if (tentativa.length <= porLinha) {
            atual = tentativa;
        } else {
            linhas.push(atual);
            atual = p;
        }
    }
    if (atual) linhas.push(atual);
    if (linhas.length <= maxLinhas) return linhas.length === 1 ? linhas[0] : linhas;

    const cabe = linhas.slice(0, maxLinhas);
    const ultima = cabe[maxLinhas - 1];
    cabe[maxLinhas - 1] = (ultima.length >= porLinha ? ultima.slice(0, porLinha - 1) : ultima) + '…';
    return cabe;
}

function drawBarChart(ctxId, labels, data, colors, isHorizontal = true, labelOpt = {}) {
    if (chartsObj[ctxId]) chartsObj[ctxId].destroy();

    let dataset = {
        data: data,
        backgroundColor: colors,
        borderWidth: 0,
        borderRadius: 4
    };

    const isDark = !document.body.classList.contains('light-theme');
    const textColor = isDark ? '#ffffff' : '#111827';
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(0, 0, 0, 0.12)';

    Chart.defaults.color = textColor;

    const maxVal = Math.max(...data, 0);
    const paddedMax = maxVal > 0 ? maxVal * 1.15 : undefined;

    chartsObj[ctxId] = new Chart(document.getElementById(ctxId), {
        type: 'bar',
        data: { labels: labels, datasets: [dataset] },
        options: {
            indexAxis: isHorizontal ? 'y' : 'x',
            responsive: true,
            maintainAspectRatio: false,
            layout: {
                padding: {
                    right: isHorizontal ? 25 : 0,
                    top: !isHorizontal ? 15 : 0
                }
            },
            plugins: {
                legend: { display: false },
                datalabels: {
                    color: isDark ? '#ffffff' : '#111827',
                    anchor: 'end',
                    align: isHorizontal ? 'end' : 'bottom',
                    offset: 4,
                    font: { weight: 'bold', size: 11 },
                    ...labelOpt
                }
            },
            scales: {
                x: {
                    max: isHorizontal ? paddedMax : undefined,
                    grid: { color: isHorizontal ? gridColor : 'transparent' },
                    ticks: { color: textColor, font: { weight: '600' } }
                },
                y: {
                    max: !isHorizontal ? paddedMax : undefined,
                    grid: { color: isHorizontal ? 'transparent' : gridColor },
                    ticks: { color: textColor, font: { weight: '600' } }
                }
            }
        }
    });

    ativarCliqueDetalhe(ctxId, isHorizontal);
}

// Clique abre o detalhe da barra (drilldown.js). Vale qualquer ponto da faixa da barra,
// inclusive o nome no eixo. Usa onclick/onmousemove (propriedade) no canvas para nao
// acumular listeners quando o grafico e redesenhado (troca de tema, nova planilha).
function ativarCliqueDetalhe(ctxId, isHorizontal) {
    const chart = chartsObj[ctxId];
    const canvas = chart.canvas;
    const clicavel = typeof abrirDetalhe === 'function' && DRILL_KEYS[ctxId];
    if (!clicavel) {
        canvas.onclick = null;
        canvas.onmousemove = null;
        return;
    }

    const barraNoEvento = evt => {
        const c = chartsObj[ctxId];
        if (!c) return null;
        const barra = c.getElementsAtEventForMode(evt, 'index', { intersect: false, axis: isHorizontal ? 'y' : 'x', includeInvisible: true }, true)[0];
        // So conta barras com valor (ex.: Domingo sem cupons nao abre)
        return barra && c.data.datasets[0].data[barra.index] > 0 ? barra : null;
    };

    canvas.onclick = evt => {
        const barra = barraNoEvento(evt);
        if (barra) abrirDetalhe(ctxId, barra.index);
    };
    canvas.onmousemove = evt => {
        canvas.style.cursor = barraNoEvento(evt) ? 'pointer' : 'default';
    };
}

function drawFinChart(ctxId, labels, dsInfo) {
    if (chartsObj[ctxId]) chartsObj[ctxId].destroy();

    const isDark = !document.body.classList.contains('light-theme');
    const textColor = isDark ? '#ffffff' : '#111827';
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(0, 0, 0, 0.12)';

    chartsObj[ctxId] = new Chart(document.getElementById(ctxId), {
        type: 'bar',
        data: {
            labels: labels,
            datasets: dsInfo
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'top', labels: { boxWidth: 12, color: textColor, font: { weight: '600' } } },
                datalabels: { display: false }
            },
            scales: {
                x: { grid: { display: false }, ticks: { color: textColor, font: { weight: '600' } } },
                y: { grid: { color: gridColor }, ticks: { color: textColor, font: { weight: '600' }, callback: v => `R$${v / 1000}k` } }
            }
        }
    });
}

function parseDateValue(dataRaw) {
    if (!dataRaw) return null;
    if (dataRaw instanceof Date && !isNaN(dataRaw.getTime())) return dataRaw;
    if (typeof dataRaw === 'number') {
        if (typeof XLSX !== 'undefined' && XLSX.SSF && XLSX.SSF.parse_date_code) {
            const parsed = XLSX.SSF.parse_date_code(dataRaw);
            if (parsed) return new Date(parsed.y, parsed.m - 1, parsed.d);
        }
        const utcDays = Math.floor(dataRaw - 25569);
        const utcValue = utcDays * 86400;
        const dateInfo = new Date(utcValue * 1000);
        return isNaN(dateInfo.getTime()) ? null : dateInfo;
    }
    const strDate = String(dataRaw).trim().split(' ')[0];
    let parts = strDate.split('/');
    if (parts.length === 3) {
        const day = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10) - 1;
        let year = parseInt(parts[2], 10);
        if (year < 100) year += 2000;
        const d = new Date(year, month, day);
        if (!isNaN(d.getTime())) return d;
    }
    parts = strDate.split('-');
    if (parts.length === 3) {
        const year = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10) - 1;
        const day = parseInt(parts[2], 10);
        const d = new Date(year, month, day);
        if (!isNaN(d.getTime())) return d;
    }
    const d = new Date(strDate);
    return isNaN(d.getTime()) ? null : d;
}

function calcularDashboard(records) {
    let gCupons = new Set();
    let gLojas = new Set();
    let gVend = new Set();

    let sumVendido = 0;
    let sumDesc = 0;
    let sumMargem = 0;
    let sumPctDesc = 0;
    let countPct = 0;

    let pLoja = {};
    let pVend = {};
    let pCat = {};
    let pLinha = {};

    let pDia = {};
    let datasDiaUnico = {};
    let financeiroLoja = {};
    let datasColetadas = [];

    // Quantidade, produtos e recorrência (formato "Tipo de desconto")
    let sumQtd = 0;
    let temQtd = false;
    let gProdutos = new Set();
    let gDatas = new Set();
    let gTiposDesc = new Set();
    const recVend = {};
    const recLoja = {};
    const recProd = {};

    records.forEach(r => {
        let nr = getFieldValue(r, 'cupom');
        if (nr) gCupons.add(nr);

        let codF = parseInt(getFieldValue(r, 'loja'));
        let loja = STORE_MAP[codF] ? STORE_MAP[codF] : `Loja ${codF || r.CodFilial || 'N/A'}`;
        gLojas.add(loja);

        let vend = getFieldValue(r, 'vendedor');
        gVend.add(vend);

        let cat = getFieldValue(r, 'categoria');
        let linha = getLinha(r);

        let dataRaw = getFieldValue(r, 'data');
        let dia = null;
        let fData = null;
        if (dataRaw) {
            let d = parseDateValue(dataRaw);
            if (d) {
                datasColetadas.push(d);
                const diasSemana = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
                dia = diasSemana[d.getDay()];
                fData = d.toISOString().split('T')[0];
            }
        }

        if (!pLoja[loja]) pLoja[loja] = new Set();
        if (nr) pLoja[loja].add(nr);

        if (!pVend[vend]) pVend[vend] = new Set();
        if (nr) pVend[vend].add(nr);

        if (!pCat[cat]) pCat[cat] = new Set();
        if (nr) pCat[cat].add(nr);

        if (!pLinha[linha]) pLinha[linha] = new Set();
        if (nr) pLinha[linha].add(nr);

        if (dia && fData) {
            if (!pDia[dia]) pDia[dia] = { cupons: new Set(), datas: new Set() };
            if (nr) pDia[dia].cupons.add(nr);
            pDia[dia].datas.add(fData);
        }

        let qtdRaw = getFieldValue(r, 'qtd');
        let qtd = 0;
        if (qtdRaw !== null) {
            temQtd = true;
            qtd = parseStrToNum(qtdRaw);
            sumQtd += qtd;
        }

        let produto = getFieldValue(r, 'produto');
        let codProduto = getFieldValue(r, 'codProduto');
        let chaveProduto = getChaveProduto(r);
        if (produto) gProdutos.add(chaveProduto);

        let tipoDesc = getFieldValue(r, 'tipoDesconto');
        if (tipoDesc) gTiposDesc.add(tipoDesc);

        if (fData) gDatas.add(fData);

        acumularRecorrencia(recVend, vend, { nr, fData, qtd, loja });
        acumularRecorrencia(recLoja, loja, { nr, fData, qtd, vend });
        if (produto) {
            acumularRecorrencia(recProd, chaveProduto, {
                nome: produto, cod: codProduto, ean: getFieldValue(r, 'ean'),
                nr, fData, qtd, loja,
                fabricante: getFieldValue(r, 'fabricante'),
                linha
            });
        }

        let vVenda = parseStrToNum(getFieldValue(r, 'venda'));
        let vDesc = parseStrToNum(getFieldValue(r, 'desconto'));
        let vMargem = parseStrToNum(getFieldValue(r, 'margem'));
        let vPct = parseStrToNum(getFieldValue(r, 'pct'));

        if (!isNaN(vVenda)) sumVendido += vVenda;
        if (!isNaN(vDesc)) sumDesc += vDesc;
        if (!isNaN(vMargem)) sumMargem += vMargem;

        if (vPct > 0 || getFieldValue(r, 'pct') != undefined) {
            sumPctDesc += vPct;
            countPct++;
        }

        if (!financeiroLoja[loja]) {
            financeiroLoja[loja] = { cupons: new Set(), venda: 0, desc: 0, margem: 0 };
        }
        if (nr) financeiroLoja[loja].cupons.add(nr);
        if (!isNaN(vVenda)) financeiroLoja[loja].venda += vVenda;
        if (!isNaN(vDesc)) financeiroLoja[loja].desc += vDesc;
        if (!isNaN(vMargem)) financeiroLoja[loja].margem += vMargem;
    });

    let periodoTexto = 'Não especificado';
    if (datasColetadas.length > 0) {
        const timestamps = datasColetadas.map(d => d.getTime());
        const minDate = new Date(Math.min(...timestamps));
        const maxDate = new Date(Math.max(...timestamps));

        const fmtDate = d => {
            const day = String(d.getDate()).padStart(2, '0');
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const year = d.getFullYear();
            return `${day}/${month}/${year}`;
        };

        const minStr = fmtDate(minDate);
        const maxStr = fmtDate(maxDate);
        periodoTexto = (minStr === maxStr) ? minStr : `${minStr} a ${maxStr}`;
    }
    PERIODO_TEXTO = periodoTexto === 'Não especificado' ? '' : periodoTexto;

    document.getElementById('kpi-cupons').innerText = gCupons.size.toLocaleString('pt-BR');
    document.getElementById('kpi-lojas-vend').innerText = `${gLojas.size} / ${gVend.size}`;
    document.getElementById('kpi-vendido').innerText = fmtBL.format(sumVendido);
    document.getElementById('kpi-desconto').innerText = fmtBL.format(sumDesc);
    document.getElementById('kpi-pct-desc').innerText = countPct ? (sumPctDesc / countPct).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%' : '0,0%';
    document.getElementById('kpi-margem').innerText = fmtBL.format(sumMargem);

    const fmtNum = (v, dec = 0) => v.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    document.getElementById('kpi-itens').innerText = temQtd ? fmtNum(sumQtd) : '—';
    document.getElementById('kpi-produtos').innerText = gProdutos.size ? fmtNum(gProdutos.size) : '—';
    document.getElementById('kpi-itens-cupom').innerText = (temQtd && gCupons.size) ? fmtNum(sumQtd / gCupons.size, 1) : '—';

    const totalDias = gDatas.size;
    const recorrencia = {
        totalDias,
        vendedores: ordenarRecorrencia(recVend),
        lojas: ordenarRecorrencia(recLoja),
        produtos: ordenarRecorrencia(recProd)
    };
    renderRecorrencia(recorrencia);

    const arrLojas = Object.entries(pLoja).map(([nome, set]) => ({ nome, q: set.size })).sort((a, b) => b.q - a.q);
    const arrVend = Object.entries(pVend).map(([nome, set]) => ({ nome, q: set.size })).sort((a, b) => b.q - a.q);
    const arrCats = Object.entries(pCat).map(([nome, set]) => ({ nome, q: set.size })).sort((a, b) => b.q - a.q);
    const arrLinha = Object.entries(pLinha).map(([nome, set]) => ({ nome, q: set.size })).sort((a, b) => b.q - a.q);

    const totCupons = gCupons.size || 1;
    const lojasPadrao = lojasForaDoPadrao(arrLojas, totCupons, gLojas.size);

    const top8Lojas = arrLojas.slice(0, 8);
    const top8Vend = arrVend.slice(0, 8);
    const top6Cats = arrCats.slice(0, 6);
    const ordemDias = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
    const top8Prod = recorrencia.produtos.slice().sort((a, b) => b.cupons - a.cupons || b.qtd - a.qtd).slice(0, 8);

    // Valor completo de cada barra (os rotulos dos graficos sao cortados/sem codigo),
    // usado pelo detalhe ao clicar (drilldown.js)
    DRILL_KEYS = {
        chartLojas: top8Lojas.map(l => l.nome),
        chartVend: top8Vend.map(v => v.nome),
        chartCat: top6Cats.map(c => c.nome),
        chartLinhas: arrLinha.map(l => l.nome),
        chartDias: ordemDias,
        chartProdutos: top8Prod.map(p => p.chave)
    };

    drawBarChart('chartLojas', top8Lojas.map(l => l.nome.replace(/^\d+\s*-\s*/, '')), top8Lojas.map(l => l.q), top8Lojas.map(l => resolveColorSemaforo((l.q / totCupons) * 100)));

    drawBarChart('chartVend', top8Vend.map(v => semCodigo(v.nome)), top8Vend.map(v => v.q), '#378ADD');

    drawBarChart('chartCat', top6Cats.map(c => quebrarRotulo(rotuloCategoria(c.nome))), top6Cats.map(c => c.q), '#0078d4');

    drawBarChart('chartLinhas', arrLinha.map(l => l.nome), arrLinha.map(l => l.q), arrLinha.map(l => getCorLinha(l.nome)));

    drawBarChart('chartProdutos', top8Prod.map(p => quebrarRotulo(p.nome, 26)), top8Prod.map(p => p.cupons), '#0078d4');

    const diaData = ordemDias.map(d => {
        let obj = pDia[d];
        let media = 0;
        if (obj && obj.datas.size > 0) media = obj.cupons.size / obj.datas.size;
        return { n: d.replace('-feira', ''), v: media };
    });
    drawBarChart('chartDias', diaData.map(d => d.n), diaData.map(d => d.v), '#0078d4', false, {
        formatter: v => v > 0 ? v.toFixed(1) : ''
    });

    const finLojasTop = top8Lojas.map(l => l.nome);
    const dsVenda = finLojasTop.map(n => (financeiroLoja[n]?.venda || 0));
    const dsMargem = finLojasTop.map(n => (financeiroLoja[n]?.margem || 0));
    const dsDesc = finLojasTop.map(n => (financeiroLoja[n]?.desc || 0));

    // Grafico financeiro so e desenhado quando os valores estao ligados (config.js)
    if (APP_CONFIG.mostrarValores) {
        drawFinChart('chartFin', finLojasTop.map(n => n.replace(/^\d+\s*-\s*/, '')), [
            { label: 'Vendido', data: dsVenda, backgroundColor: '#378ADD', borderRadius: 4 },
            { label: 'Margem', data: dsMargem, backgroundColor: '#1D9E75', borderRadius: 4 },
            { label: 'Desconto', data: dsDesc, backgroundColor: '#C0392B', borderRadius: 4 }
        ]);
    } else if (chartsObj.chartFin) {
        chartsObj.chartFin.destroy();
        delete chartsObj.chartFin;
    }

    const kpisQtd = { temQtd, sumQtd, totalProdutos: gProdutos.size };
    const tiposDesconto = Array.from(gTiposDesc);

    // Mesmo cálculo do "Exportar Alterações": cor da lista de tabelas, resumo e parecer
    const alteracoes = temTabelasDesconto() && typeof calcularAlteracoes === 'function' ? calcularAlteracoes(records) : null;
    const porTabela = renderTabelasDesconto(records, alteracoes);

    gerarResumoExecutivo({
        totCupons, sumVendido, sumDesc, sumMargem, countPct, sumPctDesc,
        arrLojas, arrVend, arrLinha, arrCats, diaData, gLojas, gVend, periodoTexto,
        kpisQtd, tiposDesconto, recorrencia, lojasPadrao, porTabela, alteracoes
    });

    GLOBAL_EXPORT_DATA = { arrLojas, arrVend, arrCats, arrLinha, diaData, financeiroLoja, kpisQtd, tiposDesconto, recorrencia, periodoTexto, porTabela };
}

// ------------------------------------------
// RECORRÊNCIA POR TABELA DE DESCONTO (js/tabelas.js)
// ------------------------------------------

const fmtNumBR = (v, dec = 0) => Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec });

function tagClasseCategoria(classe) {
    return classe === 'Espalhado'
        ? '<span class="tag-classe espalhado" title="2+ lojas e 3+ clientes: indica preço">Espalhado</span>'
        : '<span class="tag-classe concentrado" title="1 loja ou 1–2 clientes: indica caso de cliente/loja">Concentrado</span>';
}

// Aviso amarelo no topo com as lojas da planilha que não estão no .txt.
// Usa todos os registros carregados (sem o filtro de tabela): é cadastro faltando.
function renderAvisoSemTabela() {
    const aviso = document.getElementById('aviso-sem-tabela');
    if (!aviso) return;
    const todos = typeof getRecordsSemFiltro === 'function' ? getRecordsSemFiltro() : GLOBAL_RECORDS;
    const lojas = listarLojasSemTabela(todos);
    aviso.classList.toggle('hidden', !lojas.length);
    aviso.innerHTML = lojas.length
        ? `<strong>⚠ ${lojas.length} loja(s) sem tabela de desconto:</strong> ${lojas.map(escapeHtml).join(', ')}. ` +
          `Elas aparecem como "${SEM_TABELA}". Inclua-as no .txt das tabelas e importe de novo.`
        : '';
}

// Ordem da lista de tabelas: 'total' (itens) ou 'loja' (itens por loja)
let ORDEM_TABELAS = 'total';
let ULTIMO_RES_TABELAS = null;

// Cor de uma tabela pela alteração sugerida: alta (vermelho), média (amarelo), sem alteração (neutra)
function corAlteracaoTabela(nome, porTab) {
    const alt = porTab[nome];
    return alt ? (alt.alta ? 'alta' : 'media') : 'neutra';
}

const COR_BARRA_EXCEL = { alta: '#E24B4A', media: '#D4A017', neutra: '#888780' };

// Lista com barra embutida: uma linha por tabela, largura toda, clique abre o painel de detalhe
function renderListaTabelas() {
    const el = document.getElementById('lista-tabelas');
    const semDesconto = document.getElementById('tabelas-sem-desconto');
    const info = ULTIMO_RES_TABELAS;
    if (!el || !info) return;
    const { res, porTab } = info;

    const porLoja = ORDEM_TABELAS === 'loja';
    const valor = t => porLoja ? t.itensPorLoja : t.itens;
    const comDesconto = res.tabelas.filter(t => t.itens > 0)
        .sort((a, b) => (a.nome === SEM_TABELA) - (b.nome === SEM_TABELA) || valor(b) - valor(a) || b.itens - a.itens);
    const max = Math.max(...comDesconto.map(valor), 0);

    document.querySelectorAll('[data-ordem-tabelas]').forEach(b => b.classList.toggle('ativo', b.dataset.ordemTabelas === ORDEM_TABELAS));

    el.innerHTML = `
        <div class="lt-linha lt-cabecalho">
            <span>Tabela</span>
            <span>${porLoja ? 'Itens por loja' : 'Itens com desconto'}</span>
            <span class="lt-num">Itens</span>
            <span class="lt-num">Por loja</span>
            <span class="lt-num">Lojas</span>
            <span class="lt-cats">Principais categorias</span>
            <span class="lt-num">Alterações</span>
        </div>
        ${comDesconto.map(t => {
            const alt = porTab[t.nome];
            const cor = t.nome === SEM_TABELA ? 'sem' : corAlteracaoTabela(t.nome, porTab);
            const pct = max ? Math.max(2, (valor(t) / max) * 100) : 0;
            return `
            <button type="button" class="lt-linha lt-item" data-tabela-lista="${escapeHtml(t.nome)}"
                title="${escapeHtml(t.nome)}: clique para ver categorias, produtos e lojas">
                <span class="lt-nome">${escapeHtml(nomeCurtoTabela(t.nome))}</span>
                <span class="barra-trilho"><span class="barra-fill ${cor}" style="width:${pct.toFixed(1)}%"></span></span>
                <span class="lt-num"><strong>${fmtNumBR(t.itens)}</strong></span>
                <span class="lt-num">${fmtNumBR(t.itensPorLoja, 1)}</span>
                <span class="lt-num">${fmtNumBR(t.lojasAtivas)} de ${fmtNumBR(t.lojasTabela)}</span>
                <span class="lt-cats">${t.categorias.slice(0, 2).map(c =>
                    `<span class="lt-cat">${escapeHtml(rotuloCategoria(c.nome))}${c.classe === 'Espalhado' ? ' <span class="tag-classe espalhado">Espalhado</span>' : ''}</span>`).join('')}</span>
                <span class="lt-num">${alt ? `<span class="lt-alt ${cor}">${fmtNumBR(alt.total)}${alt.alta ? ` · ${fmtNumBR(alt.alta)} alta` : ''}</span>` : '<span class="rec-sub">—</span>'}</span>
            </button>`;
        }).join('')}`;

    const zeradas = res.tabelas.filter(t => !t.itens && t.nome !== SEM_TABELA);
    if (semDesconto) {
        semDesconto.innerHTML = zeradas.length
            ? `Sem desconto no período: ${zeradas.map(t => escapeHtml(nomeCurtoTabela(t.nome))).join(', ')}.`
            : '';
    }
}

function initListaTabelas() {
    document.querySelectorAll('[data-ordem-tabelas]').forEach(b => b.addEventListener('click', () => {
        ORDEM_TABELAS = b.dataset.ordemTabelas;
        renderListaTabelas();
    }));
    document.getElementById('lista-tabelas')?.addEventListener('click', e => {
        const linha = e.target.closest('[data-tabela-lista]');
        if (linha) abrirDetalhe('chartTabelas', (DRILL_KEYS.chartTabelas || []).indexOf(linha.dataset.tabelaLista));
    });
}

// Seção "Recorrência por tabela de desconto": lista com barras e detalhe ao clicar.
// O gráfico continua sendo montado (escondido) porque o Excel usa ele na aba "Gráficos".
// Sem .txt carregado, esconde a seção e mostra o convite para importar.
function renderTabelasDesconto(records, alteracoes = null) {
    renderAvisoSemTabela();

    const secao = document.getElementById('secao-tabelas');
    const vazio = document.getElementById('tabelas-vazio');
    const legenda = document.getElementById('tabelas-legenda');
    const res = agregarPorTabela(records);

    if (secao) secao.classList.toggle('hidden', !res);
    if (vazio) vazio.classList.toggle('hidden', !!res);
    // Relatório de alterações só existe com as tabelas carregadas
    document.getElementById('btn-export-alteracoes')?.classList.toggle('hidden', !res);

    if (!res) {
        if (legenda) legenda.innerText = '';
        if (chartsObj.chartTabelas) {
            chartsObj.chartTabelas.destroy();
            delete chartsObj.chartTabelas;
        }
        DRILL_KEYS.chartTabelas = [];
        ULTIMO_RES_TABELAS = null;
        return null;
    }

    const lista = res.tabelas;
    const porTab = alteracoesPorTabela(alteracoes);
    DRILL_KEYS.chartTabelas = lista.map(t => t.nome);

    // Gráfico só para o Excel (fica escondido na tela): nomes curtos e a mesma cor da lista
    drawBarChart('chartTabelas',
        lista.map(t => `${nomeCurtoTabela(t.nome)} (${t.lojasTabela} loja${t.lojasTabela === 1 ? '' : 's'})`),
        lista.map(t => t.itens),
        lista.map(t => COR_BARRA_EXCEL[corAlteracaoTabela(t.nome, porTab)]),
        true,
        { formatter: (v, ctx) => v > 0 ? `${fmtNumBR(v)} · ${fmtNumBR(lista[ctx.dataIndex].itensPorLoja, 1)}/loja` : '' });

    ULTIMO_RES_TABELAS = { res, porTab };
    const complemento = complementoComumTabelas();
    const titulo = document.getElementById('tabelas-complemento');
    if (titulo) titulo.textContent = complemento ? `· ${complemento.toLowerCase()}` : '';
    renderListaTabelas();

    if (legenda) {
        legenda.innerText = 'Itens = linhas com desconto. Por loja usa todas as lojas da tabela. ' +
            (res.temCliente
                ? 'Espalhado = 2+ lojas e 3+ clientes (indica preço). Cor = tem alteração sugerida.'
                : 'Sem coluna de cliente: Espalhado considera só o nº de lojas. Cor = tem alteração sugerida.');
    }

    return res;
}

// Agrega cupons, dias, quantidade e lojas/vendedores de um item (vendedor, loja ou produto)
function acumularRecorrencia(map, chave, { nome, cod, ean, nr, fData, qtd, loja, vend, fabricante, linha }) {
    if (!chave) return;
    if (!map[chave]) {
        map[chave] = { chave, nome: nome || chave, cod: '', ean: '', cupons: new Set(), dias: new Set(), qtd: 0, lojas: new Set(), vendedores: new Set(), fabricante: '', linha: '' };
    }
    const item = map[chave];
    if (nr) item.cupons.add(nr);
    if (fData) item.dias.add(fData);
    item.qtd += qtd || 0;
    if (loja) item.lojas.add(loja);
    if (vend) item.vendedores.add(vend);
    if (cod && !item.cod) item.cod = cod;
    if (ean && !item.ean) item.ean = ean;
    if (fabricante && !item.fabricante) item.fabricante = fabricante;
    if (linha && !item.linha) item.linha = linha;
}

// Mais recorrente primeiro: mais dias distintos, depois mais cupons, depois mais itens
function ordenarRecorrencia(map) {
    return Object.values(map).map(item => ({
        chave: item.chave,
        nome: item.nome,
        cod: item.cod,
        ean: item.ean,
        dias: item.dias.size,
        cupons: item.cupons.size,
        qtd: item.qtd,
        lojas: Array.from(item.lojas),
        vendedores: Array.from(item.vendedores),
        fabricante: item.fabricante,
        linha: item.linha
    })).sort((a, b) => b.dias - a.dias || b.cupons - a.cupons || b.qtd - a.qtd);
}

function escapeHtml(str) {
    return String(str ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Recorrente = apareceu em 2+ dias e em pelo menos metade dos dias do periodo
function isRecorrente(item, totalDias) {
    return item.dias >= 2 && totalDias > 0 && item.dias / totalDias >= 0.5;
}

const RECORRENCIA_LIMITE_LINHAS = 10;

function renderRecorrencia({ totalDias, vendedores, lojas, produtos }) {
    const nomeLoja = l => l.replace(/^\d+\s*-\s*/, '');
    const resumirLista = (lista, fmt, rotuloPlural) =>
        lista.length <= 2 ? lista.map(fmt).join(', ') : `${lista.length} ${rotuloPlural}`;

    const celulaDias = item => {
        const txt = `${item.dias}/${totalDias} dias`;
        return isRecorrente(item, totalDias)
            ? `<span class="delta-badge red" title="Recorrente">🔁 ${txt}</span>`
            : txt;
    };

    const preencher = (tbodyId, lista, colunas) => {
        const tbody = document.getElementById(tbodyId);
        if (!tbody) return;
        if (!lista.length) {
            tbody.innerHTML = `<tr><td colspan="4" style="color: var(--text-muted);">Sem dados nesta planilha.</td></tr>`;
            return;
        }
        tbody.innerHTML = lista.slice(0, RECORRENCIA_LIMITE_LINHAS).map(item => `
            <tr>${colunas.map(fn => `<td>${fn(item)}</td>`).join('')}</tr>
        `).join('');
    };

    preencher('tbody-rec-vendedores', vendedores, [
        v => `<strong>${escapeHtml(v.nome)}</strong>`,
        celulaDias,
        v => v.cupons.toLocaleString('pt-BR'),
        v => escapeHtml(resumirLista(v.lojas, nomeLoja, 'lojas'))
    ]);

    preencher('tbody-rec-lojas', lojas, [
        l => `<strong>${escapeHtml(l.nome)}</strong>`,
        celulaDias,
        l => l.cupons.toLocaleString('pt-BR'),
        l => l.vendedores.length.toLocaleString('pt-BR')
    ]);

    preencher('tbody-rec-produtos', produtos, [
        p => `<strong>${escapeHtml(p.nome)}</strong><div class="rec-sub">${escapeHtml([p.fabricante, p.linha].filter(Boolean).join(' · '))}</div>`,
        celulaDias,
        p => `${p.cupons.toLocaleString('pt-BR')} / ${p.qtd.toLocaleString('pt-BR')}`,
        p => escapeHtml(resumirLista(p.lojas, nomeLoja, 'lojas'))
    ]);

    const legenda = document.getElementById('rec-legenda');
    if (legenda) {
        legenda.innerText = `${totalDias} dia(s) com desconto no período. 🔁 = apareceu em 2 ou mais dias e em pelo menos metade dos dias.`;
    }
}

// ------------------------------------------
// LOJAS ACIMA DO PADRÃO (alertas + card "Concentração por Loja")
// ------------------------------------------
// Um critério só para o card e os alertas: 1,5× a média de cupons por loja e um
// mínimo de cupons, porque com poucos cupons qualquer loja passa da média por acaso.
const PADRAO_MULTIPLO_MEDIA = 1.5;
const PADRAO_MIN_CUPONS_LOJA = 5;
// Parecer: linha que concentra 40%+ dos cupons pede revisão das diretrizes dela
const PARECER_LINHA_DOMINANTE = 0.4;
// Parecer: abaixo disso o período é base pequena e as conclusões são só indício
const AMOSTRA_MIN_CUPONS = 100;
const AMOSTRA_MIN_DIAS = 7;

const fmtVezes = v => `${fmtNumBR(v, 1)}×`;

function lojasForaDoPadrao(arrLojas, totCupons, nLojas) {
    const media = totCupons / (nLojas || 1);
    const lojas = arrLojas
        .filter(l => l.q >= PADRAO_MIN_CUPONS_LOJA && l.q >= media * PADRAO_MULTIPLO_MEDIA)
        .map(l => ({ ...l, vezes: l.q / media, pct: (l.q / totCupons) * 100 }));
    return { media, lojas };
}

// ------------------------------------------
// RESUMO EXECUTIVO: conclusão primeiro, depois a evidência
// ------------------------------------------
// Layout: manchete com o que importa, "O que fazer" (ações por prioridade) ao lado
// de "Onde está" (barras das lojas e das tabelas), e os números que estão normais
// numa linha discreta no fim. Só ganha cor o que pede ação.

// Texto simples do resumo para o "Copiar Resumo" (montado junto com o HTML)
let RESUMO_TEXTO = '';
// Período dos dados na tela ("07/12/2026 a 12/12/2026"); usado no rodapé das imagens dos cards
let PERIODO_TEXTO = '';

// Loja com 3× a média ou mais é prioridade alta; entre 1,5× e 3×, atenção
const PADRAO_MULTIPLO_ALTO = 3;
const RESUMO_MAX_BARRAS = 6;

function textoSemHtml(html) {
    const div = document.createElement('div');
    div.innerHTML = html;
    return div.textContent.replace(/\s+/g, ' ').trim();
}

const plural = (n, um, varios) => `${fmtNumBR(n)} ${n === 1 ? um : varios}`;

// Alterações sugeridas por tabela: { nome: { total, alta } }
function alteracoesPorTabela(alteracoes) {
    const porTab = {};
    (alteracoes ? alteracoes.alteracoes : []).forEach(a => {
        if (!porTab[a.tabela]) porTab[a.tabela] = { total: 0, alta: 0 };
        porTab[a.tabela].total++;
        if (a.prioridade === 'Alta') porTab[a.tabela].alta++;
    });
    return porTab;
}

// Ações do período, da mais urgente para a menos: { nivel: alta|media|info|ok, html }
function montarAcoes({ lojasPadrao, vendAlerta, mediaVend, alteracoes, porTabela, linhaTop, totCupons }) {
    const acoes = [];
    const nomes = (lista, max) => lista.slice(0, max).map(x => `<strong>${escapeHtml(semCodigo(x.nome))}</strong>`).join(', ') +
        (lista.length > max ? ` e mais ${lista.length - max}` : '');

    const lojas = lojasPadrao.lojas;
    if (lojas.length) {
        const min = Math.min(...lojas.map(l => l.vezes));
        const max = Math.max(...lojas.map(l => l.vezes));
        acoes.push({
            nivel: max >= PADRAO_MULTIPLO_ALTO ? 'alta' : 'media',
            html: `Verificar ${nomes(lojas, 3)}: ${lojas.length === 1 ? 'emitiu' : 'emitiram'} ` +
                (lojas.length === 1 || min.toFixed(1) === max.toFixed(1) ? fmtVezes(max) : `de ${fmtVezes(min)} a ${fmtVezes(max)}`) +
                ' a média de cupons por loja.'
        });
    }

    const porTab = Object.entries(alteracoesPorTabela(alteracoes)).sort((a, b) => b[1].alta - a[1].alta || b[1].total - a[1].total);
    if (porTab.length) {
        const [tabTop, top] = porTab[0];
        const resto = porTab.slice(1).reduce((s, [, v]) => s + v.total, 0);
        const alta = porTab.reduce((s, [, v]) => s + v.alta, 0);
        acoes.push({
            nivel: alta ? 'alta' : 'media',
            html: `Revisar a tabela <strong>${escapeHtml(nomeCurtoTabela(tabTop))}</strong>: ${plural(top.total, 'alteração sugerida', 'alterações sugeridas')}` +
                (top.alta ? `, ${fmtNumBR(top.alta)} de prioridade alta` : '') +
                (resto ? `. Mais ${plural(resto, 'alteração', 'alterações')} em ${plural(porTab.length - 1, 'outra tabela', 'outras tabelas')}` : '') +
                '. <button type="button" class="resumo-link" data-exportar-alteracoes>Exportar Alterações</button>'
        });
    } else if (!porTabela) {
        acoes.push({
            nivel: 'info',
            html: 'Importar as tabelas de desconto para saber se algum desconto indica preço errado na tabela. ' +
                '<label for="file-input-tabelas" class="resumo-link">Importar tabelas</label>'
        });
    }

    if (vendAlerta.length) {
        acoes.push({
            nivel: 'media',
            html: `Conversar com a supervisão sobre ${nomes(vendAlerta, 3)}: acima de ${fmtVezes(PADRAO_MULTIPLO_MEDIA)} a média de ${fmtNumBR(mediaVend, 1)} cupons por vendedor.`
        });
    }

    const pctLinha = totCupons ? linhaTop.q / totCupons : 0;
    if (pctLinha >= PARECER_LINHA_DOMINANTE) {
        acoes.push({
            nivel: 'info',
            html: `A linha <strong>${escapeHtml(linhaTop.nome)}</strong> concentra ${fmtNumBR(pctLinha * 100, 0)}% dos cupons: vale revisar as diretrizes de desconto dela.`
        });
    }

    const semTabela = alteracoes ? alteracoes.pendencias.length : 0;
    if (semTabela) {
        acoes.push({ nivel: 'info', html: `Cadastrar ${plural(semTabela, 'loja', 'lojas')} sem tabela de desconto no arquivo das tabelas.` });
    }

    if (!acoes.length) acoes.push({ nivel: 'ok', html: 'Nada fora do padrão neste período.' });
    return acoes;
}

// Mesmos itens que geram ações em "O que fazer", para a manchete nunca contradizer a lista
function montarManchete({ totCupons, lojasPadrao, alteracoes, vendAlerta }) {
    const partes = [];
    if (lojasPadrao.lojas.length) partes.push(`<strong>${plural(lojasPadrao.lojas.length, 'loja acima', 'lojas acima')} do padrão</strong>`);
    if (vendAlerta.length) partes.push(`<strong>${plural(vendAlerta.length, 'vendedor acima', 'vendedores acima')} do padrão</strong>`);
    const nAlt = alteracoes ? alteracoes.alteracoes.length : 0;
    if (nAlt) partes.push(`<strong>${plural(nAlt, 'alteração de tabela sugerida', 'alterações de tabela sugeridas')}</strong>`);
    const base = `${plural(totCupons, 'cupom', 'cupons')} com desconto no período`;
    if (!partes.length) return `${base}, sem nada fora do padrão.`;
    const lista = partes.length > 1 ? `${partes.slice(0, -1).join(', ')} e ${partes[partes.length - 1]}` : partes[0];
    return `${base}, com ${lista}.`;
}

// Texto do filtro de tabela ativo ("PRIME", "PRIME, FLEX" ou "5 tabelas"); '' sem filtro
function textoFiltroTabelas() {
    if (typeof FILTRO_TABELAS === 'undefined' || !FILTRO_TABELAS || !FILTRO_TABELAS.size) return '';
    const comum = typeof complementoComumTabelas === 'function' ? complementoComumTabelas() : '';
    const nomes = [...FILTRO_TABELAS].map(n => comum ? nomeCurtoTabela(n) : n);
    return nomes.length <= 3 ? nomes.join(', ') : `${nomes.length} tabelas`;
}

// Uma linha de barra: nome clicável, trilho com o preenchimento e (opcional) o traço da média
function linhaBarra({ nome, valor, max, marca, cor, num, atributo, titulo }) {
    const pct = max ? Math.max(2, (valor / max) * 100) : 0;
    return `
        <button type="button" class="barra-linha" ${atributo} title="${escapeHtml(titulo)}">
            <span class="barra-nome">${escapeHtml(nome)}</span>
            <span class="barra-trilho">
                <span class="barra-fill ${cor}" style="width:${pct.toFixed(1)}%"></span>
                ${marca !== undefined ? `<span class="barra-media" style="left:${((marca / max) * 100).toFixed(1)}%"></span>` : ''}
            </span>
            <span class="barra-num">${num}</span>
        </button>`;
}

function blocoLojas(lojasPadrao) {
    const { media, lojas } = lojasPadrao;
    if (!lojas.length) {
        return `<p class="fato fato-ok">Nenhuma loja acima do padrão (média de ${fmtNumBR(media, 1)} cupons por loja).</p>`;
    }
    const lista = lojas.slice(0, RESUMO_MAX_BARRAS);
    const max = Math.max(...lista.map(l => l.q), media);
    return `
        <div class="resumo-barras barras-lojas">
            ${lista.map(l => linhaBarra({
                nome: semCodigo(l.nome), valor: l.q, max, marca: media,
                cor: l.vezes >= PADRAO_MULTIPLO_ALTO ? 'alta' : 'media',
                num: `<strong>${fmtNumBR(l.q)}</strong> · ${fmtVezes(l.vezes)}`,
                atributo: `data-loja="${escapeHtml(l.nome)}"`,
                titulo: `${l.nome}: ${fmtNumBR(l.q)} cupons, ${fmtNumBR(l.pct, 1)}% da rede. Clique para ver os cupons.`
            })).join('')}
        </div>
        <p class="resumo-nota">
            <span class="barra-media-legenda"></span> média de ${fmtNumBR(media, 1)} cupons por loja ·
            critério: ${PADRAO_MIN_CUPONS_LOJA}+ cupons e ${fmtVezes(PADRAO_MULTIPLO_MEDIA)} a média` +
            (lojas.length > lista.length ? ` · mais ${lojas.length - lista.length} no gráfico de lojas` : '') + `
        </p>`;
}

function blocoTabelas(porTabela, alteracoes) {
    if (!porTabela) {
        return '<p class="fato">Sem tabelas de desconto carregadas.</p>';
    }
    const lista = porTabela.tabelas.filter(t => t.nome !== SEM_TABELA && t.itens > 0).slice(0, RESUMO_MAX_BARRAS);
    if (!lista.length) return '<p class="fato fato-ok">Nenhum desconto nas lojas com tabela.</p>';
    const porTab = alteracoesPorTabela(alteracoes);

    // Uma tabela só (ex.: filtro numa tabela): uma barra não compara nada, vira uma frase
    if (lista.length === 1) {
        const t = lista[0];
        const alt = porTab[t.nome];
        return `
            <button type="button" class="resumo-tabela-unica" data-tabela="${escapeHtml(t.nome)}" title="${escapeHtml(t.nome)}: clique para ver o detalhe.">
                <strong>${escapeHtml(nomeCurtoTabela(t.nome))}</strong>:
                ${plural(t.itens, 'item', 'itens')} com desconto em ${fmtNumBR(t.lojasAtivas)} de ${plural(t.lojasTabela, 'loja', 'lojas')},
                ${alt ? `<span class="txt-${alt.alta ? 'alta' : 'media'}">${plural(alt.total, 'alteração sugerida', 'alterações sugeridas')}</span>` : 'sem alteração sugerida'}.
            </button>`;
    }
    const max = Math.max(...lista.map(t => t.itens));
    return `
        <div class="resumo-barras">
            ${lista.map(t => {
                const alt = porTab[t.nome];
                return linhaBarra({
                    // "PRIME (FIDELIDADE / LIMITE)" -> "PRIME"; o nome completo fica no title
                    nome: nomeCurtoTabela(t.nome), valor: t.itens, max,
                    cor: alt ? (alt.alta ? 'alta' : 'media') : 'neutra',
                    num: `<strong>${fmtNumBR(t.itens)}</strong> itens` + (alt ? ` · ${plural(alt.total, 'alteração', 'alterações')}` : ''),
                    atributo: `data-tabela="${escapeHtml(t.nome)}"`,
                    titulo: `${t.nome}: ${fmtNumBR(t.itens)} itens em ${fmtNumBR(t.lojasAtivas)} de ${fmtNumBR(t.lojasTabela)} loja(s). Clique para ver o detalhe.`
                });
            }).join('')}
        </div>
        <p class="resumo-nota">Itens com desconto por tabela · cor = tem alteração sugerida</p>`;
}

// Números que só informam: uma linha discreta no fim
function montarFatos({ totCupons, sumVendido, sumDesc, sumMargem, pctMedioDesc, kpisQtd, vendAlerta, linhaTop, diaCritico, prodTop, totalDias }) {
    const fatos = [];
    if (APP_CONFIG.mostrarValores) {
        fatos.push({ rotulo: 'Volume', valor: `${fmtBL.format(sumVendido)} vendidos, ${fmtBL.format(sumDesc)} de desconto (${pctMedioDesc}% em média)` });
        fatos.push({ rotulo: 'Margem líquida', valor: fmtBL.format(sumMargem) });
    } else {
        fatos.push({
            rotulo: 'Volume',
            valor: plural(totCupons, 'cupom', 'cupons') +
                (kpisQtd.temQtd ? `, ${plural(kpisQtd.sumQtd, 'item', 'itens')}` : '') +
                (kpisQtd.totalProdutos ? ` de ${plural(kpisQtd.totalProdutos, 'produto', 'produtos')}` : '')
        });
    }
    if (!vendAlerta.length) fatos.push({ rotulo: 'Vendedores', valor: '✓ dentro do padrão', ok: true });
    if (linhaTop.q) fatos.push({ rotulo: 'Linha com mais cupons', valor: `${linhaTop.nome} · ${fmtNumBR((linhaTop.q / totCupons) * 100, 0)}%` });
    if (diaCritico.v) fatos.push({ rotulo: 'Dia da semana com mais cupons', valor: `${diaCritico.n} · ${fmtNumBR(diaCritico.v, 1)} por dia em média` });
    if (prodTop) fatos.push({ rotulo: 'Produto mais recorrente', valor: `${prodTop.nome} · ${plural(prodTop.cupons, 'cupom', 'cupons')} em ${prodTop.dias} de ${totalDias} dias` });
    return fatos;
}

function gerarResumoExecutivo(dados) {
    const { totCupons, sumVendido, sumDesc, sumMargem, countPct, sumPctDesc, arrVend, arrLinha, diaData, gVend, periodoTexto, kpisQtd, tiposDesconto, recorrencia, lojasPadrao, porTabela, alteracoes } = dados;

    const mediaVend = totCupons / (gVend.size || 1);
    const vendAlerta = arrVend.filter(v => v.q > mediaVend * PADRAO_MULTIPLO_MEDIA);
    const pctMedioDesc = countPct ? (sumPctDesc / countPct).toFixed(1) : 0;
    const linhaTop = arrLinha.length ? arrLinha[0] : { nome: 'N/A', q: 0 };
    let diaCritico = { n: 'N/A', v: 0 };
    diaData.forEach(d => { if (d.v > diaCritico.v) diaCritico = d; });
    const totalDias = recorrencia.totalDias;
    const basePequena = totCupons < AMOSTRA_MIN_CUPONS || totalDias < AMOSTRA_MIN_DIAS;

    const manchete = montarManchete({ totCupons, lojasPadrao, alteracoes, vendAlerta });
    const acoes = montarAcoes({ lojasPadrao, vendAlerta, mediaVend, alteracoes, porTabela, linhaTop, totCupons });
    const fatos = montarFatos({ totCupons, sumVendido, sumDesc, sumMargem, pctMedioDesc, kpisQtd, vendAlerta, linhaTop, diaCritico, prodTop: recorrencia.produtos[0], totalDias });

    const meta = [
        `📅 ${escapeHtml(periodoTexto || 'Período não especificado')}`,
        tiposDesconto.length ? escapeHtml(tiposDesconto.join(', ')) : ''
    ].filter(Boolean).join(' <span class="sep">·</span> ');
    // Com filtro de tabela, os números não são da rede inteira: deixa isso visível (e no texto copiado)
    const filtro = textoFiltroTabelas();
    const chipFiltro = filtro
        ? ` <span class="sep">·</span> <span class="chip-filtro" title="O resumo considera só as lojas destas tabelas. Mude no filtro &quot;Tabela de desconto&quot;.">Filtro: ${escapeHtml(filtro)}</span>`
        : '';
    const avisoBase = basePequena
        ? `<span class="chip-aviso" title="Menos de ${AMOSTRA_MIN_CUPONS} cupons ou ${AMOSTRA_MIN_DIAS} dias: use como indício e confirme antes de agir.">base pequena: ${plural(totCupons, 'cupom', 'cupons')} em ${plural(totalDias, 'dia', 'dias')}</span>`
        : '';

    const content = document.getElementById('summary-content');
    content.innerHTML = `
        <div class="resumo-meta">${meta}${chipFiltro}${avisoBase}</div>
        <p class="resumo-manchete">${manchete}</p>
        <div class="resumo-corpo">
            <section>
                <h3 class="resumo-titulo">O que fazer</h3>
                <ul class="resumo-acoes">
                    ${acoes.map(a => `<li><span class="ponto ponto-${a.nivel}"></span><span>${a.html}</span></li>`).join('')}
                </ul>
                <div class="resumo-fatos">
                    ${fatos.map(f => `<div class="fato${f.ok ? ' fato-ok' : ''}"><span class="fato-rotulo">${f.rotulo}</span>${escapeHtml(f.valor)}</div>`).join('')}
                </div>
            </section>
            <section>
                <div class="resumo-secao">
                    <h3 class="resumo-titulo">Lojas acima do padrão</h3>
                    ${blocoLojas(lojasPadrao)}
                </div>
                <div class="resumo-secao">
                    <h3 class="resumo-titulo">Tabelas de desconto</h3>
                    ${blocoTabelas(porTabela, alteracoes)}
                </div>
            </section>
        </div>
    `;

    // Lojas e tabelas abrem o mesmo detalhe dos gráficos; o link usa o botão da seção de tabelas
    content.onclick = e => {
        const loja = e.target.closest('[data-loja]');
        const tabela = e.target.closest('[data-tabela]');
        if (e.target.closest('[data-exportar-alteracoes]')) {
            document.getElementById('btn-export-alteracoes')?.click();
        } else if (loja) {
            const chaves = DRILL_KEYS.chartLojas || (DRILL_KEYS.chartLojas = []);
            if (!chaves.includes(loja.dataset.loja)) chaves.push(loja.dataset.loja);
            abrirDetalhe('chartLojas', chaves.indexOf(loja.dataset.loja));
        } else if (tabela) {
            abrirDetalhe('chartTabelas', (DRILL_KEYS.chartTabelas || []).indexOf(tabela.dataset.tabela));
        }
    };

    // Mesmo conteúdo em texto, para colar no WhatsApp ou no e-mail
    const linhas = [
        '📝 RESUMO EXECUTIVO - FARMAPAULO',
        textoSemHtml(meta + chipFiltro + (basePequena ? ` · base pequena (${plural(totCupons, 'cupom', 'cupons')} em ${plural(totalDias, 'dia', 'dias')})` : '')),
        '',
        textoSemHtml(manchete),
        '',
        'O que fazer:',
        ...acoes.map(a => `- ${textoSemHtml(a.html.replace(/<(button|label)[^>]*>.*?<\/\1>/g, ''))}`)
    ];
    if (lojasPadrao.lojas.length) {
        linhas.push('', `Lojas acima do padrão (média de ${fmtNumBR(lojasPadrao.media, 1)} cupons por loja):`,
            ...lojasPadrao.lojas.map(l => `- ${semCodigo(l.nome)}: ${plural(l.q, 'cupom', 'cupons')} (${fmtVezes(l.vezes)} a média)`));
    }
    linhas.push('', ...fatos.map(f => `${f.rotulo}: ${f.valor}`));
    RESUMO_TEXTO = linhas.join('\n');
}

function initCopySummary() {
    const btnCopy = document.getElementById('btn-copy-summary');
    if (!btnCopy) return;

    btnCopy.addEventListener('click', async () => {
        // Texto montado em gerarResumoExecutivo, junto com a tela
        const copyText = RESUMO_TEXTO;
        if (!copyText) {
            alert('Nenhum resumo disponível para copiar. Importe uma planilha primeiro.');
            return;
        }

        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(copyText.trim());
            } else {
                const textArea = document.createElement('textarea');
                textArea.value = copyText.trim();
                textArea.style.position = 'fixed';
                textArea.style.left = '-999999px';
                textArea.style.top = '-999999px';
                document.body.appendChild(textArea);
                textArea.focus();
                textArea.select();
                document.execCommand('copy');
                textArea.remove();
            }

            const originalHTML = btnCopy.innerHTML;
            btnCopy.innerHTML = '<span>✓</span> Copiado!';
            btnCopy.style.borderColor = 'var(--color-green, #6ccb5f)';
            btnCopy.style.color = 'var(--color-green, #6ccb5f)';

            setTimeout(() => {
                btnCopy.innerHTML = originalHTML;
                btnCopy.style.borderColor = '';
                btnCopy.style.color = '';
            }, 2000);
        } catch (err) {
            console.error('Erro ao copiar resumo:', err);
            alert('Não foi possível copiar o resumo automaticamente.');
        }
    });
}


