// ==========================================
// MÓDULO JS: TABELAS DE DESCONTO (LOJA -> TABELA)
// ==========================================
// Cada loja pertence a uma tabela de desconto (PRIME, FLEX, POPULAR...).
// O mapeamento vem de um .txt, uma tabela por linha:
//     NOME DA TABELA; 3, 4, 6, 7
// Linhas vazias e linhas que começam com # são ignoradas.
// O último arquivo importado fica salvo no navegador (localStorage).

const TABELAS_STORAGE_KEY = 'fsp_tabelas_desconto';
const SEM_TABELA = 'SEM TABELA';

// { importadoEm: ISO, arquivo, tabelas: [{ nome, lojas: [numeros] }], lojaParaTabela: { numero: nome } }
let TABELAS_DESCONTO = null;

function temTabelasDesconto() {
    return !!(TABELAS_DESCONTO && TABELAS_DESCONTO.tabelas.length);
}

// Lê o .txt e devolve as tabelas, os erros de formato e as lojas repetidas em mais de uma tabela
function interpretarTabelasTxt(texto) {
    const tabelas = [];
    const porNome = {};
    const erros = [];

    String(texto || '').replace(/^﻿/, '').split(/\r?\n/).forEach((bruta, idx) => {
        const linha = bruta.trim();
        if (!linha || linha.startsWith('#')) return;

        const sep = linha.indexOf(';');
        if (sep === -1) {
            erros.push(`Linha ${idx + 1}: falta o ";" entre o nome da tabela e as lojas ("${linha}")`);
            return;
        }

        const nome = linha.slice(0, sep).trim().replace(/\s+/g, ' ');
        if (!nome) {
            erros.push(`Linha ${idx + 1}: nome da tabela vazio`);
            return;
        }

        const lojas = [];
        linha.slice(sep + 1).split(/[,;\s]+/).filter(Boolean).forEach(token => {
            const m = token.match(/^0*(\d+)$/);
            if (m) lojas.push(Number(m[1]));
            else erros.push(`Linha ${idx + 1} (${nome}): "${token}" não é um número de loja`);
        });

        // Mesmo nome em mais de uma linha: junta as lojas na mesma tabela
        const chave = nome.toUpperCase();
        if (!porNome[chave]) {
            porNome[chave] = { nome, lojas: [] };
            tabelas.push(porNome[chave]);
        }
        lojas.forEach(n => { if (!porNome[chave].lojas.includes(n)) porNome[chave].lojas.push(n); });
    });

    if (!tabelas.length && !erros.length) erros.push('Nenhuma tabela encontrada no arquivo.');

    const tabelasDaLoja = {};
    tabelas.forEach(t => t.lojas.forEach(n => {
        (tabelasDaLoja[n] = tabelasDaLoja[n] || []).push(t.nome);
    }));
    const duplicadas = Object.entries(tabelasDaLoja)
        .filter(([, nomes]) => nomes.length > 1)
        .map(([n, nomes]) => ({ loja: Number(n), tabelas: nomes }))
        .sort((a, b) => a.loja - b.loja);

    return { tabelas, erros, duplicadas };
}

function montarMapeamentoTabelas(tabelas, importadoEm, arquivo) {
    const lojaParaTabela = {};
    tabelas.forEach(t => t.lojas.forEach(n => { lojaParaTabela[n] = t.nome; }));
    return { importadoEm, arquivo, tabelas, lojaParaTabela };
}

function salvarTabelasLocal(mapa) {
    try {
        localStorage.setItem(TABELAS_STORAGE_KEY, JSON.stringify({
            importadoEm: mapa.importadoEm,
            arquivo: mapa.arquivo,
            tabelas: mapa.tabelas
        }));
        return true;
    } catch (err) {
        console.warn('Não foi possível salvar as tabelas de desconto no navegador:', err);
        return false;
    }
}

function carregarTabelasLocal() {
    try {
        const bruto = localStorage.getItem(TABELAS_STORAGE_KEY);
        if (!bruto) return null;
        const salvo = JSON.parse(bruto);
        if (!salvo || !Array.isArray(salvo.tabelas)) return null;
        const tabelas = salvo.tabelas
            .filter(t => t && t.nome && Array.isArray(t.lojas))
            .map(t => ({ nome: String(t.nome), lojas: t.lojas.map(Number).filter(n => Number.isInteger(n)) }));
        return tabelas.length ? montarMapeamentoTabelas(tabelas, salvo.importadoEm, salvo.arquivo) : null;
    } catch (err) {
        console.warn('Não foi possível ler as tabelas de desconto salvas:', err);
        return null;
    }
}

