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
