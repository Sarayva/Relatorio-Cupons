// ==========================================
// MÓDULO JS: CORE APP (LEITURA, TEMAS E TABS)
// ==========================================

let isDarkTheme = true;
let GLOBAL_RECORDS = [];
let GLOBAL_EXPORT_DATA = {};
let chartsObj = {};
let DRILL_KEYS = {};
let tempDualFileA = null;

// Planilha(s) carregada(s) sem o filtro de tabela de desconto:
//   { modo: 'semanal', records } ou { modo: 'mensal', recordsA, recordsB, nameA, nameB }
// GLOBAL_RECORDS guarda os registros já filtrados, usados por todo o painel.
let FONTE_DADOS = null;

function getRecordsSemFiltro() {
    if (!FONTE_DADOS) return GLOBAL_RECORDS;
    return FONTE_DADOS.modo === 'mensal' ? [...FONTE_DADOS.recordsA, ...FONTE_DADOS.recordsB] : FONTE_DADOS.records;
}

Chart.register(ChartDataLabels);
Chart.defaults.font.family = "'Inter', sans-serif";

document.addEventListener('DOMContentLoaded', () => {
    renderAppVersion();
    aplicarConfigValores();
    initThemeToggle();
    initBrandHomeNav();
    initTabSwitching();
    initFileInputs();
    initDragAndDrop();
    initCopySummary();
    initBaixarCards();
    initListaTabelas();
    initDrilldown();
    initTabelasDesconto();
    initFiltroTabelas();
});

function initThemeToggle() {
    const heroLogo = document.getElementById('hero-logo-img');
    const dashLogo = document.getElementById('dash-logo');
    const toggleButtons = document.querySelectorAll('.btn-toggle-trigger');

    toggleButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            document.body.classList.toggle('light-theme');
            isDarkTheme = !document.body.classList.contains('light-theme');

            if (isDarkTheme) {
                if (heroLogo) heroLogo.src = 'imagens/para fundo claro.png';
                if (dashLogo) dashLogo.src = 'imagens/para fundo claro.png';
                toggleButtons.forEach(b => {
                    b.querySelector('.theme-btn-icon').innerText = '☀️';
                    b.querySelector('.theme-btn-label').innerText = 'Modo Claro';
                });
            } else {
                if (heroLogo) heroLogo.src = 'imagens/para fundo branco.png';
                if (dashLogo) dashLogo.src = 'imagens/para fundo branco.png';
                toggleButtons.forEach(b => {
                    b.querySelector('.theme-btn-icon').innerText = '🌙';
                    b.querySelector('.theme-btn-label').innerText = 'Modo Escuro';
                });
            }

            Chart.defaults.color = isDarkTheme ? '#ffffff' : '#111827';

            if (GLOBAL_RECORDS.length > 0) {
                calcularDashboard(GLOBAL_RECORDS);
            }
            if (typeof GLOBAL_SELECTED_WEEKS !== 'undefined' && GLOBAL_SELECTED_WEEKS.length > 0 && typeof GLOBAL_SEMANAS_MAP !== 'undefined') {
                const compMultiRes = processarComparativoMultiSemanas(GLOBAL_SEMANAS_MAP, GLOBAL_SELECTED_WEEKS);
                renderComparativoDashboard(compMultiRes);
            }
        });
    });
}