// Número da loja a partir do campo da planilha: "15 — GETULIO VARGAS", "015" ou 15
function getNumeroLoja(r) {
    const m = String(getFieldValue(r, 'loja') ?? '').match(/^\s*0*(\d+)/);
    return m ? Number(m[1]) : null;
}

function getTabelaPorNumero(numero) {
    if (!temTabelasDesconto()) return null;
    return (numero !== null && TABELAS_DESCONTO.lojaParaTabela[numero]) || SEM_TABELA;
}

// Tabela de desconto do registro; null quando nenhum .txt foi carregado
function getTabelaLoja(r) {
    if (!temTabelasDesconto()) return null;
    return getTabelaPorNumero(getNumeroLoja(r));
}

// Tabela a partir do nome de loja já formatado ("006 - 24HORAS", "Loja 99"), usado na exportação
function getTabelaPorNomeLoja(nome) {
    const m = String(nome || '').match(/(\d+)/);
    return getTabelaPorNumero(m ? Number(m[1]) : null);
}

// "PRIME, FLEX" com as tabelas distintas de uma lista de lojas
function listarTabelasDasLojas(lojas) {
    return Array.from(new Set(lojas.map(getTabelaPorNomeLoja))).sort().join(', ');
}

function nomeLojaPorNumero(numero) {
    return STORE_MAP[numero] || `Loja ${numero}`;
}

function totalLojasMapeadas() {
    return temTabelasDesconto() ? Object.keys(TABELAS_DESCONTO.lojaParaTabela).length : 0;
}

function fmtDataCurta(iso) {
    const d = iso ? new Date(iso) : null;
    if (!d || isNaN(d.getTime())) return '—';
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

// "Tabelas carregadas em DD/MM/AAAA – N lojas · ver" (tela inicial e cabeçalho)
function renderStatusTabelas() {
    const html = temTabelasDesconto()
        ? `🏷️ Tabelas carregadas em ${fmtDataCurta(TABELAS_DESCONTO.importadoEm)} – ${totalLojasMapeadas()} lojas · <a href="#" class="link-ver-tabelas" data-ver-tabelas>ver</a>`
        : '🏷️ Nenhuma tabela de desconto carregada';
    document.querySelectorAll('[data-tabelas-status]').forEach(el => { el.innerHTML = html; });
}

function abrirListaTabelas() {
    if (!temTabelasDesconto()) return;
    const tbody = TABELAS_DESCONTO.tabelas.map(t => `
        <tr>
            <td><strong>${escapeHtml(t.nome)}</strong></td>
            <td>${t.lojas.length}</td>
            <td>${t.lojas.slice().sort((a, b) => a - b).map(n => escapeHtml(nomeLojaPorNumero(n))).join('<br>') || '<span class="rec-sub">Nenhuma loja</span>'}</td>
        </tr>
    `).join('');

    mostrarDetalhe({
        titulo: 'Tabelas de desconto carregadas',
        resumo: `${TABELAS_DESCONTO.tabelas.length} tabela(s) · ${totalLojasMapeadas()} loja(s) · importado em ${fmtDataCurta(TABELAS_DESCONTO.importadoEm)}` +
            (TABELAS_DESCONTO.arquivo ? ` (${TABELAS_DESCONTO.arquivo})` : ''),
        secoes: [{ thead: '<tr><th>Tabela</th><th>Qtd. Lojas</th><th>Lojas</th></tr>', tbody }]
    });
}

// .txt salvo no Bloco de Notas pode vir em UTF-8 ou em ANSI (Windows-1252)
function lerTextoArquivo(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = e => {
            const bytes = new Uint8Array(e.target.result);
            try {
                resolve(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
            } catch {
                resolve(new TextDecoder('windows-1252').decode(bytes));
            }
        };
        reader.onerror = () => reject(reader.error);
        reader.readAsArrayBuffer(file);
    });
}

