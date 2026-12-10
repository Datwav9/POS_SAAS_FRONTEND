import { useEffect, useRef, useState } from 'react';

/**
 * Hook para capturar códigos de barras escaneados
 * Los scanners de códigos de barras típicamente actúan como teclados virtuales
 * Este hook detecta cuando se escanea un código (entrada rápida seguida de Enter)
 * 
 * @param callback - Función a ejecutar cuando se detecta un escaneo
 * @param options - Opciones de configuración
 */

interface UseBarcodeOptions {
  minLength?: number; // Mínimo de caracteres para considerar un escaneo (default: 3)
  timeout?: number; // Milisegundos para detectar fin de escaneo (default: 50)
  enabled?: boolean; // Habilitar/deshabilitar el scanner
  onScannerDetected?: (detected: boolean) => void; // Callback cuando se detecta scanner
}

export const useBarcodeScanner = (
  callback: (barcode: string) => void,
  options: UseBarcodeOptions = {}
) => {
  const {
    minLength = 3,
    timeout = 50,
    enabled = true,
    onScannerDetected
  } = options;

  const barcodeBufferRef = useRef<string>('');
  const timeoutIdRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastScanTimeRef = useRef<number>(0);
  const [isScannerActive, setIsScannerActive] = useState(false);

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      // Ignorar si el usuario está escribiendo en un input text normal
      // pero permitir si el input tiene data-barcode-input
      const target = event.target as HTMLElement;
      
      if (
        target.tagName === 'INPUT' &&
        (target as HTMLInputElement).type === 'text' &&
        !target.hasAttribute('data-barcode-input')
      ) {
        return;
      }

      if (
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT'
      ) {
        return;
      }

      // Enter termina el escaneo
      if (event.key === 'Enter') {
        if (barcodeBufferRef.current.length >= minLength) {
          // Detectar si es un escaneo rápido (entrada muy veloz)
          const now = Date.now();
          const timeDiff = now - lastScanTimeRef.current;
          
          // Si fue muy rápido (menos de 500ms para múltiples caracteres), probablemente es un scanner
          if (barcodeBufferRef.current.length >= 5 && timeDiff < 500) {
            setIsScannerActive(true);
            onScannerDetected?.(true);
          }
          
          callback(barcodeBufferRef.current);
          barcodeBufferRef.current = '';
          lastScanTimeRef.current = 0;
        }
        return;
      }

      // Ignorar teclas especiales
      if (
        event.key.length !== 1 || // Solo caracteres printables
        event.ctrlKey ||
        event.altKey ||
        event.metaKey
      ) {
        return;
      }

      // Registrar tiempo de primer carácter
      if (barcodeBufferRef.current.length === 0) {
        lastScanTimeRef.current = Date.now();
      }

      // Agregar carácter al buffer (siempre en mayúsculas para códigos de barras)
      barcodeBufferRef.current += event.key.toUpperCase();

      // Limpiar timeout anterior
      if (timeoutIdRef.current) {
        clearTimeout(timeoutIdRef.current);
      }

      // Establecer timeout para detectar fin de escaneo
      timeoutIdRef.current = setTimeout(() => {
        if (barcodeBufferRef.current.length >= minLength) {
          callback(barcodeBufferRef.current);
        }
        barcodeBufferRef.current = '';
        lastScanTimeRef.current = 0;
      }, timeout);
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (timeoutIdRef.current) {
        clearTimeout(timeoutIdRef.current);
      }
    };
  }, [callback, minLength, timeout, enabled, onScannerDetected]);

  return {
    isScannerActive,
    setScannerActive: setIsScannerActive
  };
};

export default useBarcodeScanner;

