// ==========================================
// MÓDULO JS: BAIXAR / COPIAR CARD DE GRÁFICO
// ==========================================
// Cada card com gráfico ganha dois botões no cabeçalho:
//   ⤓ baixa o card como PNG; ⧉ copia a imagem (para colar no WhatsApp/e-mail).
// A imagem é montada a partir do próprio canvas do Chart.js, com o título do
// card em cima e, embaixo, o período e o filtro de tabela, com as cores do tema.

const CARD_IMG_PADDING = 24;   // px (antes da escala)
const CARD_IMG_ESCALA = 3;     // resolução da imagem: 3× o tamanho do gráfico na tela
const CARD_IMG_RODAPE = 'Painel de Cupons · FarmaPaulo';

const ICONE_BAIXAR = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>';
const ICONE_COPIAR = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>';
const ICONE_OK = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>';

function initBaixarCards() {
    document.querySelectorAll('.chart-card').forEach(card => {
        const header = card.querySelector('.chart-header');
        const canvas = card.querySelector('.canvas-wrapper canvas');
        if (!header || !canvas || header.querySelector('.card-acoes')) return;

        header.classList.add('chart-header-acoes');
        const acoes = document.createElement('span');
        acoes.className = 'card-acoes';
        acoes.innerHTML = `
            <button type="button" class="btn-card" data-card-acao="copiar" title="Copiar imagem do card">${ICONE_COPIAR}</button>
            <button type="button" class="btn-card" data-card-acao="baixar" title="Baixar card como imagem (PNG)">${ICONE_BAIXAR}</button>`;
        header.appendChild(acoes);

        acoes.addEventListener('click', async e => {
            const btn = e.target.closest('[data-card-acao]');
            if (!btn) return;
            e.stopPropagation();
            try {
                if (btn.dataset.cardAcao === 'baixar') baixarCard(card);
                else await copiarCard(card);
                confirmarBotao(btn);
            } catch (err) {
                console.error(err);
                alert(btn.dataset.cardAcao === 'copiar'
                    ? 'Não foi possível copiar a imagem neste navegador. Use o botão de baixar.'
                    : 'Não foi possível gerar a imagem do card.');
            }
        });
    });
}

// Troca o ícone por um ✓ por um instante
function confirmarBotao(btn) {
    const original = btn.innerHTML;
    btn.innerHTML = ICONE_OK;
    btn.classList.add('ok');
    setTimeout(() => { btn.innerHTML = original; btn.classList.remove('ok'); }, 1500);
}

// Título do card sem os botões
function tituloDoCard(card) {
    const header = card.querySelector('.chart-header').cloneNode(true);
    header.querySelectorAll('.card-acoes').forEach(el => el.remove());
    return header.textContent.replace(/\s+/g, ' ').trim();
}

// "Filtro: PRIME" quando há filtro de tabela (função de overview.js)
function legendaDoCard() {
    const partes = [];
    if (typeof PERIODO_TEXTO !== 'undefined' && PERIODO_TEXTO) partes.push(PERIODO_TEXTO);
    const filtro = typeof textoFiltroTabelas === 'function' ? textoFiltroTabelas() : '';
    if (filtro) partes.push(`Filtro: ${filtro}`);
    partes.push(CARD_IMG_RODAPE);
    return partes.join('  ·  ');
}

// Corta o texto com "…" para caber na largura
function textoQueCabe(ctx, texto, largura) {
    if (ctx.measureText(texto).width <= largura) return texto;
    let t = texto;
    while (t.length > 1 && ctx.measureText(t + '…').width > largura) t = t.slice(0, -1);
    return t + '…';
}

// Redesenha o gráfico em CARD_IMG_ESCALA× para a imagem sair nítida (não esticada),
// monta a imagem e devolve o gráfico à resolução da tela
function montarImagemCard(card) {
    const grafico = card.querySelector('.canvas-wrapper canvas');
    const chart = typeof Chart !== 'undefined' ? Chart.getChart(grafico) : null;
    if (!chart) return desenharImagemCard(card);

    // Com animação em curso o Chart.js adia o resize: para a animação e desenha o estado final
    const original = chart.options.devicePixelRatio;
    try {
        chart.stop();
        chart.options.devicePixelRatio = Math.max(CARD_IMG_ESCALA, window.devicePixelRatio || 1);
        chart.resize();
        chart.update('none');
        return desenharImagemCard(card);
    } finally {
        chart.stop();
        chart.options.devicePixelRatio = original;
        chart.resize();
        chart.update('none');
    }
}

// Monta um canvas novo: fundo do card, título, gráfico e rodapé
function desenharImagemCard(card) {
    const grafico = card.querySelector('.canvas-wrapper canvas');
    const header = card.querySelector('.chart-header');
    const escala = grafico.width / (grafico.clientWidth || grafico.width) || 1;

    const estiloCard = getComputedStyle(card);
    const estiloTitulo = getComputedStyle(header);
    const corFundo = estiloCard.backgroundColor;
    const corTexto = estiloTitulo.color;
    const corSuave = getComputedStyle(document.body).getPropertyValue('--text-muted').trim() || corTexto;
    const fonte = estiloTitulo.fontFamily;

    const pad = CARD_IMG_PADDING * escala;
    const tamTitulo = parseFloat(estiloTitulo.fontSize) * 1.1 * escala;
    const tamRodape = 12 * escala;
    const altTitulo = tamTitulo * 1.4;
    const altRodape = tamRodape * 2.4;

    const out = document.createElement('canvas');
    out.width = grafico.width + pad * 2;
    out.height = pad + altTitulo + pad * 0.6 + grafico.height + altRodape + pad * 0.6;
    const ctx = out.getContext('2d');

    ctx.fillStyle = corFundo;
    ctx.fillRect(0, 0, out.width, out.height);

    ctx.textBaseline = 'middle';
    ctx.fillStyle = corTexto;
    ctx.font = `700 ${tamTitulo}px ${fonte}`;
    ctx.fillText(textoQueCabe(ctx, tituloDoCard(card), out.width - pad * 2), pad, pad + altTitulo / 2);

    const yGrafico = pad + altTitulo + pad * 0.6;
    ctx.drawImage(grafico, pad, yGrafico);

    ctx.fillStyle = corSuave;
    ctx.font = `400 ${tamRodape}px ${fonte}`;
    ctx.fillText(textoQueCabe(ctx, legendaDoCard(), out.width - pad * 2), pad, yGrafico + grafico.height + altRodape / 2 + pad * 0.3);

    return out;
}

function pngDoCard(card) {
    return new Promise((resolve, reject) => {
        montarImagemCard(card).toBlob(blob => blob ? resolve(blob) : reject(new Error('toBlob vazio')), 'image/png');
    });
}

// "⚠ Top Lojas com Cupons (Menos = Melhor)" -> "top-lojas-com-cupons-menos-melhor"
function slugArquivo(texto) {
    return texto.normalize('NFD').replace(/[̀-ͯ]/g, '')
        .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function baixarCard(card) {
    const nome = [slugArquivo(tituloDoCard(card)), slugArquivo(PERIODO_TEXTO || '')].filter(Boolean).join('-') || 'card';
    montarImagemCard(card).toBlob(blob => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${nome}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'image/png');
}

// Só funciona em https ou localhost (exigência do navegador para a área de transferência)
async function copiarCard(card) {
    if (!navigator.clipboard || typeof ClipboardItem === 'undefined') throw new Error('Clipboard indisponível');
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngDoCard(card) })]);
}