// Importa um novo .txt: substitui o anterior só se o arquivo for válido
async function importarArquivoTabelas(file) {
    let texto;
    try {
        texto = await lerTextoArquivo(file);
    } catch (err) {
        console.error('Erro ao ler o arquivo de tabelas:', err);
        alert('Não foi possível ler o arquivo de tabelas de desconto.');
        return false;
    }

    const { tabelas, erros, duplicadas } = interpretarTabelasTxt(texto);

    if (erros.length) {
        alert(`Arquivo "${file.name}" não aceito: corrija as linhas abaixo e importe de novo.\n\n` +
            erros.slice(0, 15).join('\n') + (erros.length > 15 ? `\n... e mais ${erros.length - 15}` : '') +
            '\n\nFormato esperado, uma tabela por linha:\nNOME DA TABELA; 3, 4, 6, 7');
        return false;
    }

    if (duplicadas.length) {
        alert(`Arquivo "${file.name}" não aceito: cada loja deve estar em uma única tabela.\n\nLojas em mais de uma tabela:\n` +
            duplicadas.map(d => `• ${nomeLojaPorNumero(d.loja)}: ${d.tabelas.join(', ')}`).join('\n') +
            (TABELAS_DESCONTO ? '\n\nAs tabelas carregadas anteriormente continuam valendo.' : ''));
        return false;
    }

    TABELAS_DESCONTO = montarMapeamentoTabelas(tabelas, new Date().toISOString(), file.name);
    const salvo = salvarTabelasLocal(TABELAS_DESCONTO);
    renderStatusTabelas();
    document.dispatchEvent(new CustomEvent('tabelas-desconto-atualizadas'));

    if (!salvo) {
        alert('Tabelas carregadas, mas o navegador não permitiu salvá-las. Na próxima vez será preciso importar o arquivo de novo.');
    }
    return true;
}

function initTabelasDesconto() {
    TABELAS_DESCONTO = carregarTabelasLocal();
    renderStatusTabelas();

    const input = document.getElementById('file-input-tabelas');
    if (input) {
        input.addEventListener('change', async e => {
            if (e.target.files.length) await importarArquivoTabelas(e.target.files[0]);
            input.value = '';
        });
    }

    document.addEventListener('click', e => {
        if (e.target.closest('[data-ver-tabelas]')) {
            e.preventDefault();
            abrirListaTabelas();
        }
    });
}

// ------------------------------------------
// FILTRO E AGREGAÇÃO POR TABELA
// ------------------------------------------

// null = todas as tabelas; senão, Set com os nomes selecionados no filtro
let FILTRO_TABELAS = null;

const CORES_TABELA = ['#378ADD', '#D85A30', '#1D9E75', '#BA7517', '#7F77DD', '#D4537E', '#639922', '#E24B4A', '#1ABC9C', '#F39C12'];

function getCorTabela(nome) {
    if (nome === SEM_TABELA || !temTabelasDesconto()) return '#888780';
    const idx = TABELAS_DESCONTO.tabelas.findIndex(t => t.nome === nome);
    return CORES_TABELA[(idx < 0 ? 0 : idx) % CORES_TABELA.length];
}

function tabelaPassaFiltro(nome) {
    return !FILTRO_TABELAS || FILTRO_TABELAS.has(nome);
}

// Sem .txt carregado ou com todas as tabelas marcadas, devolve os registros sem alteração
function filtrarPorTabela(records) {
    if (!temTabelasDesconto() || !FILTRO_TABELAS) return records;
    return records.filter(r => FILTRO_TABELAS.has(getTabelaLoja(r)));
}

// Lojas da planilha que não estão em nenhuma tabela do .txt (cadastro faltando)
function listarLojasSemTabela(records) {
    if (!temTabelasDesconto()) return [];
    const lojas = new Map();
    records.forEach(r => {
        const num = getNumeroLoja(r);
        if (getTabelaPorNumero(num) === SEM_TABELA) {
            lojas.set(num ?? 'N/A', num !== null ? nomeLojaPorNumero(num) : `Loja ${getFieldValue(r, 'loja') || 'N/A'}`);
        }
    });
    return Array.from(lojas.entries()).sort((a, b) => (a[0] === 'N/A') - (b[0] === 'N/A') || a[0] - b[0]).map(([, nome]) => nome);
}

// Espalhado = 2+ lojas e 3+ clientes (indica preço); Concentrado = 1 loja ou 1–2 clientes
// (indica caso de cliente/loja). Sem coluna de cliente, decide só pelo nº de lojas.
function classificarCategoria(item, temCliente) {
    const espalhado = item.lojas >= 2 && (!temCliente || item.clientes >= 3);
    return espalhado ? 'Espalhado' : 'Concentrado';
}

function novoAcumuladoTabela(nome) {
    return { nome, itens: 0, qtd: 0, cupons: new Set(), lojas: new Set(), clientes: new Set(), dias: new Set(), categorias: {} };
}

function somarAcumulado(acc, { qtd, cupom, loja, cliente, dia, cat }) {
    acc.itens++;
    acc.qtd += qtd;
    if (cupom) acc.cupons.add(`${loja}|${cupom}`);
    acc.lojas.add(loja);
    if (cliente) acc.clientes.add(cliente);
    if (dia) acc.dias.add(dia);
    if (cat !== undefined) acc.categorias[cat] = (acc.categorias[cat] || 0) + 1;
}

const ordenarPorItens = (a, b) => b.itens - a.itens || b.qtd - a.qtd || String(a.nome).localeCompare(String(b.nome));

