"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.breakdownPrice = breakdownPrice;
exports.calculateBaseFromTotal = calculateBaseFromTotal;
exports.roundPrice = roundPrice;
/**
 * Desglosar precio en base, IVA y total
 * @param basePrice - Precio base (sin IVA)
 * @param ivaRate - Tasa de IVA (ej: 0.16 para 16%)
 * @returns {priceWithoutTax, taxAmount, priceWithTax}
 */
function breakdownPrice(basePrice, ivaRate = 0.16) {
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
function calculateBaseFromTotal(total, ivaRate = 0.16) {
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
function roundPrice(value) {
    return parseFloat(value.toFixed(2));
}
