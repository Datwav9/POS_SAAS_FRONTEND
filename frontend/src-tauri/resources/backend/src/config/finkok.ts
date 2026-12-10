import axios from 'axios';

// Configuración de Finkok
const FINKOK_API_URL = process.env.FINKOK_API_URL || 'https://sandbox.finkok.com/api';
const FINKOK_USERNAME = process.env.FINKOK_USERNAME || '';
const FINKOK_PASSWORD = process.env.FINKOK_PASSWORD || '';
const FINKOK_CERTIFICATE = process.env.FINKOK_CERTIFICATE || ''; // Base64 del certificado .cer
const FINKOK_PRIVATE_KEY = process.env.FINKOK_PRIVATE_KEY || ''; // Base64 de la llave privada .key
const FINKOK_PASSPHRASE = process.env.FINKOK_PASSPHRASE || '';

export interface CfdiData {
  // Datos del emisor
  emisor: {
    rfc: string;
    nombre: string;
    regimenFiscal: string;
    regimenFiscalCode: string; // Código del régimen fiscal
  };
  // Datos del receptor
  receptor: {
    rfc: string;
    nombre: string;
    usoCfdi: string; // Código de uso del CFDI
    email: string;
  };
  // Datos de la factura
  factura: {
    serie: string;
    folio: number;
    fecha: string;
    formaPago: string; // Código de forma de pago
    metodoPago: string; // Código de método de pago (PUE, PPD)
    moneda: string;
    tipoComprobante: string;
    exportacion: string;
  };
  // Conceptos
  conceptos: Array<{
    claveProdServ: string;
    noIdentificacion: string;
    cantidad: number;
    claveUnidad: string;
    unidad: string;
    descripcion: string;
    valorUnitario: number;
    importe: number;
    objetoImp: string;
    impuestos: Array<{
      base: number;
      impuesto: string;
      tipoFactor: string;
      tasaOCuota: number;
      importe: number;
    }>;
  }>;
  // Impuestos
  impuestos: {
    totalImpuestosTrasladados: number;
    retenciones?: {
      isr?: number;
      iva?: number;
    };
  };
}

class FinkokService {
  private client;

