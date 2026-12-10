/**
 * Desglosar precio en base, IVA y total
 * @param basePrice - Precio base (sin IVA)
 * @param ivaRate - Tasa de IVA (ej: 0.16 para 16%)
 * @returns {priceWithoutTax, taxAmount, priceWithTax}
 */
export function breakdownPrice(basePrice: number, ivaRate: number = 0.16) {
  const taxAmount = basePrice * ivaRate;
  const priceWithTax = basePrice + taxAmount;
  
  return {
    priceWithoutTax: parseFloat(basePrice.toFixed(2)),
    taxAmount: parseFloat(taxAmount.toFixed(2)),
    priceWithTax: parseFloat(priceWithTax.toFixed(2)),
    // Aliases para compatibilidad
    base: parseFloat(basePrice.toFixed(2)),
    iva: parseFloat(taxAmount.toFixed(2)),
    total: parseFloat(priceWithTax.toFixed(2))
  };
}

/**
 * Calcular precio base a partir del total (con IVA incluido)
 * @param total - Precio total (con IVA)
 * @param ivaRate - Tasa de IVA (ej: 0.16 para 16%)
 * @returns {priceWithoutTax, taxAmount, priceWithTax}
 */
export function calculateBaseFromTotal(total: number, ivaRate: number = 0.16) {
  const priceWithoutTax = total / (1 + ivaRate);
  const taxAmount = total - priceWithoutTax;
  
  return {
    priceWithoutTax: parseFloat(priceWithoutTax.toFixed(2)),
    taxAmount: parseFloat(taxAmount.toFixed(2)),
    priceWithTax: parseFloat(total.toFixed(2)),
    // Aliases para compatibilidad
    base: parseFloat(priceWithoutTax.toFixed(2)),
    iva: parseFloat(taxAmount.toFixed(2)),
    total: parseFloat(total.toFixed(2))
  };
}

/**
 * Redondear número a 2 decimales
 */
export function roundPrice(value: number): number {
  return parseFloat(value.toFixed(2));
}