function initBrandHomeNav() {
    const headerBrand = document.querySelector('.header-brand');
    if (headerBrand) {
        headerBrand.addEventListener('click', () => {
            tempDualFileA = null;
            document.getElementById('dash-header').classList.add('hidden');
            document.getElementById('dashboard').classList.add('hidden');
            document.getElementById('view-mode-bar').classList.add('hidden');
            document.getElementById('hero-screen').style.display = 'flex';
            
            const fileInput = document.getElementById('file-input');
            const fileInputDual = document.getElementById('file-input-dual');
            if (fileInput) fileInput.value = '';
            if (fileInputDual) fileInputDual.value = '';

            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }
}

function initTabSwitching() {
    const tabOverview = document.getElementById('tab-overview');
    const tabComparison = document.getElementById('tab-comparison');
    const overviewView = document.getElementById('overview-view');
    const comparisonView = document.getElementById('comparison-view');
    const compSelectors = document.getElementById('comparison-selectors');

    if (tabOverview && tabComparison) {
        tabOverview.addEventListener('click', () => {
            tabOverview.classList.add('active');
            tabComparison.classList.remove('active');
            overviewView.classList.remove('hidden');
            comparisonView.classList.add('hidden');
            if (compSelectors) compSelectors.classList.add('hidden');
        });

        tabComparison.addEventListener('click', () => {
            tabComparison.classList.add('active');
            tabOverview.classList.remove('active');
            comparisonView.classList.remove('hidden');
            overviewView.classList.add('hidden');
            if (compSelectors) compSelectors.classList.remove('hidden');
        });
    }
}

function initFileInputs() {
    const fileInput = document.getElementById('file-input');
    if (fileInput) {
        fileInput.addEventListener('change', e => {
            if (e.target.files.length) processFile(e.target.files[0]);
        });
    }

    const fileInputDual = document.getElementById('file-input-dual');
    if (fileInputDual) {
        fileInputDual.addEventListener('change', e => {
            const files = Array.from(e.target.files);
            if (files.length >= 2) {
                tempDualFileA = null;
                processDualFiles(files[0], files[1]);
                fileInputDual.value = '';
            } else if (files.length === 1) {
                if (!tempDualFileA) {
                    tempDualFileA = files[0];
                    fileInputDual.value = '';
                    alert(`1º Arquivo Selecionado: "${tempDualFileA.name}"!\n\nAgora selecione o 2º arquivo de mês fechado para comparar.`);
                    setTimeout(() => fileInputDual.click(), 300);
                } else {
                    const fileB = files[0];
                    const fileA = tempDualFileA;
                    tempDualFileA = null;
                    fileInputDual.value = '';
                    processDualFiles(fileA, fileB);
                }
            }
        });
    }

    const btnExport = document.getElementById('btn-export');
    if (btnExport) {
        btnExport.addEventListener('click', exportarExcelProfissional);
    }

    const btnAlteracoes = document.getElementById('btn-export-alteracoes');
    if (btnAlteracoes) {
        btnAlteracoes.addEventListener('click', exportarAlteracoes);
    }
}

function initDragAndDrop() {
    const heroScreen = document.getElementById('hero-screen');
    if (!heroScreen) return;

    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        window.addEventListener(eventName, e => e.preventDefault());
    });

    ['dragenter', 'dragover'].forEach(eventName => {
        heroScreen.addEventListener(eventName, () => heroScreen.classList.add('dragover'));
    });

    ['dragleave', 'drop'].forEach(eventName => {
        heroScreen.addEventListener(eventName, () => heroScreen.classList.remove('dragover'));
    });

    window.addEventListener('drop', e => {
        e.preventDefault();
        if (e.dataTransfer && e.dataTransfer.files) {
            // O .txt das tabelas de desconto vai para o importador de tabelas
            const todos = Array.from(e.dataTransfer.files);
            const txt = todos.find(f => /\.txt$/i.test(f.name));
            if (txt) importarArquivoTabelas(txt);
            const files = todos.filter(f => !/\.txt$/i.test(f.name));
            if (files.length >= 2) {
                tempDualFileA = null;
                processDualFiles(files[0], files[1]);
            } else if (files.length === 1) {
                if (!tempDualFileA) {
                    tempDualFileA = files[0];
                    alert(`1º Arquivo Recebido: "${tempDualFileA.name}"!\n\nAgora solte ou selecione o 2º arquivo de mês fechado para comparar.`);
                } else {
                    const fileB = files[0];
                    const fileA = tempDualFileA;
                    tempDualFileA = null;
                    processDualFiles(fileA, fileB);
                }
            }
        }
    });
}

