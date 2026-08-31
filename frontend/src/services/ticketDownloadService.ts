import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export class TicketDownloadService {
  private static instance: TicketDownloadService;

  private constructor() {}

  public static getInstance(): TicketDownloadService {
    if (!TicketDownloadService.instance) {
      TicketDownloadService.instance = new TicketDownloadService();
    }
    return TicketDownloadService.instance;
  }

  public async downloadTicketFromElement(element: HTMLElement, fileName: string): Promise<void> {
    try {
      const canvas = await html2canvas(element, {
        scale: 2,
        backgroundColor: 'white',
        logging: false,
        useCORS: true,
      });

      const widthInMm = 58;
      const heightInMm = (canvas.height / canvas.width) * widthInMm;

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [widthInMm, heightInMm + 5],
      });

      const imgData = canvas.toDataURL('image/png');
      pdf.addImage(imgData, 'PNG', 0, 0, widthInMm, heightInMm);
      pdf.save(fileName);
    } catch (error) {
      console.error('Error descargando PDF:', error);
      throw error;
    }
  }
}

export default TicketDownloadService.getInstance();