// Itens (linhas com desconto), quantidade, cupons, lojas e clientes por tabela de desconto,
// com as categorias, os produtos e as lojas de cada tabela. null sem .txt carregado.
function agregarPorTabela(records) {
    if (!temTabelasDesconto()) return null;

    const temCliente = records.some(r => getFieldValue(r, 'cliente'));
    const porTabela = {};

    records.forEach(r => {
        const num = getNumeroLoja(r);
        const tabela = getTabelaPorNumero(num);
        const loja = num !== null ? nomeLojaPorNumero(num) : `Loja ${getFieldValue(r, 'loja') || 'N/A'}`;
        const cat = getFieldValue(r, 'categoria');
        const produto = getFieldValue(r, 'produto');
        const data = parseDateValue(getFieldValue(r, 'data'));
        const qtdRaw = getFieldValue(r, 'qtd');
        const reg = {
            qtd: qtdRaw !== null ? parseStrToNum(qtdRaw) : 0,
            cupom: getFieldValue(r, 'cupom'),
            loja,
            cliente: getFieldValue(r, 'cliente'),
            dia: data ? data.toISOString().split('T')[0] : null,
            cat
        };

        if (!porTabela[tabela]) {
            porTabela[tabela] = { total: novoAcumuladoTabela(tabela), categorias: {}, produtos: {}, lojas: {} };
        }
        const t = porTabela[tabela];
        somarAcumulado(t.total, reg);

        if (!t.categorias[cat]) t.categorias[cat] = novoAcumuladoTabela(cat);
        somarAcumulado(t.categorias[cat], reg);

        if (produto) {
            const chave = getChaveProduto(r);
            if (!t.produtos[chave]) t.produtos[chave] = Object.assign(novoAcumuladoTabela(produto), { fabricante: getFieldValue(r, 'fabricante'), cod: getFieldValue(r, 'codProduto') || '' });
            somarAcumulado(t.produtos[chave], reg);
        }

        if (!t.lojas[loja]) t.lojas[loja] = Object.assign(novoAcumuladoTabela(loja), { numero: num });
        somarAcumulado(t.lojas[loja], reg);
    });

    const resumir = acc => ({
        nome: acc.nome,
        itens: acc.itens,
        qtd: acc.qtd,
        cupons: acc.cupons.size,
        lojas: acc.lojas.size,
        clientes: acc.clientes.size,
        dias: acc.dias.size,
        topCategoria: Object.entries(acc.categorias).sort((a, b) => b[1] - a[1])[0]?.[0] || ''
    });

    // Tabelas do .txt entram mesmo sem desconto no período (desde que passem no filtro)
    const nomes = TABELAS_DESCONTO.tabelas.map(t => t.nome).filter(tabelaPassaFiltro);
    if (porTabela[SEM_TABELA]) nomes.push(SEM_TABELA);

    const tabelas = nomes.map(nome => {
        const t = porTabela[nome] || { total: novoAcumuladoTabela(nome), categorias: {}, produtos: {}, lojas: {} };
        const lojasDoTxt = nome === SEM_TABELA ? [] : TABELAS_DESCONTO.tabelas.find(x => x.nome === nome).lojas;
        const lojasTabela = nome === SEM_TABELA ? t.total.lojas.size : lojasDoTxt.length;

        // Lojas da tabela sem nenhum desconto no período entram no ranking com zero
        lojasDoTxt.forEach(n => {
            const loja = nomeLojaPorNumero(n);
            if (!t.lojas[loja]) t.lojas[loja] = Object.assign(novoAcumuladoTabela(loja), { numero: n });
        });

        const categorias = Object.values(t.categorias).map(resumir).sort(ordenarPorItens);
        categorias.forEach(c => { c.classe = classificarCategoria(c, temCliente); });

        const total = resumir(t.total);
        return {
            ...total,
            lojasAtivas: total.lojas,
            lojasTabela,
            itensPorLoja: lojasTabela ? total.itens / lojasTabela : 0,
            categorias,
            // categoria do produto = topCategoria (a mais frequente nas vendas dele)
            produtos: Object.values(t.produtos).map(p => ({ ...resumir(p), fabricante: p.fabricante, cod: p.cod }))
                .sort((a, b) => b.lojas - a.lojas || b.clientes - a.clientes || ordenarPorItens(a, b)),
            lojasRanking: Object.values(t.lojas).map(l => ({ ...resumir(l), numero: l.numero })).sort(ordenarPorItens)
        };
    }).sort((a, b) => (a.nome === SEM_TABELA) - (b.nome === SEM_TABELA) || ordenarPorItens(a, b));

    return { tabelas, temCliente };
}