function parseExcelRecords(sheetData) {
    let headerIdx = -1;

    // Busca a linha que tem pelo menos 3 celulas preenchidas E contem nomes de colunas
    for (let i = 0; i < Math.min(sheetData.length, 30); i++) {
        const row = sheetData[i];
        if (!row || !Array.isArray(row)) continue;

        const filledCells = row.filter(c => c !== undefined && c !== null && String(c).trim() !== '');
        if (filledCells.length < 3) continue; // Pula titulos e celulas mescladas unicas

        const rowStr = JSON.stringify(row).toUpperCase();
        if (
            rowStr.includes("CUPOM") || 
            rowStr.includes("VENDEDOR") || 
            rowStr.includes("CATEGOR") || 
            rowStr.includes("FILIAL") || 
            rowStr.includes("LOJA") || 
            rowStr.includes("NVR") ||
            rowStr.includes("VENDA") ||
            rowStr.includes("DESCONTO")
        ) {
            headerIdx = i;
            break;
        }
    }

    if (headerIdx === -1) {
        for (let i = 0; i < Math.min(sheetData.length, 20); i++) {
            const row = sheetData[i];
            if (row && Array.isArray(row)) {
                const filled = row.filter(c => c !== undefined && c !== null && String(c).trim() !== '');
                if (filled.length >= 3) {
                    headerIdx = i;
                    break;
                }
            }
        }
    }

    if (headerIdx === -1) headerIdx = 0;

    const headers = sheetData[headerIdx].map(h => String(h || '').trim());
    const rawRows = sheetData.slice(headerIdx + 1);

    const ffilled = [];
    let lastSeen = {};

    rawRows.forEach(row => {
        if (!row || row.length === 0) return;

        const rowStr = JSON.stringify(row).toUpperCase();
        if (
            rowStr.includes("TOTAIS") || 
            rowStr.includes("TOTAL") || 
            rowStr.includes("USUÁRIO:") || 
            rowStr.includes("USUARIO:") || 
            rowStr.includes("PDV_RESUMO_FILIAL") ||
            rowStr.includes("ÁRVORE MERCADOLÓGICA") ||
            rowStr.includes("ARVORE MERCADOLOGICA")
        ) {
            return;
        }

        let obj = {};
        let hasValue = false;

        headers.forEach((h, colIdx) => {
            if (!h) return;
            let val = row[colIdx];

            if (val !== undefined && val !== null && String(val).trim() !== '') {
                obj[h] = val;
                lastSeen[h] = val;
                hasValue = true;
            } else {
                let hUpper = h.toUpperCase();
                if (
                    hUpper.includes('FILIAL') || 
                    hUpper.includes('LOJA') || 
                    hUpper.includes('DATA') || 
                    hUpper.includes('CUPOM') || 
                    hUpper.includes('VENDEDOR') ||
                    hUpper.includes('CATEGOR') ||
                    hUpper.includes('GRUPO') ||
                    hUpper.includes('SECAO') ||
                    hUpper.includes('SECÂO') ||
                    hUpper.includes('DEPARTAM') ||
                    hUpper.includes('TIPO')
                ) {
                    obj[h] = lastSeen[h];
                } else {
                    obj[h] = val;
                }
            }
        });

        if (hasValue) ffilled.push(obj);
    });

    return ffilled;
}

function readExcelFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = e => {
            try {
                const data = new Uint8Array(e.target.result);
                const workbook = XLSX.read(data, { type: 'array' });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                const json = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });
                const records = parseExcelRecords(json);
                resolve(records);
            } catch (err) {
                reject(err);
            }
        };
        reader.onerror = err => reject(err);
        reader.readAsArrayBuffer(file);
    });
}

