import React, { useState, useEffect } from 'react';
import { 
  ShoppingCart, 
  TrendingUp, 
  Users, 
  Shield, 
  Zap, 
  Cloud,
  CheckCircle,
  ArrowRight,
  Menu,
  X,
  Star,
  CreditCard,
  Printer,
  Bell,
  BarChart,
  Package,
  Truck,
  DollarSign
} from 'lucide-react';

const LandingPage = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const plans = [
    {
      name: 'Básico',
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
      ],
      cta: 'Comenzar prueba',
      popular: false,
      color: 'from-slate-500 to-slate-600'
    },
    {
      name: 'Profesional',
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
      cta: 'Comenzar prueba',
      popular: true,
      color: 'from-indigo-500 to-purple-600'
    },
    {
      name: 'Empresarial',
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
      ],
      cta: 'Contactar ventas',
      popular: false,
      color: 'from-amber-500 to-orange-600'
    }
  ];

  const features = [
    {
      icon: <ShoppingCart className="w-6 h-6" />,
      title: 'Punto de Venta',
      description: 'Interfaz intuitiva y rápida para tus ventas diarias. Soporte para múltiples métodos de pago.'
    },
    {
      icon: <TrendingUp className="w-6 h-6" />,
      title: 'Reportes Avanzados',
      description: 'Analiza tus ventas, productos más vendidos y toma mejores decisiones con datos en tiempo real.'
    },
    {
      icon: <Users className="w-6 h-6" />,
      title: 'Clientes y Crédito',
      description: 'Gestiona tus clientes, ofrece crédito y controla sus compras e historial.'
    },
    {
      icon: <Cloud className="w-6 h-6" />,
      title: 'Cloud / SaaS',
      description: 'Accede desde cualquier lugar, solo necesitas internet. Datos seguros en la nube.'
    },
    {
      icon: <Shield className="w-6 h-6" />,
      title: 'Seguridad',
      description: 'Tus datos están seguros con encriptación, respaldos automáticos y alta disponibilidad.'
    },
    {
      icon: <Printer className="w-6 h-6" />,
      title: 'Impresión de Tickets',
      description: 'Compatible con impresoras térmicas ESC/POS. Tickets personalizables.'
    },
    {
      icon: <Bell className="w-6 h-6" />,
      title: 'Notificaciones',
      description: 'Alertas en tiempo real sobre stock bajo, crédito cercano al límite y más.'
    },
    {
      icon: <BarChart className="w-6 h-6" />,
      title: 'Dashboard',
      description: 'Visualiza tus métricas más importantes en un solo lugar con gráficas interactivas.'
    },
    {
      icon: <Package className="w-6 h-6" />,
      title: 'Control de Inventario',
      description: 'Gestiona tu stock, alertas de productos bajos y control de entradas/salidas.'
    },
    {
      icon: <Truck className="w-6 h-6" />,
      title: 'Proveedores',
      description: 'Gestiona tus proveedores y registra compras con actualización automática de stock.'
    },
    {
      icon: <DollarSign className="w-6 h-6" />,
      title: 'Control de Gastos',
      description: 'Registra y categoriza tus gastos operativos para mejor control financiero.'
    },
    {
      icon: <CreditCard className="w-6 h-6" />,
      title: 'Múltiples Pagos',
      description: 'Acepta pagos en efectivo, tarjeta, transferencia y crédito.'
    }
  ];

  const testimonials = [
    {
      name: 'María González',
      role: 'Dueña de Tienda de Ropa',
      content: 'El sistema ha transformado por completo la gestión de mi negocio. Ahora puedo ver mis ventas en tiempo real y controlar el inventario fácilmente.',
      rating: 5
    },
    {
      name: 'Carlos Rodríguez',
      role: 'Administrador de Abarrotes',
      content: 'Excelente herramienta, muy intuitiva y con todas las funcionalidades que necesitaba. El soporte es excelente.',
      rating: 5
    },
    {
      name: 'Ana Martínez',
      role: 'Gerente de Electrónicos',
      content: 'La mejor inversión que he hecho para mi negocio. Los reportes me han ayudado a tomar mejores decisiones.',
      rating: 5
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100">
      {/* Header / Navigation */}
      <nav className={`fixed top-0 w-full z-50 transition-all duration-300 ${scrolled ? 'bg-white/95 backdrop-blur-sm shadow-sm' : 'bg-white/80 backdrop-blur-sm'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className="bg-gradient-to-r from-indigo-500 to-purple-600 p-1.5 rounded-lg shadow-md">
                <ShoppingCart className="w-6 h-6 text-white" />
              </div>
              <span className="ml-2 text-xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                POS System
              </span>
            </div>
            
            {/* Desktop menu */}
            <div className="hidden md:flex items-center space-x-8">
              <a href="#features" className="text-slate-600 hover:text-slate-900 transition">Características</a>
              <a href="#pricing" className="text-slate-600 hover:text-slate-900 transition">Precios</a>
              <a href="#testimonials" className="text-slate-600 hover:text-slate-900 transition">Testimonios</a>
              <a href="/login" className="text-slate-600 hover:text-slate-900 transition">Iniciar sesión</a>
              <a href="/register" className="px-5 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl hover:shadow-lg transition-all duration-200 hover:scale-105">
                Prueba gratis
              </a>
            </div>
            
            {/* Mobile menu button */}
            <button className="md:hidden p-2 rounded-lg hover:bg-slate-100" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
        
        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-b border-slate-100 shadow-lg">
            <div className="px-4 py-3 space-y-2">
              <a href="#features" className="block py-2 text-slate-600 hover:text-slate-900">Características</a>
              <a href="#pricing" className="block py-2 text-slate-600 hover:text-slate-900">Precios</a>
              <a href="#testimonials" className="block py-2 text-slate-600 hover:text-slate-900">Testimonios</a>
              <a href="/login" className="block py-2 text-slate-600 hover:text-slate-900">Iniciar sesión</a>
              <a href="/register" className="block py-2 text-center text-white bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl">Prueba gratis</a>
            </div>
          </div>
        )}
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-indigo-50 rounded-full px-4 py-1.5 mb-6">
            <Zap className="w-4 h-4 text-indigo-600" />
            <span className="text-sm font-medium text-indigo-600">El POS más moderno del mercado</span>
          </div>
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-slate-900 mb-6 leading-tight">
            Gestiona tu negocio
            <br />
            <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              de forma inteligente
            </span>
          </h1>
          <p className="text-xl text-slate-600 max-w-2xl mx-auto mb-10">
            El sistema de punto de venta todo en uno que necesitas para crecer. 
            Fácil, rápido, seguro y desde cualquier lugar.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a href="/register" className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all duration-200 hover:scale-105">
              Comenzar prueba gratis <ArrowRight className="w-5 h-5" />
            </a>
            <a href="#features" className="inline-flex items-center justify-center px-6 py-3 border-2 border-slate-200 rounded-xl font-semibold hover:bg-slate-50 transition-all duration-200">
              Ver características
            </a>
          </div>
          
          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-16 pt-8 border-t border-slate-200">
            <div>
              <p className="text-3xl font-bold text-slate-900">+500</p>
              <p className="text-slate-600">Negocios confían en nosotros</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-slate-900">+10k</p>
              <p className="text-slate-600">Ventas procesadas</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-slate-900">24/7</p>
              <p className="text-slate-600">Soporte dedicado</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">
              Todo lo que necesitas en un solo lugar
            </h2>
            <p className="text-lg text-slate-600 max-w-2xl mx-auto">
              Funcionalidades diseñadas para ayudar a tu negocio a crecer y ser más eficiente
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <div key={index} className="group bg-slate-50 rounded-2xl p-6 hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
                <div className="w-12 h-12 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center mb-4 text-white shadow-md group-hover:scale-110 transition-transform">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-semibold text-slate-800 mb-2">{feature.title}</h3>
                <p className="text-slate-500 leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">
              Planes diseñados para ti
            </h2>
            <p className="text-lg text-slate-600 max-w-2xl mx-auto">
              Elige el plan que mejor se adapte a tu negocio. Todos incluyen 30 días de prueba sin compromiso.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {plans.map((plan, index) => (
              <div key={index} className={`relative bg-white rounded-2xl shadow-lg border-2 ${plan.popular ? 'border-indigo-200 shadow-xl' : 'border-slate-100'} p-6 hover:shadow-2xl transition-all duration-300`}>
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                    <span className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-xs font-semibold px-3 py-1 rounded-full shadow-md">
                      Más popular
                    </span>
                  </div>
                )}
                <div className="text-center mb-6">
                  <h3 className="text-xl font-semibold text-slate-800">{plan.name}</h3>
                  <div className="mt-4">
                    <span className="text-4xl font-bold text-slate-900">{plan.price}</span>
                    <span className="text-slate-500">/{plan.period}</span>
                  </div>
                  <p className="text-sm text-slate-500 mt-2">{plan.description}</p>
                </div>
                
                <ul className="space-y-3 mb-6">
                  {plan.features.map((feature, idx) => (
                    <li key={idx} className="flex items-center gap-2 text-sm text-slate-600">
                      <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                      {feature}
                    </li>
                  ))}
                </ul>
                
                <a href={plan.name === 'Empresarial' ? '/contact' : '/register'} 
                   className={`block text-center py-3 rounded-xl font-semibold transition-all duration-200 ${plan.popular ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white hover:shadow-lg hover:scale-105' : 'border-2 border-slate-200 text-slate-700 hover:bg-slate-50'}`}>
                  {plan.cta}
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section id="testimonials" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">
              Lo que dicen nuestros clientes
            </h2>
            <p className="text-lg text-slate-600 max-w-2xl mx-auto">
              No confíes solo en nuestra palabra, conoce las experiencias de quienes ya usan nuestro sistema
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <div key={index} className="bg-slate-50 rounded-2xl p-6 hover:shadow-lg transition-all duration-300">
                <div className="flex gap-1 mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="text-slate-600 mb-4 italic">"{testimonial.content}"</p>
                <div>
                  <p className="font-semibold text-slate-800">{testimonial.name}</p>
                  <p className="text-sm text-slate-500">{testimonial.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-indigo-600 to-purple-600">
        <div className="max-w-4xl mx-auto text-center px-4">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            ¿Listo para llevar tu negocio al siguiente nivel?
          </h2>
          <p className="text-lg text-indigo-100 mb-8">
            Únete a cientos de negocios que ya confían en nosotros
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a href="/register" className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white text-indigo-600 rounded-xl font-semibold hover:shadow-lg transition-all duration-200 hover:scale-105">
              Comenzar prueba gratis <ArrowRight className="w-5 h-5" />
            </a>
            <a href="#features" className="inline-flex items-center justify-center px-6 py-3 border-2 border-white text-white rounded-xl font-semibold hover:bg-white/10 transition-all duration-200">
              Conocer más
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center mb-4">
                <div className="bg-gradient-to-r from-indigo-500 to-purple-600 p-1.5 rounded-lg">
                  <ShoppingCart className="w-5 h-5 text-white" />
                </div>
                <span className="ml-2 font-bold text-white">POS System</span>
              </div>
              <p className="text-sm text-slate-400">El sistema de punto de venta más completo para tu negocio.</p>
            </div>
            
            <div>
              <h4 className="font-semibold text-white mb-3">Producto</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><a href="#features" className="hover:text-white transition">Características</a></li>
                <li><a href="#pricing" className="hover:text-white transition">Precios</a></li>
                <li><a href="/register" className="hover:text-white transition">Prueba gratis</a></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold text-white mb-3">Soporte</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><a href="#" className="hover:text-white transition">Centro de ayuda</a></li>
                <li><a href="#" className="hover:text-white transition">Contacto</a></li>
                <li><a href="#" className="hover:text-white transition">Documentación</a></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold text-white mb-3">Legal</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><a href="#" className="hover:text-white transition">Términos de servicio</a></li>
                <li><a href="#" className="hover:text-white transition">Política de privacidad</a></li>
                <li><a href="#" className="hover:text-white transition">Aviso de privacidad</a></li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-slate-800 mt-8 pt-8 text-center text-sm text-slate-400">
            <p>&copy; 2024 POS System. Todos los derechos reservados.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;