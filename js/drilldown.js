// ==========================================
// MÓDULO JS: DETALHE AO CLICAR NOS GRÁFICOS
// ==========================================
// Clicar numa barra da Visão Geral abre uma janela com o que está por trás dela:
//   Loja, Vendedor, Top Produtos -> lista de cupons
//   Categoria, Linha, Dia da Semana -> lista de produtos

const DIAS_SEMANA = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];

// Para cada gráfico: como ler o valor do registro, que visão mostrar e o título
const DRILL_CONFIG = {
    chartLojas: { campo: c => c.loja, visao: 'cupons', titulo: k => `Cupons da loja ${k}` },
    chartVend: { campo: c => c.vend, visao: 'cupons', titulo: k => `Cupons de ${k}` },
    chartProdutos: { campo: c => c.chaveProduto, visao: 'cupons', titulo: (k, itens) => `Cupons com ${itens.length ? itens[0].produto : k}` },
    chartCat: { campo: c => c.cat, visao: 'produtos', titulo: k => `Produtos da categoria ${k}` },
    chartLinhas: { campo: c => c.linha, visao: 'produtos', titulo: k => `Produtos da linha ${k}` },
    chartDias: { campo: c => c.dia, visao: 'produtos', titulo: k => `Produtos comprados com desconto — ${k}` },
    chartTabelas: { visao: 'tabela', titulo: k => `Tabela de desconto: ${k}` }
};

// Campos de um registro, calculados da mesma forma que na Visão Geral
function derivarCampos(r) {
    const codF = parseInt(getFieldValue(r, 'loja'));
    const data = parseDateValue(getFieldValue(r, 'data'));
    const qtdRaw = getFieldValue(r, 'qtd');
    return {
        cupom: getFieldValue(r, 'cupom'),
        loja: STORE_MAP[codF] ? STORE_MAP[codF] : `Loja ${codF || r.CodFilial || 'N/A'}`,
        vend: getFieldValue(r, 'vendedor'),
        cat: getFieldValue(r, 'categoria'),
        linha: getLinha(r),
        data,
        dia: data ? DIAS_SEMANA[data.getDay()] : '',
        produto: getFieldValue(r, 'produto'),
        chaveProduto: getChaveProduto(r),
        fabricante: getFieldValue(r, 'fabricante'),
        qtd: qtdRaw !== null ? parseStrToNum(qtdRaw) : null
    };
}

function abrirDetalhe(ctxId, indice) {
    const cfg = DRILL_CONFIG[ctxId];
    const chave = (DRILL_KEYS[ctxId] || [])[indice];
    if (!cfg || chave === undefined) return;

    // A tabela de desconto já vem agregada da Visão Geral (GLOBAL_EXPORT_DATA.porTabela)
    const itens = cfg.campo ? GLOBAL_RECORDS.map(derivarCampos).filter(c => cfg.campo(c) === chave) : [];

    let conteudo;
    if (cfg.visao === 'tabela') {
        conteudo = montarVisaoTabela(chave);
    } else if (cfg.visao === 'cupons') {
        conteudo = montarVisaoCupons(itens);
    } else {
        conteudo = montarVisaoProdutos(itens);
    }

    mostrarDetalhe({
        titulo: cfg.titulo(chave, itens),
        resumo: conteudo.resumo,
        secoes: conteudo.secoes || [{ thead: conteudo.thead, tbody: conteudo.tbody }]
    });
}

// Abre a janela de detalhe com uma ou mais tabelas (secoes: [{ titulo?, thead, tbody }])
function mostrarDetalhe({ titulo, resumo, secoes }) {
    document.getElementById('drill-title').innerText = titulo;
    document.getElementById('drill-sub').innerText = resumo || '';
    document.getElementById('drill-body').innerHTML = secoes.map(s => `
        ${s.titulo ? `<h4 class="drill-secao">${escapeHtml(s.titulo)}</h4>` : ''}
        <table class="comp-table rec-table">
            <thead>${s.thead}</thead>
            <tbody>${s.tbody}</tbody>
        </table>
    `).join('');
    document.getElementById('drill-body').scrollTop = 0;
    document.getElementById('drill-modal').classList.remove('hidden');
}

