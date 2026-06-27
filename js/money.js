// money.js — tudo em centavos (inteiro). Float nunca toca em dinheiro.

/**
 * Converte uma string digitada em reais para centavos (inteiro).
 * Aceita "12", "12,5", "12,50", "12.50", "1.234,56", "R$ 3,00".
 * Retorna inteiro de centavos. Entrada inválida -> 0.
 */
export function parseReaisToCentavos(input) {
  if (typeof input === 'number') return Math.round(input * 100);
  if (!input) return 0;

  let s = String(input).trim();
  // remove símbolo, espaços e tudo que não for dígito, vírgula ou ponto
  s = s.replace(/[^\d.,-]/g, '');
  if (!s) return 0;

  const neg = s.startsWith('-');
  s = s.replace(/-/g, '');

  // Se tem vírgula E ponto: ponto é milhar, vírgula é decimal.
  if (s.includes(',') && s.includes('.')) {
    s = s.replace(/\./g, '').replace(',', '.');
  } else if (s.includes(',')) {
    // só vírgula = decimal
    s = s.replace(',', '.');
  }
  // só ponto: já é decimal estilo "12.50"

  const valor = Number(s);
  if (!isFinite(valor)) return 0;
  const centavos = Math.round(valor * 100);
  return neg ? -centavos : centavos;
}

/** Formata centavos (inteiro) para "R$ 12,34". */
export function formatCentavos(centavos) {
  const n = Number.isFinite(centavos) ? Math.trunc(centavos) : 0;
  const neg = n < 0;
  const abs = Math.abs(n);
  const reais = Math.floor(abs / 100);
  const cents = abs % 100;
  const reaisStr = reais.toLocaleString('pt-BR');
  const centsStr = String(cents).padStart(2, '0');
  return `${neg ? '-' : ''}R$ ${reaisStr},${centsStr}`;
}
