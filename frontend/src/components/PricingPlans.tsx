import React, { useState } from 'react';
import { CheckCircle, CreditCard, Zap } from 'lucide-react';
import { loadStripe } from '@stripe/stripe-js';
import api from '../services/api';
import toast from 'react-hot-toast';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY);

const plans = [
  {
    id: 'start',
    name: 'nonZero Start',
    price: '$299',
    period: 'mes',
    description: 'Perfecto para negocios pequeños',
    features: [
      '1 caja / punto de venta',
      'Hasta 500 productos',
      'Reportes básicos',
      'Soporte por email',
      '1 usuario administrador',
      'Actualizaciones incluidas'
    ]
  },
  {
    id: 'pro',
    name: 'nonZero Pro',
    price: '$599',
    period: 'mes',
    description: 'Ideal para negocios en crecimiento',
    features: [
      '2 cajas / puntos de venta',
      'Productos ilimitados',
      'Reportes avanzados',
      'Soporte prioritario',
      'Hasta 3 usuarios',
      'Clientes con crédito',
      'Ventas a crédito'
    ],
    popular: true
  },
  {
    id: 'enterprise',
    name: 'nonZero Enterprise',
    price: '$999',
    period: 'mes',
    description: 'Para grandes operaciones',
    features: [
      'Cajas ilimitadas',
      'Productos ilimitados',
      'Facturación electrónica',
      'Soporte 24/7',
      'Usuarios ilimitados',
      'API personalizada',
      'Múltiples sucursales',
      'Backup automático'
    ]
  }
];

const PricingPlans = () => {
  const [loading, setLoading] = useState<string | null>(null);

  const handleSubscribe = async (planId: string) => {
    setLoading(planId);
    try {
      const tenantId = localStorage.getItem('tenantId');
      const response = await api.post('/payments/create-checkout-session', {
        plan: planId,
        tenantId,
        successUrl: `${window.location.origin}/dashboard?session_id={CHECKOUT_SESSION_ID}`,
        cancelUrl: `${window.location.origin}/pricing`
      });
      
      // Redirigir a Stripe Checkout
      window.location.href = response.data.url;
    } catch (error) {
      toast.error('Error al iniciar el proceso de pago');
    } finally {
      setLoading(null);
    }
  };

  const handleManageSubscription = async () => {
    try {
      const tenantId = localStorage.getItem('tenantId');
      const response = await api.post('/payments/create-portal-session', {
        tenantId,
        returnUrl: `${window.location.origin}/dashboard`
      });
      
      window.location.href = response.data.url;
    } catch (error) {
      toast.error('Error al abrir el portal de gestión');
    }
  };

  return (
    <div className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-black mb-4">
            Planes nonZero
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Elige el plan que mejor se adapte a tu negocio. Todos incluyen 30 días de prueba sin compromiso.
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {plans.map((plan) => (
            <div key={plan.id} className={`relative bg-white rounded-2xl shadow-lg border-2 ${plan.popular ? 'border-[#47FFC3] shadow-xl' : 'border-gray-100'} p-6 hover:shadow-2xl transition-all duration-300`}>
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                  <span className="bg-[#47FFC3] text-black text-xs font-semibold px-3 py-1 rounded-full shadow-md">
                    Más popular
                  </span>
                </div>
              )}
              <div className="text-center mb-6">
                <h3 className="text-xl font-semibold text-black">{plan.name}</h3>
                <div className="mt-4">
                  <span className="text-4xl font-bold text-black">{plan.price}</span>
                  <span className="text-gray-500">/{plan.period}</span>
                </div>
                <p className="text-sm text-gray-500 mt-2">{plan.description}</p>
              </div>
              
              <ul className="space-y-3 mb-6">
                {plan.features.map((feature, idx) => (
                  <li key={idx} className="flex items-center gap-2 text-sm text-gray-600">
                    <CheckCircle className="w-4 h-4 text-[#47FFC3] flex-shrink-0" />
                    {feature}
                  </li>
                ))}
              </ul>
              
              <button
                onClick={() => handleSubscribe(plan.id)}
                disabled={loading === plan.id}
                className={`w-full py-3 rounded-xl font-semibold transition-all duration-200 ${
                  plan.popular 
                    ? 'bg-[#47FFC3] text-black hover:shadow-lg hover:scale-105' 
                    : 'border-2 border-gray-200 text-gray-700 hover:bg-gray-50'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {loading === plan.id ? (
                  <span className="flex items-center justify-center gap-2">
                    <Zap className="w-4 h-4 animate-spin" />
                    Procesando...
                  </span>
                ) : (
                  'Comenzar prueba gratuita'
                )}
              </button>
              
              <p className="text-xs text-gray-400 text-center mt-3">
                Prueba gratuita por 30 días. Cancela cuando quieras.
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PricingPlans;