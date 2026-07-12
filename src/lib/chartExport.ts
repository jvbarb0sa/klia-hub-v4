
import { toast } from 'sonner';

export async function exportChartAsImage(element: HTMLElement, filename: string) {
  try {
    const html2canvas = (await import('html2canvas')).default;
    const canvas = await html2canvas(element, {
      backgroundColor: null,
      scale: 2,
      useCORS: true,
      logging: false,
    });
    const link = document.createElement('a');
    link.download = `${filename}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    toast.success('Imagem exportada com sucesso');
  } catch {
    toast.error('Erro ao exportar imagem');
  }
}

export async function exportChartAsPDF(element: HTMLElement, filename: string, title: string) {
  try {
    const [html2canvasMod, jsPDFMod] = await Promise.all([
      import('html2canvas'),
      import('jspdf')
    ]);
    const html2canvas = html2canvasMod.default;
    const jsPDF = jsPDFMod.default;

    const canvas = await html2canvas(element, {
      backgroundColor: '#ffffff',
      scale: 2,
      useCORS: true,
      logging: false,
    });
    const imgData = canvas.toDataURL('image/png');
    const imgWidth = canvas.width;
    const imgHeight = canvas.height;

    const pdf = new jsPDF({
      orientation: imgWidth > imgHeight ? 'landscape' : 'portrait',
      unit: 'px',
      format: [imgWidth + 80, imgHeight + 120],
    });

    // Title
    pdf.setFontSize(18);
    pdf.text(title, 40, 40);

    // Date
    pdf.setFontSize(10);
    pdf.setTextColor(120);
    pdf.text(new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }), 40, 60);

    // Chart image
    pdf.addImage(imgData, 'PNG', 40, 80, imgWidth / 2, imgHeight / 2);

    pdf.save(`${filename}.pdf`);
    toast.success('PDF exportado com sucesso');
  } catch {
    toast.error('Erro ao exportar PDF');
  }
}