  constructor() {
    this.client = axios.create({
      baseURL: FINKOK_API_URL,
      timeout: 30000,
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        'SOAPAction': ''
      }
    });
  }

  // Generar XML del CFDI
  async generateXML(cfdiData: CfdiData): Promise<string> {
    // Aquí se construiría el XML del CFDI según el Anexo 20 del SAT
    // Esta es una estructura simplificada
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
      <cfdi:Comprobante xmlns:cfdi="http://www.sat.gob.mx/cfd/4" 
        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
        xsi:schemaLocation="http://www.sat.gob.mx/cfd/4 http://www.sat.gob.mx/sitio_internet/cfd/4/cfdv40.xsd"
        Version="4.0"
        Serie="${cfdiData.factura.serie}"
        Folio="${cfdiData.factura.folio}"
        Fecha="${cfdiData.factura.fecha}"
        FormaPago="${cfdiData.factura.formaPago}"
        MetodoPago="${cfdiData.factura.metodoPago}"
        Moneda="${cfdiData.factura.moneda}"
        TipoComprobante="${cfdiData.factura.tipoComprobante}"
        Exportacion="${cfdiData.factura.exportacion}"
        SubTotal="${cfdiData.conceptos.reduce((sum, c) => sum + c.importe, 0)}"
        Total="${cfdiData.impuestos.totalImpuestosTrasladados + cfdiData.conceptos.reduce((sum, c) => sum + c.importe, 0)}"
        Descuento="0">
        
        <cfdi:Emisor Rfc="${cfdiData.emisor.rfc}" 
          Nombre="${cfdiData.emisor.nombre}" 
          RegimenFiscal="${cfdiData.emisor.regimenFiscalCode}"/>
        
        <cfdi:Receptor Rfc="${cfdiData.receptor.rfc}" 
          Nombre="${cfdiData.receptor.nombre}" 
          DomicilioFiscalReceptor="${cfdiData.receptor.rfc === 'XAXX010101000' ? 'N/A' : 'N/A'}"
          RegimenFiscalReceptor="${cfdiData.receptor.rfc === 'XAXX010101000' ? '616' : '601'}"
          UsoCFDI="${cfdiData.receptor.usoCfdi}"/>
        
        <cfdi:Conceptos>
          ${cfdiData.conceptos.map(concepto => `
            <cfdi:Concepto ClaveProdServ="${concepto.claveProdServ}"
              NoIdentificacion="${concepto.noIdentificacion}"
              Cantidad="${concepto.cantidad}"
              ClaveUnidad="${concepto.claveUnidad}"
              Unidad="${concepto.unidad}"
              Descripcion="${concepto.descripcion}"
              ValorUnitario="${concepto.valorUnitario}"
              Importe="${concepto.importe}"
              ObjetoImp="${concepto.objetoImp}">
              <cfdi:Impuestos>
                <cfdi:Traslados>
                  ${concepto.impuestos.map(imp => `
                    <cfdi:Traslado Base="${imp.base}"
                      Impuesto="${imp.impuesto}"
                      TipoFactor="${imp.tipoFactor}"
                      TasaOCuota="${imp.tasaOCuota}"
                      Importe="${imp.importe}"/>
                  `).join('')}
                </cfdi:Traslados>
              </cfdi:Impuestos>
            </cfdi:Concepto>
          `).join('')}
        </cfdi:Conceptos>
        
        <cfdi:Impuestos TotalImpuestosTrasladados="${cfdiData.impuestos.totalImpuestosTrasladados}">
          <cfdi:Traslados>
            <cfdi:Traslado Impuesto="002" TipoFactor="Tasa" TasaOCuota="0.160000" Importe="${cfdiData.impuestos.totalImpuestosTrasladados}"/>
          </cfdi:Traslados>
        </cfdi:Impuestos>
        
      </cfdi:Comprobante>`;
    
    return xml;
  }

  // Timbrar CFDI con Finkok
  async stamp(xml: string): Promise<{ uuid: string; xml: string; pdf: string }> {
    try {
      // Construir SOAP request para Finkok
      const soapRequest = `<?xml version="1.0" encoding="utf-8"?>
        <soap:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" 
          xmlns:xsd="http://www.w3.org/2001/XMLSchema" 
          xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
          <soap:Body>
            <stamp xmlns="http://facturacion.finkok.com/stamp">
              <xml>${Buffer.from(xml).toString('base64')}</xml>
              <username>${FINKOK_USERNAME}</username>
              <password>${FINKOK_PASSWORD}</password>
            </stamp>
          </soap:Body>
        </soap:Envelope>`;

      const response = await this.client.post('', soapRequest);
      
      // Parsear respuesta (simplificado)
      const uuid = response.data.match(/<uuid>(.*?)<\/uuid>/)?.[1] || '';
      const xmlContent = response.data.match(/<xml>(.*?)<\/xml>/)?.[1] || '';
      const pdfContent = response.data.match(/<pdf>(.*?)<\/pdf>/)?.[1] || '';

      return {
        uuid,
        xml: Buffer.from(xmlContent, 'base64').toString('utf-8'),
        pdf: pdfContent
      };
    } catch (error) {
      console.error('Error al timbrar CFDI:', error);
      throw new Error('Error al timbrar el CFDI');
    }
  }

  // Cancelar CFDI
  async cancel(uuid: string, rfc: string, certificate: string, privateKey: string): Promise<boolean> {
    try {
      const soapRequest = `<?xml version="1.0" encoding="utf-8"?>
        <soap:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" 
          xmlns:xsd="http://www.w3.org/2001/XMLSchema" 
          xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
          <soap:Body>
            <cancel xmlns="http://facturacion.finkok.com/cancel">
              <uuid>${uuid}</uuid>
              <username>${FINKOK_USERNAME}</username>
              <password>${FINKOK_PASSWORD}</password>
              <taxpayer_id>${rfc}</taxpayer_id>
              <cer>${certificate}</cer>
              <key>${privateKey}</key>
            </cancel>
          </soap:Body>
        </soap:Envelope>`;

      const response = await this.client.post('', soapRequest);
      return response.data.includes('success');
    } catch (error) {
      console.error('Error al cancelar CFDI:', error);
      return false;
    }
  }
}

export const finkokService = new FinkokService();