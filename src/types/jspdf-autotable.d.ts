declare module 'jspdf-autotable' {
  import { jsPDF } from 'jspdf';
  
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

  export function applyPlugin(jsPDF: jsPDF): void;
} 