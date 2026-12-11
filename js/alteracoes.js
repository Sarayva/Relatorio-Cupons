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