async function processFile(file) {
    document.getElementById('loader').style.display = 'block';
    document.getElementById('hero-screen').style.display = 'none';

    try {
        const records = await readExcelFile(file);
        FONTE_DADOS = { modo: 'semanal', records };
        FILTRO_TABELAS = null;
        GLOBAL_RECORDS = filtrarPorTabela(records);

        document.getElementById('dash-header').classList.remove('hidden');
        document.getElementById('dashboard').classList.remove('hidden');
        document.getElementById('btn-export').disabled = false;

        // Calcular Visão Geral
        calcularDashboard(GLOBAL_RECORDS);

        // Processar Semanas
        GLOBAL_SEMANAS_MAP = agruparPorSemanas(GLOBAL_RECORDS, records);

        // Ordenar semanas cronologicamente (da menor data para a maior)
        const listaSemanas = ordenarPeriodos(Object.keys(GLOBAL_SEMANAS_MAP), GLOBAL_SEMANAS_MAP);

        const viewModeBar = document.getElementById('view-mode-bar');
        const selectBase = document.getElementById('select-week-base');
        const selectTarget = document.getElementById('select-week-target');

        if (listaSemanas.length >= 1) {
            viewModeBar.classList.remove('hidden');

            const optionsContainer = document.getElementById('options-ms-weeks');
            const btnMsWeeks = document.getElementById('btn-ms-weeks');
            const dropdownWeeks = document.getElementById('dropdown-ms-weeks');
            const labelWeeks = document.getElementById('label-ms-weeks');

            // Render options (todas selecionadas por padrão)
            optionsContainer.innerHTML = listaSemanas.map((s) => `
                <label class="ms-option-label">
                    <input type="checkbox" value="${s}" checked>
                    <span>${s}${ehPeriodoParcial(GLOBAL_SEMANAS_MAP[s]) ? ` <span class="rec-sub">(${rotuloDiasPeriodo(GLOBAL_SEMANAS_MAP[s])})</span>` : ''}</span>
                </label>
            `).join('');

            const updateSelection = () => {
                const checkedWeeks = Array.from(optionsContainer.querySelectorAll('input[type="checkbox"]:checked')).map(c => c.value);

                // Guarantee at least 1 checked
                if (checkedWeeks.length === 0) {
                    optionsContainer.querySelector('input[type="checkbox"]').checked = true;
                    checkedWeeks.push(listaSemanas[0]);
                }

                GLOBAL_SELECTED_WEEKS = checkedWeeks;

                // Update Button Label
                if (checkedWeeks.length === listaSemanas.length) {
                    labelWeeks.innerText = `Todas as Semanas (${checkedWeeks.length})`;
                } else if (checkedWeeks.length === 1) {
                    labelWeeks.innerText = checkedWeeks[0];
                } else {
                    labelWeeks.innerText = `${checkedWeeks.length} Semanas Selecionadas`;
                }

                const compMultiRes = processarComparativoMultiSemanas(GLOBAL_SEMANAS_MAP, checkedWeeks);
                renderComparativoDashboard(compMultiRes);
            };

            // Event Listeners for dropdown button
            btnMsWeeks.onclick = (e) => {
                e.stopPropagation();
                dropdownWeeks.classList.toggle('hidden');
            };

            // Event Listener for Checkbox changes
            optionsContainer.onchange = updateSelection;

            // Action Buttons
            document.getElementById('btn-all-weeks').onclick = (e) => {
                e.stopPropagation();
                optionsContainer.querySelectorAll('input[type="checkbox"]').forEach(c => c.checked = true);
                updateSelection();
            };

            document.getElementById('btn-clear-weeks').onclick = (e) => {
                e.stopPropagation();
                optionsContainer.querySelectorAll('input[type="checkbox"]').forEach((c, idx) => c.checked = idx === 0);
                updateSelection();
            };

            // Close dropdown on outside click
            if (!window.msOutsideClickListening) {
                window.msOutsideClickListening = true;
                document.addEventListener('click', (e) => {
                    if (!e.target.closest('#comparison-selectors')) {
                        const dWeeks = document.getElementById('dropdown-ms-weeks');
                        if (dWeeks) dWeeks.classList.add('hidden');
                    }
                });
            }

            // Initial call to set labels & render
            updateSelection();

        } else {
            viewModeBar.classList.add('hidden');
        }

        montarFiltroTabelas();

    } catch (err) {
        console.error('Erro ao ler a planilha:', err);
        alert('Ocorreu um erro ao processar o arquivo Excel: ' + err.message);
        document.getElementById('hero-screen').style.display = 'flex';
        document.getElementById('dash-header').classList.add('hidden');
        document.getElementById('dashboard').classList.add('hidden');
    } finally {
        document.getElementById('loader').style.display = 'none';
    }
}

// Converte "AAAAMMDD" em "dd/mm/aa"; devolve null se nao for uma data real.
function dataCompactaParaCurta(s) {
    const ano = +s.slice(0, 4), mes = +s.slice(4, 6), dia = +s.slice(6, 8);
    const d = new Date(ano, mes - 1, dia);
    if (d.getFullYear() !== ano || d.getMonth() !== mes - 1 || d.getDate() !== dia) return null;
    const p = n => String(n).padStart(2, '0');
    return `${p(dia)}/${p(mes)}/${String(ano).slice(-2)}`;
}

// "tipo-desconto-20261101-20261130 (1)" -> "01/11/26 a 30/11/26".
// Sem data valida no nome, devolve o nome como veio.
function formatarNomePeriodo(nome) {
    const datas = (nome.match(/(?<!\d)\d{8}(?!\d)/g) || [])
        .map(dataCompactaParaCurta)
        .filter(Boolean);
    if (datas.length >= 2) return `${datas[0]} a ${datas[1]}`;
    if (datas.length === 1) return datas[0];
    return nome;
}

