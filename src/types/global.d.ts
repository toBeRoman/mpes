declare module 'jspdf' {
  export class jsPDF {
    constructor(orientation?: 'p'|'portrait'|'l'|'landscape', unit?: string, format?: string|number[]);
    setFontSize(size: number): void;
    text(text: string, x: number, y: number): void;
    save(filename: string): void;
  }
}

declare module 'jspdf-autotable' {
  interface AutoTableOptions {
    startY?: number;
    head?: string[][];
    body?: string[][];
    theme?: string;
    styles?: any;
    headStyles?: any;
    bodyStyles?: any;
  }

  interface jsPDFWithAutoTable extends jsPDF {
    autoTable: (options: AutoTableOptions) => jsPDF;
  }
} 