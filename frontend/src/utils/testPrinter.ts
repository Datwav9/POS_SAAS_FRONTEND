import PrintService from '../services/printService';

export const testPrinter = async () => {
  const testTicket = {
    ticketNumber: 'TEST-001',
    date: new Date().toLocaleString(),
    customerName: 'Cliente de Prueba',
    items: [
      { name: 'Producto de prueba 1', quantity: 2, price: 100, total: 200 },
      { name: 'Producto de prueba 2', quantity: 1, price: 150, total: 150 },
    ],
    subtotal: 350,
    tax: 56,
    total: 406,
    paymentMethod: 'cash',
    cashReceived: 500,
    change: 94,
    seller: 'Admin',
  };

  try {
    await PrintService.printTicket(testTicket);
    console.log('Impresión exitosa');
  } catch (error) {
    console.error('Error en prueba:', error);
  }
};