async function processDualFiles(fileA, fileB) {
    document.getElementById('loader').style.display = 'block';
    document.getElementById('hero-screen').style.display = 'none';

    try {
        const recordsA = await readExcelFile(fileA);
        const recordsB = await readExcelFile(fileB);

        const nameA = formatarNomePeriodo(fileA.name.replace(/\.[^/.]+$/, "").replace(/^relatorio/i, "").trim()) || "Mês Base";
        const nameB = formatarNomePeriodo(fileB.name.replace(/\.[^/.]+$/, "").replace(/^relatorio/i, "").trim()) || "Mês Alvo";

        FONTE_DADOS = { modo: 'mensal', recordsA, recordsB, nameA, nameB };
        FILTRO_TABELAS = null;
        GLOBAL_RECORDS = filtrarPorTabela([...recordsA, ...recordsB]);

        document.getElementById('dash-header').classList.remove('hidden');
        document.getElementById('dashboard').classList.remove('hidden');
        document.getElementById('btn-export').disabled = false;

        // Calcular Visão Geral Consolidada
        calcularDashboard(GLOBAL_RECORDS);

        // Processar Comparativo Mensal Mês A vs Mês B
        const dualRes = processarDoisMeses(filtrarPorTabela(recordsA), filtrarPorTabela(recordsB), nameA, nameB);
        GLOBAL_SEMANAS_MAP = dualRes.mesesMap;
        GLOBAL_SELECTED_WEEKS = dualRes.chaves;

        const viewModeBar = document.getElementById('view-mode-bar');
        viewModeBar.classList.remove('hidden');

        // No modo mensal os 2 meses ficam fixos no seletor (sem alternancia)
        const optionsContainer = document.getElementById('options-ms-weeks');
        optionsContainer.innerHTML = dualRes.chaves.map((m) => `
            <label class="ms-option-label">
                <input type="checkbox" value="${m}" checked disabled>
                <span>${m}</span>
            </label>
        `).join('');
        optionsContainer.onchange = null;
        document.getElementById('label-ms-weeks').innerText = dualRes.chaves.join(' vs ');
        document.getElementById('btn-ms-weeks').onclick = (e) => {
            e.stopPropagation();
            document.getElementById('dropdown-ms-weeks').classList.toggle('hidden');
        };
        document.getElementById('btn-all-weeks').onclick = (e) => e.stopPropagation();
        document.getElementById('btn-clear-weeks').onclick = (e) => e.stopPropagation();

        renderComparativoDashboard(dualRes.resultado);
        montarFiltroTabelas();

        // Muda automaticamente para a aba comparativa ao carregar 2 meses
        document.getElementById('tab-comparison').click();

    } catch (err) {
        console.error('Erro ao ler os 2 arquivos:', err);
        alert('Ocorreu um erro ao processar os arquivos de Análise Mensal: ' + err.message);
        document.getElementById('hero-screen').style.display = 'flex';
        document.getElementById('dash-header').classList.add('hidden');
        document.getElementById('dashboard').classList.add('hidden');
    } finally {
        document.getElementById('loader').style.display = 'none';
    }
}

// ==========================================
// FILTRO "TABELA DE DESCONTO" (FILTRA TODO O PAINEL)
// ==========================================

// Recalcula Visão Geral e Comparativo com o filtro de tabela atual
function atualizarPainelFiltrado() {
    if (!FONTE_DADOS) return;

    if (FONTE_DADOS.modo === 'mensal') {
        const recsA = filtrarPorTabela(FONTE_DADOS.recordsA);
        const recsB = filtrarPorTabela(FONTE_DADOS.recordsB);
        GLOBAL_RECORDS = [...recsA, ...recsB];
        calcularDashboard(GLOBAL_RECORDS);
        const dualRes = processarDoisMeses(recsA, recsB, FONTE_DADOS.nameA, FONTE_DADOS.nameB);
        GLOBAL_SEMANAS_MAP = dualRes.mesesMap;
        GLOBAL_SELECTED_WEEKS = dualRes.chaves;
        renderComparativoDashboard(dualRes.resultado);
        return;
    }

    GLOBAL_RECORDS = filtrarPorTabela(FONTE_DADOS.records);
    calcularDashboard(GLOBAL_RECORDS);
    GLOBAL_SEMANAS_MAP = agruparPorSemanas(GLOBAL_RECORDS, FONTE_DADOS.records);
    if (GLOBAL_SELECTED_WEEKS.length) {
        renderComparativoDashboard(processarComparativoMultiSemanas(GLOBAL_SEMANAS_MAP, GLOBAL_SELECTED_WEEKS));
    }
}

