"use strict";
/**
 * Utilitarios para cálculo de IVA
 * El precio del producto INCLUYE el IVA
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.breakdownPrice = breakdownPrice;
exports.calculatePriceWithTax = calculatePriceWithTax;
exports.calculateTaxAmount = calculateTaxAmount;
/**
 * Desglosar un precio que incluye IVA
 * @param priceWithTax Precio final (con IVA incluido)
 * @param taxRate Tasa de IVA en porcentaje (ej: 16)
 * @returns Desglose del precio
 */
function breakdownPrice(priceWithTax, taxRate) {
    const taxRateDecimal = taxRate / 100;
    // Fórmula: Precio base = Precio con IVA / (1 + tasa_iva)
    const priceWithoutTax = priceWithTax / (1 + taxRateDecimal);
    // IVA = Precio con IVA - Precio base
    const taxAmount = priceWithTax - priceWithoutTax;
    return {
        priceWithTax: parseFloat(priceWithTax.toFixed(2)),
        taxRate,
        priceWithoutTax: parseFloat(priceWithoutTax.toFixed(2)),
        taxAmount: parseFloat(taxAmount.toFixed(2))
    };
}
/**
 * Calcular precio total a partir del precio base
 * @param priceWithoutTax Precio sin IVA
 * @param taxRate Tasa de IVA en porcentaje
 * @returns Precio con IVA incluido
 */
function calculatePriceWithTax(priceWithoutTax, taxRate) {
    const taxRateDecimal = taxRate / 100;
    const priceWithTax = priceWithoutTax * (1 + taxRateDecimal);
    return parseFloat(priceWithTax.toFixed(2));
}
/**
 * Calcular IVA de un precio que incluye impuesto
 * @param priceWithTax Precio con IVA
 * @param taxRate Tasa de IVA
 * @returns Monto del IVA
 */
function calculateTaxAmount(priceWithTax, taxRate) {
    const taxRateDecimal = taxRate / 100;
    const taxAmount = priceWithTax - (priceWithTax / (1 + taxRateDecimal));
    return parseFloat(taxAmount.toFixed(2));
}