function fecharDetalhe() {
    document.getElementById('drill-modal').classList.add('hidden');
}

const fmtDataBR = d => d ? d.toLocaleDateString('pt-BR') : '—';
const fmtInt = n => Number(n || 0).toLocaleString('pt-BR');

// Uma linha por cupom (loja + nº do cupom), com os produtos do cupom dentro
function montarVisaoCupons(itens) {
    const cupons = {};
    itens.forEach(c => {
        const chave = `${c.loja}|${c.cupom}`;
        if (!cupons[chave]) cupons[chave] = { cupom: c.cupom, data: c.data, loja: c.loja, vend: c.vend, produtos: [] };
        if (c.produto) cupons[chave].produtos.push({ nome: c.produto, qtd: c.qtd });
    });

    const lista = Object.values(cupons).sort((a, b) => (b.data || 0) - (a.data || 0) || String(a.cupom).localeCompare(String(b.cupom)));
    const totalUnid = itens.reduce((s, c) => s + (c.qtd || 0), 0);

    const tbody = lista.map(cp => `
        <tr>
            <td><strong>${escapeHtml(cp.cupom)}</strong></td>
            <td>${fmtDataBR(cp.data)}</td>
            <td>${escapeHtml(cp.loja)}</td>
            <td>${escapeHtml(cp.vend)}</td>
            <td>${cp.produtos.length
                ? cp.produtos.map(p => `${escapeHtml(p.nome)}${p.qtd !== null ? ` <span class="rec-sub">(${fmtInt(p.qtd)} un.)</span>` : ''}`).join('<br>')
                : '<span class="rec-sub">Planilha sem coluna de produto</span>'}</td>
        </tr>
    `).join('');

    return {
        resumo: `${fmtInt(lista.length)} cupom(ns)` + (totalUnid ? ` · ${fmtInt(totalUnid)} unidade(s)` : ''),
        thead: '<tr><th>Cupom</th><th>Data</th><th>Loja</th><th>Vendedor</th><th>Produtos (unidades)</th></tr>',
        tbody: tbody || semDados(5)
    };
}

// Uma linha por produto, com cupons, unidades e lojas
function montarVisaoProdutos(itens) {
    const produtos = {};
    itens.forEach(c => {
        if (!c.produto) return;
        if (!produtos[c.chaveProduto]) produtos[c.chaveProduto] = { nome: c.produto, fabricante: c.fabricante, linha: c.linha, cupons: new Set(), qtd: 0, lojas: new Set() };
        const p = produtos[c.chaveProduto];
        p.cupons.add(`${c.loja}|${c.cupom}`);
        p.qtd += c.qtd || 0;
        p.lojas.add(c.loja.replace(/^\d+\s*-\s*/, ''));
    });

    const lista = Object.values(produtos).sort((a, b) => b.cupons.size - a.cupons.size || b.qtd - a.qtd);
    const totalCupons = new Set(itens.map(c => `${c.loja}|${c.cupom}`)).size;

    const tbody = lista.map(p => `
        <tr>
            <td><strong>${escapeHtml(p.nome)}</strong><div class="rec-sub">${escapeHtml(p.fabricante)}</div></td>
            <td>${escapeHtml(p.linha)}</td>
            <td>${fmtInt(p.cupons.size)}</td>
            <td>${fmtInt(p.qtd)}</td>
            <td>${escapeHtml(Array.from(p.lojas).join(', '))}</td>
        </tr>
    `).join('');

    return {
        resumo: lista.length
            ? `${fmtInt(lista.length)} produto(s) em ${fmtInt(totalCupons)} cupom(ns)`
            : 'Esta planilha não tem coluna de produto.',
        thead: '<tr><th>Produto</th><th>Linha</th><th>Cupons</th><th>Unidades</th><th>Lojas</th></tr>',
        tbody: tbody || semDados(5)
    };
}

const DETALHE_TABELA_LIMITE = 15;

