// ==========================================
// MÓDULO JS: COMPARATIVO SEMANAL E MENSAL
// ==========================================

let GLOBAL_SEMANAS_MAP = {};
let GLOBAL_SELECTED_WEEKS = [];

function formatDeltaPct(delta) {
    if (isNaN(delta) || !isFinite(delta)) return '0,0%';
    if (delta > 999) return '>+999%';
    if (delta < -999) return '<-999%';
    const sign = delta > 0 ? '+' : '';
    const formatted = Math.abs(delta).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    return `${sign}${delta < 0 ? '-' : ''}${formatted}%`;
}

function formatDeltaPP(deltaPP) {
    if (isNaN(deltaPP) || !isFinite(deltaPP)) return '0,0 pp';
    if (deltaPP > 999) return '>+999 pp';
    if (deltaPP < -999) return '<-999 pp';
    const sign = deltaPP > 0 ? '+' : '';
    const formatted = Math.abs(deltaPP).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    return `${sign}${deltaPP < 0 ? '-' : ''}${formatted} pp`;
}

function formatPctBR(num) {
    if (isNaN(num) || !isFinite(num)) return '0,0%';
    return num.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%';
}

function getWeekInterval(dateStr, minDateObj = null, maxDateObj = null) {
    return getWeekPeriod(dateStr, minDateObj, maxDateObj)?.chave || null;
}

// Período (bloco de 7 dias) de uma data: { chave: "dd/mm a dd/mm", inicio, fim } com o ano
// real em inicio/fim, usado para ordenar sem depender do ano atual
function getWeekPeriod(dateStr, minDateObj = null, maxDateObj = null) {
    if (!dateStr) return null;
    let str = (dateStr + "").trim().split(" ")[0];
    let parts = str.split('/');
    let d;
    if (parts.length === 3) {
        d = new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]));
    } else {
        parts = str.split('-');
        if (parts.length === 3) {
            d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
        }
    }
    if (!d || isNaN(d.getTime())) return null;

    if (!minDateObj) {
        let day = d.getDay();
        let diffToMonday = d.getDate() - day + (day === 0 ? -6 : 1);
        let monday = new Date(d.getFullYear(), d.getMonth(), diffToMonday);
        let sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);
        const fmt = (dt) => String(dt.getDate()).padStart(2, '0') + '/' + String(dt.getMonth() + 1).padStart(2, '0');
        return { chave: `${fmt(monday)} a ${fmt(sunday)}`, inicio: monday, fim: sunday };
    }

    // Normaliza para início do dia (00:00:00) para evitar problemas de fuso/horário
    let minDt = new Date(minDateObj.getFullYear(), minDateObj.getMonth(), minDateObj.getDate());
    let currDt = new Date(d.getFullYear(), d.getMonth(), d.getDate());

    let diffDays = Math.floor((currDt.getTime() - minDt.getTime()) / (1000 * 60 * 60 * 24));
    let periodIdx = Math.floor(diffDays / 7);

    let startDt = new Date(minDt);
    startDt.setDate(minDt.getDate() + (periodIdx * 7));

    let endDt = new Date(startDt);
    endDt.setDate(startDt.getDate() + 6);

    if (maxDateObj) {
        let maxDt = new Date(maxDateObj.getFullYear(), maxDateObj.getMonth(), maxDateObj.getDate());
        if (endDt > maxDt) {
            endDt = maxDt;
        }
    }

    const fmt = (dt) => String(dt.getDate()).padStart(2, '0') + '/' + String(dt.getMonth() + 1).padStart(2, '0');
    const chave = startDt.getTime() === endDt.getTime() ? fmt(startDt) : `${fmt(startDt)} a ${fmt(endDt)}`;
    return { chave, inicio: startDt, fim: endDt };
}

// Duração do período em dias (inclui início e fim); null sem datas
function diasDoPeriodo(periodo) {
    if (!periodo?.inicio || !periodo?.fim) return null;
    return Math.round((periodo.fim - periodo.inicio) / 86400000) + 1;
}