// Opções do filtro: tabelas do .txt e, se houver loja fora dele, "SEM TABELA"
function montarFiltroTabelas() {
    const container = document.getElementById('filtro-tabelas');
    if (!container) return;

    if (!temTabelasDesconto() || !FONTE_DADOS) {
        container.classList.add('hidden');
        return;
    }

    const nomes = TABELAS_DESCONTO.tabelas.map(t => t.nome);
    if (listarLojasSemTabela(getRecordsSemFiltro()).length) nomes.push(SEM_TABELA);

    // Nome curto ("PRIME") na lista; o complemento comum a todas
    // ("FIDELIDADE / LIMITE") aparece uma vez só, ao lado do título do filtro
    // Sem complemento comum, mantém o nome inteiro (dois nomes curtos poderiam coincidir)
    const comum = complementoComumTabelas();
    const rotulo = n => comum ? nomeCurtoTabela(n) : n;
    const complemento = document.getElementById('filtro-tabelas-complemento');
    if (complemento) complemento.textContent = comum ? `(${comum.toLowerCase()})` : '';

    const options = document.getElementById('options-ms-tabelas');
    options.innerHTML = nomes.map(n => `
        <label class="ms-option-label" title="${escapeHtml(n)}">
            <input type="checkbox" value="${escapeHtml(n)}" ${tabelaPassaFiltro(n) ? 'checked' : ''}>
            <span class="dot-tabela" style="background:${getCorTabela(n)}"></span>
            <span>${escapeHtml(rotulo(n))}</span>
        </label>
    `).join('');

    const atualizarRotulo = marcadas => {
        document.getElementById('label-ms-tabelas').innerText =
            marcadas.length === nomes.length ? `Todas as Tabelas (${nomes.length})`
                : marcadas.length === 1 ? rotulo(marcadas[0])
                    : `${marcadas.length} Tabelas Selecionadas`;
    };

    const aplicar = () => {
        const checks = Array.from(options.querySelectorAll('input[type="checkbox"]'));
        if (!checks.some(c => c.checked)) checks[0].checked = true; // pelo menos 1 marcada
        const marcadas = checks.filter(c => c.checked).map(c => c.value);
        FILTRO_TABELAS = marcadas.length === nomes.length ? null : new Set(marcadas);
        atualizarRotulo(marcadas);
        atualizarPainelFiltrado();
    };

    options.onchange = aplicar;
    document.getElementById('btn-all-tabelas').onclick = e => {
        e.stopPropagation();
        options.querySelectorAll('input[type="checkbox"]').forEach(c => { c.checked = true; });
        aplicar();
    };
    document.getElementById('btn-clear-tabelas').onclick = e => {
        e.stopPropagation();
        options.querySelectorAll('input[type="checkbox"]').forEach((c, idx) => { c.checked = idx === 0; });
        aplicar();
    };

    atualizarRotulo(nomes.filter(tabelaPassaFiltro));
    container.classList.remove('hidden');
    document.getElementById('view-mode-bar').classList.remove('hidden');
}

function initFiltroTabelas() {
    const btn = document.getElementById('btn-ms-tabelas');
    const dropdown = document.getElementById('dropdown-ms-tabelas');
    if (!btn || !dropdown) return;

    btn.addEventListener('click', e => {
        e.stopPropagation();
        dropdown.classList.toggle('hidden');
    });
    document.addEventListener('click', e => {
        if (!e.target.closest('#filtro-tabelas')) dropdown.classList.add('hidden');
    });

    // Novo .txt importado: as tabelas podem ter mudado, então o filtro volta para "todas"
    document.addEventListener('tabelas-desconto-atualizadas', () => {
        FILTRO_TABELAS = null;
        if (!FONTE_DADOS) return;
        montarFiltroTabelas();
        atualizarPainelFiltrado();
    });
}