// Detalhe de uma tabela de desconto: top categorias, top produtos recorrentes e ranking das lojas
function montarVisaoTabela(nome) {
    const res = GLOBAL_EXPORT_DATA.porTabela;
    const t = res && res.tabelas.find(x => x.nome === nome);
    if (!t) return { resumo: 'Tabela sem dados.', secoes: [{ thead: '', tbody: semDados(1) }] };

    const cli = n => res.temCliente ? fmtInt(n) : '—';

    const categorias = t.categorias.slice(0, DETALHE_TABELA_LIMITE).map(c => `
        <tr>
            <td><strong>${escapeHtml(c.nome)}</strong></td>
            <td>${fmtInt(c.itens)}</td>
            <td>${fmtInt(c.qtd)}</td>
            <td>${fmtInt(c.lojas)}</td>
            <td>${cli(c.clientes)}</td>
            <td>${tagClasseCategoria(c.classe)}</td>
        </tr>
    `).join('');

    const produtos = t.produtos.slice(0, DETALHE_TABELA_LIMITE).map(p => `
        <tr>
            <td><strong>${escapeHtml(p.nome)}</strong><div class="rec-sub">${escapeHtml(p.fabricante)}</div></td>
            <td>${fmtInt(p.lojas)}</td>
            <td>${cli(p.clientes)}</td>
            <td>${fmtInt(p.itens)}</td>
            <td>${fmtInt(p.qtd)}</td>
            <td>${fmtInt(p.dias)}</td>
        </tr>
    `).join('');

    const lojas = t.lojasRanking.map((l, idx) => `
        <tr${l.itens ? '' : ' class="linha-zerada"'}>
            <td>${idx + 1}º</td>
            <td><strong>${escapeHtml(l.nome)}</strong></td>
            <td>${fmtInt(l.itens)}</td>
            <td>${fmtInt(l.qtd)}</td>
            <td>${fmtInt(l.cupons)}</td>
            <td>${cli(l.clientes)}</td>
            <td>${escapeHtml(l.topCategoria) || '<span class="rec-sub">sem desconto no período</span>'}</td>
        </tr>
    `).join('');

    const mais = (lista, rotulo) => lista.length > DETALHE_TABELA_LIMITE ? ` (top ${DETALHE_TABELA_LIMITE} de ${fmtInt(lista.length)} ${rotulo})` : '';

    return {
        resumo: `${fmtInt(t.lojasTabela)} loja(s) na tabela, ${fmtInt(t.lojasAtivas)} com desconto · ${fmtInt(t.itens)} itens · ` +
            `${fmtInt(t.qtd)} unidades · ${fmtInt(t.cupons)} cupons` + (res.temCliente ? ` · ${fmtInt(t.clientes)} clientes` : '') +
            ` · ${fmtNumBR(t.itensPorLoja, 1)} itens/loja`,
        secoes: [
            {
                titulo: `Top categorias${mais(t.categorias, 'categorias')}`,
                thead: '<tr><th>Categoria</th><th>Itens</th><th>Qtd</th><th>Lojas</th><th>Clientes</th><th>Perfil</th></tr>',
                tbody: categorias || semDados(6)
            },
            {
                titulo: `Top produtos recorrentes (mais lojas e clientes)${mais(t.produtos, 'produtos')}`,
                thead: '<tr><th>Produto</th><th>Lojas</th><th>Clientes</th><th>Itens</th><th>Qtd</th><th>Dias</th></tr>',
                tbody: produtos || semDados(6)
            },
            {
                titulo: `Ranking das lojas da tabela`,
                thead: '<tr><th>#</th><th>Loja</th><th>Itens</th><th>Qtd</th><th>Cupons</th><th>Clientes</th><th>Categoria principal</th></tr>',
                tbody: lojas || semDados(7)
            }
        ]
    };
}

function semDados(colunas) {
    return `<tr><td colspan="${colunas}" style="color: var(--text-muted);">Sem registros.</td></tr>`;
}

// Fecha no X, no Esc ou clicando fora da janela (listeners registrados uma única vez)
function initDrilldown() {
    const modal = document.getElementById('drill-modal');
    if (!modal) return;
    document.getElementById('drill-close').addEventListener('click', fecharDetalhe);
    modal.addEventListener('click', e => { if (e.target === modal) fecharDetalhe(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') fecharDetalhe(); });
}
