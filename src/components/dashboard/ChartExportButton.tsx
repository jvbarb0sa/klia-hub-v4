import { useRef } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { exportChartAsImage, exportChartAsPDF } from '@/lib/chartExport';
import { Download, FileImage, FileText } from 'lucide-react';

interface ChartExportButtonProps {
  chartRef: React.RefObject<HTMLDivElement | null>;
  filename: string;
  title: string;
}

export function ChartExportButton({ chartRef, filename, title }: ChartExportButtonProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-10 w-10 sm:h-10 sm:h-7 sm:w-7 text-muted-foreground/50 hover:text-foreground">
          <Download className="h-3.5 w-3.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuItem
          onClick={() => chartRef.current && exportChartAsImage(chartRef.current, filename)}
          className="text-[12px] gap-2"
        >
          <FileImage className="h-3.5 w-3.5" />
          Exportar PNG
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => chartRef.current && exportChartAsPDF(chartRef.current, filename, title)}
          className="text-[12px] gap-2"
        >
          <FileText className="h-3.5 w-3.5" />
          Exportar PDF
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