// Dias úteis (segunda a sexta) com pelo menos um cupom: base da média por dia.
// Sábado e domingo quase não têm desconto e, se contassem como dia, um sábado com
// 1 cupom pesaria igual a uma quarta cheia. Os cupons deles continuam no total.
// Feriados sem movimento ficam fora sozinhos, sem calendário de feriados.
function registrarDiaUtilVenda(periodo, r) {
    const d = parseDateValue(getFieldValue(r, 'data'));
    if (!d || d.getDay() === 0 || d.getDay() === 6) return;
    periodo.diasUteisVenda.add(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`);
}

function diasUteisComVenda(periodo) {
    return periodo?.diasUteisVenda ? periodo.diasUteisVenda.size : null;
}

// Semana com menos de 7 dias (normalmente a última da planilha)
function ehPeriodoParcial(periodo) {
    const dias = diasDoPeriodo(periodo);
    return periodo?.tipo === 'semana' && dias !== null && dias < 7;
}

// "7 dias · 5 úteis c/ venda" ou "parcial · 2 dias · 2 úteis c/ venda"
function rotuloDiasPeriodo(periodo) {
    const dias = diasDoPeriodo(periodo);
    if (dias === null) return '';
    const comVenda = diasUteisComVenda(periodo);
    const txt = `${dias} dia${dias === 1 ? '' : 's'}` + (comVenda !== null ? ` · ${comVenda} úte${comVenda === 1 ? 'il' : 'is'} c/ venda` : '');
    return ehPeriodoParcial(periodo) ? `parcial · ${txt}` : txt;
}

// Ordena chaves de período pela data de início guardada no período (com o ano).
// Sem ela (chave antiga), cai na leitura do texto "dd/mm a dd/mm".
function ordenarPeriodos(chaves, periodosMap) {
    const inicio = k => periodosMap?.[k]?.inicio?.getTime?.() ?? getWeekStartDate(k);
    return [...chaves].sort((a, b) => inicio(a) - inicio(b));
}

// Início/fim a partir de um rótulo "dd/mm/aa a dd/mm/aa" (nome do arquivo no modo mensal)
function intervaloDoRotulo(rotulo) {
    const datas = [...String(rotulo || '').matchAll(/(\d{2})\/(\d{2})\/(\d{2})/g)]
        .map(m => new Date(2000 + Number(m[3]), Number(m[2]) - 1, Number(m[1])));
    if (!datas.length) return null;
    return { inicio: datas[0], fim: datas[datas.length - 1] };
}

// Início/fim pelas datas das próprias linhas da planilha
function intervaloDosRegistros(records) {
    let inicio = null, fim = null;
    records.forEach(r => {
        const d = parseDateValue(getFieldValue(r, 'data'));
        if (!d) return;
        const dia = new Date(d.getFullYear(), d.getMonth(), d.getDate());
        if (!inicio || dia < inicio) inicio = dia;
        if (!fim || dia > fim) fim = dia;
    });
    return inicio ? { inicio, fim } : null;
}

function getWeekStartDate(intervaloStr) {
    if (!intervaloStr) return 0;
    let part = intervaloStr.split(' a ')[0];
    if (!part) return 0;
    let parts = part.split('/');
    if (parts.length < 2) return 0;
    let day = parseInt(parts[0]) || 0;
    let month = parseInt(parts[1]) || 0;
    let year = new Date().getFullYear();
    return new Date(year, month - 1, day).getTime();
}

// refRecords define o início/fim das semanas: com o filtro de tabela ativo, passa-se a
// planilha inteira para as semanas não mudarem de intervalo ao filtrar
function agruparPorSemanas(records, refRecords = records) {
    let allDates = [];
    refRecords.forEach(r => {
        let dataRaw = getFieldValue(r, 'data');
        if (!dataRaw) return;
        let str = (dataRaw + "").trim().split(" ")[0];
        let parts = str.split('/');
        let d;
        if (parts.length === 3) {
            d = new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]));
        } else {
            parts = str.split('-');
            if (parts.length === 3) {
                d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
            }
        }
        if (d && !isNaN(d.getTime())) {
            allDates.push(d);
        }
    });

    let minDateObj = null;
    let maxDateObj = null;
    if (allDates.length > 0) {
        allDates.sort((a, b) => a - b);
        minDateObj = allDates[0];
        maxDateObj = allDates[allDates.length - 1];
    }

    const semanasMap = {};

    records.forEach(r => {
        let dataRaw = getFieldValue(r, 'data');
        const periodo = getWeekPeriod(dataRaw, minDateObj, maxDateObj);
        if (!periodo) return;
        const intervalo = periodo.chave;

        if (!semanasMap[intervalo]) {
            semanasMap[intervalo] = {
                intervalo: intervalo,
                tipo: 'semana',
                inicio: periodo.inicio,
                fim: periodo.fim,
                cupons: new Set(),
                lojas: {},
                vendedores: {},
                linhas: {},
                categorias: {},
                vendaTotal: 0,
                descontoTotal: 0,
                margemTotal: 0,
                sumPctDesc: 0,
                countPct: 0,
                tabelas: {},
                registros: [],
                diasUteisVenda: new Set()
            };
        }

        let sem = semanasMap[intervalo];
        let nr = getFieldValue(r, 'cupom');
        if (nr) sem.cupons.add(nr);
        sem.registros.push(r);
        registrarDiaUtilVenda(sem, r);
        acumularTabelaPeriodo(sem, r);

        let codF = parseInt(getFieldValue(r, 'loja'));
        let loja = STORE_MAP[codF] ? STORE_MAP[codF] : `Loja ${codF || r.CodFilial || 'N/A'}`;
        let vend = getFieldValue(r, 'vendedor');
        let cat = getFieldValue(r, 'categoria');
        let linha = getLinha(r);

        if (!sem.lojas[loja]) sem.lojas[loja] = new Set();
        if (nr) sem.lojas[loja].add(nr);

        if (!sem.vendedores[vend]) sem.vendedores[vend] = new Set();
        if (nr) sem.vendedores[vend].add(nr);

        if (!sem.linhas[linha]) sem.linhas[linha] = new Set();
        if (nr) sem.linhas[linha].add(nr);

        if (!sem.categorias[cat]) sem.categorias[cat] = new Set();
        if (nr) sem.categorias[cat].add(nr);

        let vVenda = parseStrToNum(getFieldValue(r, 'venda'));
        let vDesc = parseStrToNum(getFieldValue(r, 'desconto'));
        let vMargem = parseStrToNum(getFieldValue(r, 'margem'));
        let vPct = parseStrToNum(getFieldValue(r, 'pct'));

        if (!isNaN(vVenda)) sem.vendaTotal += vVenda;
        if (!isNaN(vDesc)) sem.descontoTotal += vDesc;
        if (!isNaN(vMargem)) sem.margemTotal += vMargem;

        if (vPct > 0 || getFieldValue(r, 'pct') != undefined) {
            sem.sumPctDesc += vPct;
            sem.countPct++;
        }
    });

    return semanasMap;
}

function fundirSemanas(semanasMap, keysArray) {
    if (!keysArray || keysArray.length === 0) return null;
    const validKeys = (Array.isArray(keysArray) ? keysArray : [keysArray]).filter(k => semanasMap[k]);
    if (validKeys.length === 0) return null;

    if (validKeys.length === 1) {
        return semanasMap[validKeys[0]];
    }

    const label = validKeys.length > 3 ? `${validKeys.length} Semanas` : validKeys.join(' + ');

    const merged = {
        intervalo: label,
        cupons: new Set(),
        lojas: {},
        vendedores: {},
        linhas: {},
        categorias: {},
        vendaTotal: 0,
        descontoTotal: 0,
        margemTotal: 0,
        sumPctDesc: 0,
        countPct: 0,
        tabelas: {},
        registros: [],
        diasUteisVenda: new Set()
    };

    validKeys.forEach(k => {
        const sem = semanasMap[k];
        if (!sem) return;

        sem.cupons.forEach(c => merged.cupons.add(c));
        merged.registros.push(...(sem.registros || []));
        (sem.diasUteisVenda || []).forEach(d => merged.diasUteisVenda.add(d));

        Object.keys(sem.lojas).forEach(loja => {
            if (!merged.lojas[loja]) merged.lojas[loja] = new Set();
            sem.lojas[loja].forEach(c => merged.lojas[loja].add(c));
        });

        Object.keys(sem.vendedores).forEach(vend => {
            if (!merged.vendedores[vend]) merged.vendedores[vend] = new Set();
            sem.vendedores[vend].forEach(c => merged.vendedores[vend].add(c));
        });

        Object.keys(sem.linhas).forEach(linha => {
            if (!merged.linhas[linha]) merged.linhas[linha] = new Set();
            sem.linhas[linha].forEach(c => merged.linhas[linha].add(c));
        });

        Object.keys(sem.categorias).forEach(cat => {
            if (!merged.categorias[cat]) merged.categorias[cat] = new Set();
            sem.categorias[cat].forEach(c => merged.categorias[cat].add(c));
        });

        merged.vendaTotal += sem.vendaTotal;
        merged.descontoTotal += sem.descontoTotal;
        merged.margemTotal += sem.margemTotal;
        merged.sumPctDesc += sem.sumPctDesc;
        merged.countPct += sem.countPct;

        Object.entries(sem.tabelas || {}).forEach(([nome, t]) => {
            if (!merged.tabelas[nome]) merged.tabelas[nome] = { itens: 0, categorias: {} };
            merged.tabelas[nome].itens += t.itens;
            Object.entries(t.categorias).forEach(([cat, n]) => {
                merged.tabelas[nome].categorias[cat] = (merged.tabelas[nome].categorias[cat] || 0) + n;
            });
        });
    });

    return merged;
}

function processarComparativoMultiSemanas(semanasMap, selectedWeekKeys) {
    if (!semanasMap || !selectedWeekKeys || selectedWeekKeys.length === 0) return null;

    // Ordena as semanas selecionadas cronologicamente
    const semanasOrdenadas = ordenarPeriodos(selectedWeekKeys, semanasMap);

    // 1. EVOLUÇÃO SEMANAL (KPIs E TABELA EVOLUTIVA)
    let cuponsTotaisSet = new Set();
    let vendaTotalSemanas = 0;
    let descontoTotalSemanas = 0;
    let margemTotalSemanas = 0;
    let sumPctDescSemanas = 0;
    let countPctSemanas = 0;

    const evolucaoSemanal = semanasOrdenadas.map((semKey, idx) => {
        const sem = semanasMap[semKey];
        if (!sem) return null;

        sem.cupons.forEach(c => cuponsTotaisSet.add(c));
        vendaTotalSemanas += sem.vendaTotal;
        descontoTotalSemanas += sem.descontoTotal;
        margemTotalSemanas += sem.margemTotal;
        sumPctDescSemanas += sem.sumPctDesc;
        countPctSemanas += sem.countPct;

        let pctDesc = sem.countPct ? (sem.sumPctDesc / sem.countPct) : 0;
        let deltaPrev = 0;
        // Média por dia útil com venda: compara períodos de tamanhos e composições diferentes
        // (semana parcial sem fim de semana, meses com mais ou menos dias úteis e feriados)
        const dias = diasDoPeriodo(sem);
        const diasUteisVenda = diasUteisComVenda(sem);
        const cuponsDia = diasUteisVenda ? sem.cupons.size / diasUteisVenda : null;
        let deltaDiaPrev = null;
        if (idx > 0) {
            const prevSem = semanasMap[semanasOrdenadas[idx - 1]];
            if (prevSem && prevSem.cupons.size > 0) {
                deltaPrev = ((sem.cupons.size - prevSem.cupons.size) / prevSem.cupons.size) * 100;
            }
            const diasPrev = diasUteisComVenda(prevSem);
            if (cuponsDia !== null && diasPrev && prevSem.cupons.size > 0) {
                const prevDia = prevSem.cupons.size / diasPrev;
                deltaDiaPrev = ((cuponsDia - prevDia) / prevDia) * 100;
            }
        }

        return {
            semana: semKey,
            cupons: sem.cupons.size,
            vendaTotal: sem.vendaTotal,
            descontoTotal: sem.descontoTotal,
            margemTotal: sem.margemTotal,
            pctDesc: pctDesc,
            deltaPrev: deltaPrev,
            dias,
            diasUteisVenda,
            cuponsDia,
            deltaDiaPrev,
            parcial: ehPeriodoParcial(sem),
            rotuloDias: rotuloDiasPeriodo(sem)
        };
    }).filter(Boolean);

    // 2. ESTRUTURAS DE LOJAS, VENDEDORES, LINHAS E CATEGORIAS COM CONTAGENS POR SEMANA
    const todasLojasSet = new Set();
    const todosVendSet = new Set();
    const todasLinhasSet = new Set();
    const todasCatSet = new Set();

    semanasOrdenadas.forEach(semKey => {
        const sem = semanasMap[semKey];
        if (!sem) return;
        Object.keys(sem.lojas).forEach(l => todasLojasSet.add(l));
        Object.keys(sem.vendedores).forEach(v => todosVendSet.add(v));
        Object.keys(sem.linhas).forEach(ln => todasLinhasSet.add(ln));
        Object.keys(sem.categorias).forEach(c => todasCatSet.add(c));
    });

    // Lojas
    const lojasData = Array.from(todasLojasSet).map(loja => {
        const porSemana = {};
        let total = 0;
        semanasOrdenadas.forEach(semKey => {
            const count = semanasMap[semKey]?.lojas[loja]?.size || 0;
            porSemana[semKey] = count;
            total += count;
        });
        return { loja, porSemana, total };
    }).sort((a, b) => b.total - a.total);

    // Vendedores
    const vendedoresData = Array.from(todosVendSet).map(vend => {
        const porSemana = {};
        let total = 0;
        semanasOrdenadas.forEach(semKey => {
            const count = semanasMap[semKey]?.vendedores[vend]?.size || 0;
            porSemana[semKey] = count;
            total += count;
        });
        return { vend, porSemana, total };
    }).sort((a, b) => b.total - a.total);

    // Linhas
    const linhasData = Array.from(todasLinhasSet).map(linha => {
        const porSemana = {};
        let total = 0;
        semanasOrdenadas.forEach(semKey => {
            const count = semanasMap[semKey]?.linhas[linha]?.size || 0;
            porSemana[semKey] = count;
            total += count;
        });
        return { linha, porSemana, total };
    }).sort((a, b) => b.total - a.total);

    // Categorias
    const categoriasData = Array.from(todasCatSet).map(cat => {
        const porSemana = {};
        let total = 0;
        semanasOrdenadas.forEach(semKey => {
            const count = semanasMap[semKey]?.categorias[cat]?.size || 0;
            porSemana[semKey] = count;
            total += count;
        });
        return { cat, porSemana, total };
    }).sort((a, b) => b.total - a.total);

    return {
        semanasSelecionadas: semanasOrdenadas,
        totais: {
            cupons: cuponsTotaisSet.size,
            venda: vendaTotalSemanas,
            desconto: descontoTotalSemanas,
            margem: margemTotalSemanas,
            pctDescMedio: countPctSemanas ? (sumPctDescSemanas / countPctSemanas) : 0
        },
        evolucaoSemanal,
        lojas: lojasData,
        vendedores: vendedoresData,
        linhas: linhasData,
        categorias: categoriasData,
        ...compararTabelas(semanasMap, semanasOrdenadas)
    };
}

// Itens com desconto por tabela de desconto e categoria dentro de um período
function acumularTabelaPeriodo(periodo, r) {
    const tabela = getTabelaLoja(r);
    if (!tabela) return;
    const cat = getFieldValue(r, 'categoria');
    if (!periodo.tabelas[tabela]) periodo.tabelas[tabela] = { itens: 0, categorias: {} };
    periodo.tabelas[tabela].itens++;
    periodo.tabelas[tabela].categorias[cat] = (periodo.tabelas[tabela].categorias[cat] || 0) + 1;
}

const MATRIZ_MIN_TABELAS = 3;

// Comparativo por tabela de desconto (1º período x último) e matriz Categoria x Tabela.
// Sem .txt carregado devolve tabelas = null.
function compararTabelas(semanasMap, periodos) {
    if (!temTabelasDesconto()) return { tabelas: null, matrizCatTabela: null };

    const nomes = TABELAS_DESCONTO.tabelas.map(t => t.nome).filter(tabelaPassaFiltro);
    if (periodos.some(p => semanasMap[p]?.tabelas?.[SEM_TABELA])) nomes.push(SEM_TABELA);

    const doPeriodo = (p, nome) => semanasMap[p]?.tabelas?.[nome] || { itens: 0, categorias: {} };
    const primeiro = periodos[0];
    const ultimo = periodos[periodos.length - 1];
    const comparavel = periodos.length >= 2;

    const tabelas = nomes.map(nome => {
        const porSemana = {};
        let total = 0;
        periodos.forEach(p => {
            porSemana[p] = doPeriodo(p, nome).itens;
            total += porSemana[p];
        });

        const ini = porSemana[primeiro];
        const fim = porSemana[ultimo];
        const variacao = !comparavel ? null : ini > 0 ? ((fim - ini) / ini) * 100 : (fim > 0 ? Infinity : 0);

        // Categoria com maior aumento de itens entre o 1º e o último período
        let catMaisCresceu = null;
        if (comparavel) {
            const catsIni = doPeriodo(primeiro, nome).categorias;
            const catsFim = doPeriodo(ultimo, nome).categorias;
            Object.keys(catsFim).forEach(cat => {
                const de = catsIni[cat] || 0;
                const para = catsFim[cat];
                const delta = para - de;
                if (delta > 0 && (!catMaisCresceu || delta > catMaisCresceu.delta || (delta === catMaisCresceu.delta && para > catMaisCresceu.para))) {
                    catMaisCresceu = { cat, de, para, delta };
                }
            });
        }

        return { tabela: nome, porSemana, total, variacao, catMaisCresceu };
    }).sort((a, b) => (a.tabela === SEM_TABELA) - (b.tabela === SEM_TABELA) || b.total - a.total);

    // Matriz: itens de cada categoria em cada tabela, somando os períodos selecionados
    const porCat = {};
    periodos.forEach(p => nomes.forEach(nome => {
        Object.entries(doPeriodo(p, nome).categorias).forEach(([cat, n]) => {
            if (!porCat[cat]) porCat[cat] = { cat, porTabela: {}, total: 0 };
            porCat[cat].porTabela[nome] = (porCat[cat].porTabela[nome] || 0) + n;
            porCat[cat].total += n;
        });
    }));
    const linhas = Object.values(porCat).map(l => {
        const nTabelas = Object.values(l.porTabela).filter(n => n > 0).length;
        return { ...l, nTabelas, destaque: nTabelas >= MATRIZ_MIN_TABELAS };
    }).sort((a, b) => b.nTabelas - a.nTabelas || b.total - a.total || a.cat.localeCompare(b.cat));

    return {
        tabelas,
        matrizCatTabela: { tabelas: tabelas.map(t => t.tabela), linhas }
    };
}

// Agrega cada planilha mensal como um "periodo" no mesmo formato de agruparPorSemanas,
// para reaproveitar processarComparativoMultiSemanas no comparativo Mes A vs Mes B
function processarDoisMeses(recordsA, recordsB, labelMesA = "Mês Base", labelMesB = "Mês Alvo") {
    if (labelMesA === labelMesB) {
        labelMesA = `${labelMesA} (1)`;
        labelMesB = `${labelMesB} (2)`;
    }

    const novoPeriodo = (label) => ({
        intervalo: label,
        cupons: new Set(),
        lojas: {},
        vendedores: {},
        linhas: {},
        categorias: {},
        vendaTotal: 0,
        descontoTotal: 0,
        margemTotal: 0,
        sumPctDesc: 0,
        countPct: 0,
        tabelas: {},
        // Linhas da planilha do período: usadas no detalhe ao clicar no comparativo
        registros: [],
        diasUteisVenda: new Set()
    });

    const processarMes = (recs, targetMap) => {
        recs.forEach(r => {
            let nr = getFieldValue(r, 'cupom');
            if (nr) targetMap.cupons.add(nr);
            targetMap.registros.push(r);
            registrarDiaUtilVenda(targetMap, r);
            acumularTabelaPeriodo(targetMap, r);

            let codF = parseInt(getFieldValue(r, 'loja'));
            let loja = STORE_MAP[codF] ? STORE_MAP[codF] : `Loja ${codF || r.CodFilial || 'N/A'}`;
            let vend = getFieldValue(r, 'vendedor');
            let cat = getFieldValue(r, 'categoria');
            let linha = getLinha(r);

            if (!targetMap.lojas[loja]) targetMap.lojas[loja] = new Set();
            if (nr) targetMap.lojas[loja].add(nr);

            if (!targetMap.vendedores[vend]) targetMap.vendedores[vend] = new Set();
            if (nr) targetMap.vendedores[vend].add(nr);

            if (!targetMap.linhas[linha]) targetMap.linhas[linha] = new Set();
            if (nr) targetMap.linhas[linha].add(nr);

            if (!targetMap.categorias[cat]) targetMap.categorias[cat] = new Set();
            if (nr) targetMap.categorias[cat].add(nr);

            let vVenda = parseStrToNum(getFieldValue(r, 'venda'));
            let vDesc = parseStrToNum(getFieldValue(r, 'desconto'));
            let vMargem = parseStrToNum(getFieldValue(r, 'margem'));
            let vPct = parseStrToNum(getFieldValue(r, 'pct'));

            if (!isNaN(vVenda)) targetMap.vendaTotal += vVenda;
            if (!isNaN(vDesc)) targetMap.descontoTotal += vDesc;
            if (!isNaN(vMargem)) targetMap.margemTotal += vMargem;

            if (vPct > 0 || getFieldValue(r, 'pct') != undefined) {
                targetMap.sumPctDesc += vPct;
                targetMap.countPct++;
            }
        });
    };

    // Início/fim de cada mês: pelas datas do nome do arquivo; sem elas, pelas datas da planilha
    const comIntervalo = (map, label, recs) => Object.assign(map, { tipo: 'mes' },
        intervaloDoRotulo(label) || intervaloDosRegistros(recs) || {});
    const mapA = comIntervalo(novoPeriodo(labelMesA), labelMesA, recordsA);
    const mapB = comIntervalo(novoPeriodo(labelMesB), labelMesB, recordsB);
    processarMes(recordsA, mapA);
    processarMes(recordsB, mapB);

    const mesesMap = {
        [labelMesA]: mapA,
        [labelMesB]: mapB
    };

    return {
        mesesMap: mesesMap,
        chaves: [labelMesA, labelMesB],
        resultado: processarComparativoMultiSemanas(mesesMap, [labelMesA, labelMesB])
    };
}

// Alias de compatibilidade retroativa caso chamado por scripts ou versoes antigas em cache
function calcularComparativoSemanal(semanasMap, weekKeyBase, weekKeyTarget) {
    const selectedKeys = [];
    if (weekKeyBase) selectedKeys.push(weekKeyBase);
    if (weekKeyTarget && weekKeyTarget !== weekKeyBase) selectedKeys.push(weekKeyTarget);
    if (selectedKeys.length === 0 && semanasMap) {
        selectedKeys.push(...Object.keys(semanasMap).slice(0, 2));
    }
    return processarComparativoMultiSemanas(semanasMap, selectedKeys);
}
window.calcularComparativoSemanal = calcularComparativoSemanal;

function renderComparativoDashboard(compMultiRes) {
    if (!compMultiRes) return;

    const fmtK = (val) => (val / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + 'k';
    const semanas = compMultiRes.semanasSelecionadas;

    // 1. RENDERIZAR KPIs GERAIS
    document.getElementById('comp-kpi-cupons').innerText = compMultiRes.totais.cupons.toLocaleString('pt-BR');
    document.getElementById('comp-badge-cupons').innerText = `${semanas.length} Semanas`;

    document.getElementById('comp-kpi-vendido').innerText = `R$ ${fmtK(compMultiRes.totais.venda)}`;
    document.getElementById('comp-badge-vendido').innerText = `Total Período`;

    document.getElementById('comp-kpi-desconto').innerText = `R$ ${fmtK(compMultiRes.totais.desconto)}`;
    document.getElementById('comp-badge-desconto').innerText = `Total Período`;

    const elMargem = document.getElementById('comp-kpi-margem');
    if (elMargem) {
        elMargem.innerText = `R$ ${fmtK(compMultiRes.totais.margem)}`;
        document.getElementById('comp-badge-margem').innerText = `Total Período`;
    }

    const elPct = document.getElementById('comp-kpi-pct-desc');
    if (elPct) {
        elPct.innerText = formatPctBR(compMultiRes.totais.pctDescMedio);
        document.getElementById('comp-badge-pct-desc').innerText = `Média Ponderada`;
    }

    // 2. TABELA EVOLUTIVA POR SEMANA
    const tbodyEvol = document.getElementById('tbody-comp-evolucao');
    if (tbodyEvol) {
        tbodyEvol.innerHTML = compMultiRes.evolucaoSemanal.map(ev => `
            <tr>
                <td><strong>📅 ${ev.semana}</strong>${ev.rotuloDias
                    ? `<div>${ev.parcial ? `<span class="tag-classe parcial" title="Período com menos de 7 dias: compare pela média por dia">${ev.rotuloDias}</span>` : `<span class="rec-sub">${ev.rotuloDias}</span>`}</div>`
                    : ''}</td>
                <td><strong>${ev.cupons.toLocaleString('pt-BR')}</strong> cupons</td>
                <td>${ev.cuponsDia === null ? '<span class="rec-sub">—</span>' : ev.cuponsDia.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</td>
                <td class="valor-only">R$ ${ev.vendaTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                <td class="valor-only" style="color: var(--color-red);">R$ ${ev.descontoTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                <td class="valor-only" style="color: var(--color-red);">${formatPctBR(ev.pctDesc)}</td>
                <td class="valor-only" style="color: var(--color-green);">R$ ${ev.margemTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                <td>
                    <span class="delta-badge ${ev.deltaPrev > 0 ? 'red' : ev.deltaPrev < 0 ? 'green' : 'neutral'}">
                        ${ev.deltaPrev !== 0 ? formatDeltaPct(ev.deltaPrev) : '-'}
                    </span>
                </td>
                <td>${ev.deltaDiaPrev === null ? '<span class="rec-sub">—</span>' : badgeVariacaoHtml(ev.deltaDiaPrev)}</td>
            </tr>
        `).join('');
    }

    // 3. TABELA DE LOJAS MULTI-COLUNAS
    const theadLojas = document.getElementById('thead-comp-lojas');
    if (theadLojas) {
        theadLojas.innerHTML = `
            <tr>
                <th>Loja / Unidade</th>
                ${semanas.map(s => `<th>${s}</th>`).join('')}
                <th>Total Cupons</th>
            </tr>
        `;
    }
    const tbodyLojas = document.getElementById('tbody-comp-lojas');
    if (tbodyLojas) {
        tbodyLojas.innerHTML = compMultiRes.lojas.slice(0, 15).map(l => `
            <tr>
                <td><strong>${l.loja}</strong></td>
                ${semanas.map(s => `<td>${l.porSemana[s] || 0} cupons</td>`).join('')}
                <td><strong>${l.total.toLocaleString('pt-BR')}</strong></td>
            </tr>
        `).join('');
    }

    // 4. TABELA DE VENDEDORES MULTI-COLUNAS
    const theadVend = document.getElementById('thead-comp-vendedores');
    if (theadVend) {
        theadVend.innerHTML = `
            <tr>
                <th>Vendedor</th>
                ${semanas.map(s => `<th>${s}</th>`).join('')}
                <th>Total Cupons</th>
            </tr>
        `;
    }
    const tbodyVend = document.getElementById('tbody-comp-vendedores');
    if (tbodyVend) {
        tbodyVend.innerHTML = compMultiRes.vendedores.slice(0, 15).map(v => `
            <tr>
                <td><strong>${v.vend}</strong></td>
                ${semanas.map(s => `<td>${v.porSemana[s] || 0} cupons</td>`).join('')}
                <td><strong>${v.total.toLocaleString('pt-BR')}</strong></td>
            </tr>
        `).join('');
    }

    // 5. TABELA DE LINHAS MULTI-COLUNAS
    const theadLinhas = document.getElementById('thead-comp-linhas');
    if (theadLinhas) {
        theadLinhas.innerHTML = `
            <tr>
                <th>Linha de Medicamento</th>
                ${semanas.map(s => `<th>${s}</th>`).join('')}
                <th>Total Cupons</th>
            </tr>
        `;
    }
    const tbodyLinhas = document.getElementById('tbody-comp-linhas');
    if (tbodyLinhas) {
        tbodyLinhas.innerHTML = compMultiRes.linhas.map(ln => `
            <tr>
                <td><strong>${ln.linha}</strong></td>
                ${semanas.map(s => `<td>${ln.porSemana[s] || 0} cupons</td>`).join('')}
                <td><strong>${ln.total.toLocaleString('pt-BR')}</strong></td>
            </tr>
        `).join('');
    }

    // 6. RENDERIZAR GRÁFICOS MULTI-BARRAS (UMA BARRAS POR SEMANA SELECIONADA)
    // Gráfico Lojas
    const top10Lojas = compMultiRes.lojas.slice(0, 10);
    const lojaLabels = top10Lojas.map(l => l.loja.replace(/^\d+\s*-\s*/, ''));
    const lojaValuesMap = {};
    semanas.forEach(s => {
        lojaValuesMap[s] = top10Lojas.map(l => l.porSemana[s] || 0);
    });
    drawMultiBarChart('chartCompLojas', lojaLabels, semanas, lojaValuesMap);

    // Gráfico Vendedores
    const top10Vend = compMultiRes.vendedores.slice(0, 10);
    const vendLabels = top10Vend.map(v => semCodigo(v.vend));
    const vendValuesMap = {};
    semanas.forEach(s => {
        vendValuesMap[s] = top10Vend.map(v => v.porSemana[s] || 0);
    });
    drawMultiBarChart('chartCompVend', vendLabels, semanas, vendValuesMap);

    // Gráfico Linhas
    const linhaLabels = compMultiRes.linhas.map(ln => ln.linha);
    const linhaValuesMap = {};
    semanas.forEach(s => {
        linhaValuesMap[s] = compMultiRes.linhas.map(ln => ln.porSemana[s] || 0);
    });
    drawMultiBarChart('chartCompLinhas', linhaLabels, semanas, linhaValuesMap);

    // Gráfico Categorias
    const top10Cat = compMultiRes.categorias.slice(0, 10);
    const catLabels = top10Cat.map(c => rotuloCategoria(c.cat).substring(0, 24));
    const catValuesMap = {};
    semanas.forEach(s => {
        catValuesMap[s] = top10Cat.map(c => c.porSemana[s] || 0);
    });
    drawMultiBarChart('chartCompCat', catLabels, semanas, catValuesMap);

    renderComparativoTabelas(compMultiRes);
}

const MATRIZ_LIMITE_LINHAS = 30;

// Selo de variação % (vermelho = mais itens com desconto, verde = menos)
function badgeVariacaoHtml(v) {
    if (v === null) return '<span class="rec-sub">—</span>';
    if (v === Infinity) return '<span class="delta-badge red">novo</span>';
    return `<span class="delta-badge ${v > 0 ? 'red' : v < 0 ? 'green' : 'neutral'}">${v !== 0 ? formatDeltaPct(v) : '0,0%'}</span>`;
}

// "Por tabela de desconto" (período a período + variação) e matriz Categoria x Tabela
function renderComparativoTabelas(compMultiRes) {
    const temDados = !!compMultiRes.tabelas;
    document.getElementById('comp-tabelas-vazio')?.classList.toggle('hidden', temDados);
    document.getElementById('comp-tabelas-secao')?.classList.toggle('hidden', !temDados);
    if (!temDados) return;

    const semanas = compMultiRes.semanasSelecionadas;
    const comparavel = semanas.length >= 2;
    const fmt = n => Number(n || 0).toLocaleString('pt-BR');
    // Períodos usados pelo detalhe ao clicar (drilldown.js)
    COMP_TABELAS_PERIODOS = [...semanas];

    const thead = document.getElementById('thead-comp-tabelas');
    if (thead) {
        thead.innerHTML = `
            <tr>
                <th>Tabela de desconto</th>
                ${semanas.map(s => `<th>${escapeHtml(s)}</th>`).join('')}
                <th>Total Itens</th>
                <th title="${comparavel ? `${escapeHtml(semanas[0])} → ${escapeHtml(semanas[semanas.length - 1])}` : ''}">Variação %${comparavel && semanas.length > 2 ? ' (1º → último)' : ''}</th>
                <th>Categoria que mais cresceu</th>
            </tr>
        `;
    }

    const tbody = document.getElementById('tbody-comp-tabelas');
    if (tbody) {
        tbody.innerHTML = compMultiRes.tabelas.map((t, idx) => `
            <tr class="linha-clicavel" data-idx="${idx}" title="Ver categorias, lojas e produtos da tabela período a período">
                <td><span class="dot-tabela" style="background:${getCorTabela(t.tabela)}"></span><strong>${escapeHtml(t.tabela)}</strong></td>
                ${semanas.map(s => `<td>${fmt(t.porSemana[s])} itens</td>`).join('')}
                <td><strong>${fmt(t.total)}</strong></td>
                <td>${badgeVariacaoHtml(t.variacao)}</td>
                <td>${t.catMaisCresceu
                    ? `${htmlCategoria(t.catMaisCresceu.cat)} <span class="rec-sub">(+${fmt(t.catMaisCresceu.delta)}: ${fmt(t.catMaisCresceu.de)} → ${fmt(t.catMaisCresceu.para)})</span>`
                    : `<span class="rec-sub">${comparavel ? 'nenhuma cresceu' : 'selecione 2+ períodos'}</span>`}</td>
            </tr>
        `).join('') || `<tr><td colspan="${semanas.length + 4}" style="color: var(--text-muted);">Sem dados.</td></tr>`;
        tbody.onclick = e => {
            const tr = e.target.closest('tr[data-idx]');
            if (tr) abrirDetalheTabelaComparativo(compMultiRes.tabelas[Number(tr.dataset.idx)].tabela);
        };
    }

    const matriz = compMultiRes.matrizCatTabela;
    const theadM = document.getElementById('thead-comp-matriz');
    if (theadM) {
        theadM.innerHTML = `
            <tr>
                <th>Categoria</th>
                ${matriz.tabelas.map(t => `<th><span class="dot-tabela" style="background:${getCorTabela(t)}"></span>${escapeHtml(t)}</th>`).join('')}
                <th>Total</th>
                <th>Nº Tabelas</th>
            </tr>
        `;
    }

    const tbodyM = document.getElementById('tbody-comp-matriz');
    if (tbodyM) {
        const maxCelula = Math.max(1, ...matriz.linhas.flatMap(l => Object.values(l.porTabela)));
        tbodyM.innerHTML = matriz.linhas.slice(0, MATRIZ_LIMITE_LINHAS).map((l, il) => `
            <tr class="${l.destaque ? 'matriz-destaque' : ''}">
                <td><strong>${htmlCategoria(l.cat)}</strong>${l.destaque ? ` <span class="tag-classe espalhado">${l.nTabelas} tabelas</span>` : ''}</td>
                ${matriz.tabelas.map((t, it) => {
                    const n = l.porTabela[t] || 0;
                    // Fundo proporcional ao nº de itens (mapa de calor)
                    return n
                        ? `<td class="matriz-celula celula-clicavel" data-l="${il}" data-t="${it}" title="Ver os produtos desta categoria na tabela" style="background: rgba(0, 120, 212, ${(0.12 + 0.5 * n / maxCelula).toFixed(2)});">${fmt(n)}</td>`
                        : '<td class="matriz-celula rec-sub">·</td>';
                }).join('')}
                <td><strong>${fmt(l.total)}</strong></td>
                <td>${l.nTabelas}</td>
            </tr>
        `).join('') || `<tr><td colspan="${matriz.tabelas.length + 3}" style="color: var(--text-muted);">Sem dados.</td></tr>`;
        tbodyM.onclick = e => {
            const td = e.target.closest('td[data-l]');
            if (td) abrirDetalheMatrizComparativo(matriz.linhas[Number(td.dataset.l)].cat, matriz.tabelas[Number(td.dataset.t)]);
        };
    }

    const legendaM = document.getElementById('comp-matriz-legenda');
    if (legendaM) {
        const nDestaque = matriz.linhas.filter(l => l.destaque).length;
        legendaM.innerText = `Itens com desconto nos períodos selecionados; clique num número para ver os produtos. Em destaque: ${nDestaque} categoria(s) em ${MATRIZ_MIN_TABELAS}+ tabelas` +
            (matriz.linhas.length > MATRIZ_LIMITE_LINHAS ? ` · mostrando ${MATRIZ_LIMITE_LINHAS} de ${matriz.linhas.length} categorias (todas na aba "Tabela x Categoria" do Excel).` : '.');
    }
}

const BAR_PALETTE = [
    '#378ADD', // Azul
    '#E74C3C', // Vermelho
    '#2ECC71', // Verde
    '#F39C12', // Laranja
    '#9B59B6', // Roxo
    '#1ABC9C'  // Turquesa
];

function drawMultiBarChart(ctxId, labels, selectedWeekKeys, datasetValuesMap) {
    const elCanvas = document.getElementById(ctxId);
    if (!elCanvas) return;

    if (chartsObj[ctxId]) chartsObj[ctxId].destroy();

    const isDark = !document.body.classList.contains('light-theme');
    const textColor = isDark ? '#ffffff' : '#111827';
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(0, 0, 0, 0.12)';

    Chart.defaults.color = textColor;

    const datasets = selectedWeekKeys.map((semKey, idx) => ({
        label: semKey,
        data: datasetValuesMap[semKey] || [],
        backgroundColor: BAR_PALETTE[idx % BAR_PALETTE.length],
        borderRadius: 4
    }));

    chartsObj[ctxId] = new Chart(elCanvas, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { 
                    position: 'top', 
                    labels: { 
                        color: textColor,
                        font: { weight: '600', size: 11 }
                    } 
                },
                datalabels: { display: false }
            },
            scales: {
                x: { 
                    grid: { display: false }, 
                    ticks: { 
                        color: textColor,
                        font: { weight: '600', size: 11 }
                    } 
                },
                y: { 
                    grid: { color: gridColor }, 
                    ticks: { 
                        color: textColor,
                        font: { weight: '600', size: 11 }
                    } 
                }
            }
        }
    });
}
