/* ==========================================================
   CONFIGURAÇÃO CENTRAL — edite somente aqui
   ========================================================== */
window.LP_CONFIG = {
  // Início da imersão (fuso America/Sao_Paulo, UTC-03:00): sábado, 30/01, 9h.
  // Os dois contadores da página contam até este momento.
  inicioEvento: '2027-01-30T09:00:00-03:00',

  // Fim do Lote 0. Deixe null enquanto não houver data confirmada:
  // nesse caso nenhum contador de virada de lote é exibido.
  fimLoteAtual: null,

  // Preços exibidos na página (texto exatamente como deve aparecer).
  precos: {
    atual: 'R$ 47',        // Lote 0
    atualNumero: '47',     // número grande do ticket
    ancoragem: 'R$ 497',   // preço riscado ("De R$ 497 por")
    proximoLote: null      // ex.: 'R$ 97' quando o valor do Lote 1 for revelado
  },

  // Link do checkout. Vazio = os botões levam para a seção #oferta.
  // PENDENTE: colar aqui o link real de pagamento.
  checkoutUrl: '',

  // Links do rodapé. Vazio = aparecem como texto, sem link.
  // PENDENTE: URLs da política de privacidade e dos termos de uso.
  links: {
    privacidade: '',
    termos: ''
  }
};
