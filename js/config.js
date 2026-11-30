// ==========================================
// MÓDULO JS: CONFIGURAÇÃO CENTRAL
// ==========================================

const APP_CONFIG = {
    // Exibe os indicadores em R$ (Vendido, Desconto, % Desconto, Margem).
    // Desligado enquanto a base "Tipo de desconto" não traz valores.
    // O cálculo continua no código: ao ligar, cards, gráfico financeiro,
    // resumo e exportação voltam a mostrar os valores.
    mostrarValores: false
};

// Aplica a configuração na tela: elementos com a classe "valor-only"
// ficam ocultos quando mostrarValores = false
function aplicarConfigValores() {
    document.body.classList.toggle('sem-valores', !APP_CONFIG.mostrarValores);
}
