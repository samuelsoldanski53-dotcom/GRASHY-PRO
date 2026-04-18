import jsPDF from 'jspdf';
import { Invoice, BrandingConfig } from '@/src/types';
import { formatCurrency } from '@/src/lib/calculations';

class PDFLayoutEngine {
  doc: jsPDF;
  y: number;
  margin: number = 20;
  contentWidth: number = 170; // 210 - 20 - 20
  pageHeight: number = 297;
  bottomPadding: number = 25;
  themeColor: string;
  secondaryColor: string;
  rgb: [number, number, number];
  secondaryRgb: [number, number, number];
  fontSizes: {
    companyName: number;
    address: number;
    documentTitle: number;
    itemDetails: number;
    totals: number;
    footer: number;
  };

  constructor(branding?: BrandingConfig, isReplacement: boolean = false) {
    this.doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });
    
    this.themeColor = isReplacement ? '#ef4444' : (branding?.accentColor || '#FF5349');
    this.secondaryColor = branding?.secondaryColor || '#2D3436';
    this.rgb = this.hexToRgb(this.themeColor);
    this.secondaryRgb = this.hexToRgb(this.secondaryColor);
    this.y = 20;

    this.fontSizes = {
      companyName: branding?.typography?.companyName?.size || 22,
      address: branding?.typography?.address?.size || 10,
      documentTitle: branding?.typography?.documentTitle?.size || 36,
      itemDetails: branding?.typography?.itemDetails?.size || 9,
      totals: branding?.typography?.totals?.size || 14,
      footer: branding?.typography?.footer?.size || 8
    };
  }

  private hexToRgb(hex: string): [number, number, number] {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? [
      parseInt(result[1], 16),
      parseInt(result[2], 16),
      parseInt(result[3], 16)
    ] : [0, 0, 0];
  }

  checkPageBreak(heightNeeded: number) {
    if (this.y + heightNeeded > this.pageHeight - this.bottomPadding) {
      this.doc.addPage();
      this.y = 20;
      this.drawPageDecorations();
      return true;
    }
    return false;
  }

  drawPageDecorations() {
    // Top bar on every page
    this.doc.setFillColor(this.rgb[0], this.rgb[1], this.rgb[2]);
    this.doc.rect(0, 0, 210, 5, 'F');
  }

  addText(text: string, fontSize: number = 10, isBold: boolean = false, align: 'left' | 'center' | 'right' = 'left', color: [number, number, number] = [0, 0, 0]) {
    this.doc.setFontSize(fontSize);
    this.doc.setFont('helvetica', isBold ? 'bold' : 'normal');
    this.doc.setTextColor(color[0], color[1], color[2]);

    const lines = this.doc.splitTextToSize(text, this.contentWidth);
    const lineHeight = (fontSize * 0.3527) * 1.5; // mm per pt * line spacing
    const totalHeight = lines.length * lineHeight;

    this.checkPageBreak(totalHeight);

    let x = this.margin;
    if (align === 'right') x = 210 - this.margin;
    if (align === 'center') x = 105;

    this.doc.text(lines, x, this.y + lineHeight, { align });
    this.y += totalHeight + 2;
  }

  addDivider(height: number = 10, thickness: number = 0.5) {
    this.y += height / 2;
    this.checkPageBreak(5);
    this.doc.setDrawColor(230, 230, 230);
    this.doc.setLineWidth(thickness);
    this.doc.line(this.margin, this.y, 210 - this.margin, this.y);
    this.y += height / 2;
  }

  drawLetterhead(branding?: BrandingConfig, isReplacement: boolean = false) {
    const lh = branding?.letterhead;
    const logoUrl = branding?.logoBase64 || lh?.logoUrl;
    
    // Top Accent Bar
    this.doc.setFillColor(this.rgb[0], this.rgb[1], this.rgb[2]);
    this.doc.rect(0, 0, 210, 10, 'F');
    this.y = 15;

    if (isReplacement) {
      this.doc.setFillColor(200, 0, 0);
      this.doc.rect(0, 10, 210, 8, 'F');
      this.doc.setTextColor(255, 255, 255);
      this.doc.setFontSize(8);
      this.doc.setFont('helvetica', 'bold');
      this.doc.text('REPLACEMENT INVOICE - MATERIALS NOT RETURNED', 105, 15, { align: 'center' });
      this.y = 25;
    }

    // Logo
    if (logoUrl) {
      try {
        this.doc.addImage(logoUrl, 'PNG', this.margin, this.y, 25, 25);
      } catch (e) {
        console.error('Logo failed to load into PDF:', e);
        this.doc.setDrawColor(200, 200, 200);
        this.doc.rect(this.margin, this.y, 25, 25, 'S');
      }
    }

    // Right-aligned contact info (doesn't move Y immediately)
    const textX = logoUrl ? this.margin + 30 : this.margin;
    
    this.doc.setFontSize(this.fontSizes.address - 2);
    this.doc.setTextColor(110, 110, 110);
    let contactY = this.y;
    if (lh?.address) { this.doc.text(lh.address, 190, contactY + 5, { align: 'right' }); contactY += 4; }
    if (lh?.phone) { this.doc.setFont('helvetica', 'bold'); this.doc.text(`Tel: ${lh.phone}`, 190, contactY + 5, { align: 'right' }); contactY += 4; }
    if (lh?.email) { this.doc.setFont('helvetica', 'normal'); this.doc.text(lh.email, 190, contactY + 5, { align: 'right' }); contactY += 4; }
    if (lh?.website) { this.doc.setTextColor(this.rgb[0], this.rgb[1], this.rgb[2]); this.doc.text(lh.website, 190, contactY + 5, { align: 'right' }); }

    // Company Name
    this.y += 30; // Push down for branding
    this.doc.setFontSize(this.fontSizes.companyName);
    this.doc.setFont('helvetica', 'bold');
    this.doc.setTextColor(this.secondaryRgb[0], this.secondaryRgb[1], this.secondaryRgb[2]);
    this.doc.text(lh?.companyName || 'GRASHY PRO', textX, this.y);
    
    if (lh?.tagline) {
      this.y += 5;
      this.doc.setFontSize(this.fontSizes.address - 1);
      this.doc.setFont('helvetica', 'italic');
      this.doc.setTextColor(120, 120, 120);
      this.doc.text(lh.tagline, textX, this.y);
    }
    
    this.y += 10;
  }

  drawTableHeader(startX: number, colWidths: any) {
    this.doc.setFillColor(this.rgb[0], this.rgb[1], this.rgb[2]);
    this.doc.rect(startX, this.y, 170, 10, 'F');
    this.doc.setTextColor(255, 255, 255);
    this.doc.setFontSize(9);
    this.doc.setFont('helvetica', 'bold');
    
    this.doc.text('Description', startX + 5, this.y + 6.5);
    this.doc.text('Qty', startX + colWidths.desc + 10, this.y + 6.5, { align: 'center' });
    this.doc.text('Price', startX + colWidths.desc + colWidths.qty + 12.5, this.y + 6.5, { align: 'right' });
    this.doc.text('Total', startX + 170 - 5, this.y + 6.5, { align: 'right' });
    this.y += 10;
  }

  addItemsTable(items: any[], currency: string, isModern: boolean = false) {
    const colWidths = { desc: 100, qty: 20, price: 25, total: 25 };
    const startX = this.margin;

    // Initial Header
    this.checkPageBreak(20);
    
    if (isModern) {
      this.doc.setFillColor(249, 249, 249);
      this.doc.rect(startX, this.y, 170, 10, 'F');
      this.doc.setTextColor(119, 119, 119);
      this.doc.setFontSize(9);
      this.doc.setFont('helvetica', 'bold');
      this.doc.text('Description', startX + 5, this.y + 6.5);
      this.doc.text('Qty', startX + colWidths.desc + 10, this.y + 6.5, { align: 'center' });
      this.doc.text('Price', startX + colWidths.desc + colWidths.qty + 12.5, this.y + 6.5, { align: 'right' });
      this.doc.text('Total', startX + 170 - 5, this.y + 6.5, { align: 'right' });
      this.y += 10;
    } else {
      this.drawTableHeader(startX, colWidths);
    }

    items.forEach((item, idx) => {
      this.doc.setFontSize(this.fontSizes.itemDetails);
      this.doc.setFont('helvetica', 'normal');
      this.doc.setTextColor(50, 50, 50);

      const splitName = this.doc.splitTextToSize(item.name, colWidths.desc - 5);
      const rowHeight = Math.max(12, splitName.length * 5 + 2);

      if (this.checkPageBreak(rowHeight)) {
        if (isModern) {
          this.doc.setFillColor(249, 249, 249);
          this.doc.rect(startX, this.y, 170, 10, 'F');
          this.doc.setTextColor(119, 119, 119);
          this.doc.setFontSize(9);
          this.doc.setFont('helvetica', 'bold');
          this.doc.text('Description', startX + 5, this.y + 6.5);
          this.doc.text('Qty', startX + colWidths.desc + 10, this.y + 6.5, { align: 'center' });
          this.doc.text('Price', startX + colWidths.desc + colWidths.qty + 12.5, this.y + 6.5, { align: 'right' });
          this.doc.text('Total', startX + 170 - 5, this.y + 6.5, { align: 'right' });
          this.y += 10;
        } else {
          this.drawTableHeader(startX, colWidths);
        }
      }

      if (idx % 2 === 1 || isModern) {
        if (isModern) {
          if (idx % 2 === 1) {
            this.doc.setFillColor(252, 252, 252);
            this.doc.rect(startX, this.y, 170, rowHeight, 'F');
          }
        } else {
          this.doc.setFillColor(248, 248, 248);
          this.doc.rect(startX, this.y, 170, rowHeight, 'F');
        }
      }

      this.doc.setTextColor(50, 50, 50);
      this.doc.text(splitName, startX + 5, this.y + 6);
      this.doc.text(item.quantity.toString(), startX + colWidths.desc + 10, this.y + 6, { align: 'center' });
      this.doc.text(formatCurrency(item.price, currency), startX + colWidths.desc + colWidths.qty + 12.5, this.y + 6, { align: 'right' });
      
      this.doc.setFont('helvetica', 'bold');
      this.doc.setTextColor(isModern ? 34 : this.secondaryRgb[0], isModern ? 34 : this.secondaryRgb[1], isModern ? 34 : this.secondaryRgb[2]);
      this.doc.text(formatCurrency(item.price * item.quantity, currency), startX + 170 - 5, this.y + 6, { align: 'right' });

      this.y += rowHeight;
    });
  }

  addTotals(invoice: Invoice) {
    const startX = 140;
    const width = 50;
    this.y += 5;

    const addRow = (label: string, value: string, isTotal: boolean = false) => {
      this.checkPageBreak(isTotal ? 15 : 8);
      
      if (isTotal) {
        this.doc.setDrawColor(this.rgb[0], this.rgb[1], this.rgb[2]);
        this.doc.setLineWidth(0.5);
        this.doc.line(startX, this.y, startX + width, this.y);
        this.y += 5;
        this.doc.setFontSize(this.fontSizes.totals);
        this.doc.setFont('helvetica', 'bold');
        this.doc.setTextColor(this.rgb[0], this.rgb[1], this.rgb[2]);
      } else {
        this.doc.setFontSize(this.fontSizes.itemDetails);
        this.doc.setFont('helvetica', 'normal');
        this.doc.setTextColor(100, 100, 100);
      }

      this.doc.text(label, startX, this.y);
      this.doc.text(value, startX + width, this.y, { align: 'right' });
      this.y += isTotal ? 10 : 6;
    };

    addRow('Subtotal:', formatCurrency(invoice.subtotal, invoice.currency));

    if (invoice.showTax) {
      addRow(`VAT (${invoice.taxRate}%):`, formatCurrency(invoice.taxAmount, invoice.currency));
    }

    if (invoice.discountRate > 0) {
      addRow(`Discount (${invoice.discountRate}%):`, `-${formatCurrency(invoice.discountAmount, invoice.currency)}`);
    }

    if (invoice.showRefundableDeposit) {
      addRow(`Deposit:`, formatCurrency(invoice.refundableDepositAmount, invoice.currency));
    }

    addRow('TOTAL:', formatCurrency(invoice.total, invoice.currency), true);
  }

  addFooter(text: string) {
    const finalY = 285;
    this.doc.setFontSize(this.fontSizes.footer);
    this.doc.setFont('helvetica', 'normal');
    this.doc.setTextColor(180, 180, 180);
    this.doc.text(text, 105, finalY, { align: 'center' });
    this.doc.setFillColor(this.rgb[0], this.rgb[1], this.rgb[2]);
    this.doc.rect(95, finalY + 2, 20, 0.5, 'F');
  }
}

const renderModernTemplate = (engine: PDFLayoutEngine, invoice: Invoice, branding?: BrandingConfig) => {
  const lh = branding?.letterhead;
  const logoUrl = branding?.logoBase64 || lh?.logoUrl;
  
  // INV-001 Aesthetic Colors
  const coral = [255, 90, 95] as [number, number, number];
  const charcoal = [34, 34, 34] as [number, number, number];
  const mediumGray = [119, 119, 119] as [number, number, number];
  
  // 1. Top Accent Bar (5mm height)
  engine.doc.setFillColor(coral[0], coral[1], coral[2]);
  engine.doc.rect(0, 0, 210, 5, 'F');
  engine.y = 15;

  // 2. Header Layout
  // Company Name (Top-Left)
  engine.doc.setFontSize(24);
  engine.doc.setFont('helvetica', 'bold');
  engine.doc.setTextColor(coral[0], coral[1], coral[2]);
  engine.doc.text(lh?.companyName || 'Grashy Finest Caterers', engine.margin, engine.y);
  
  // "INVOICE" Title (Top-Right)
  engine.doc.setFontSize(24);
  engine.doc.setFont('helvetica', 'bold');
  engine.doc.setTextColor(coral[0], coral[1], coral[2]);
  engine.doc.text(invoice.type.toUpperCase(), 210 - engine.margin, engine.y, { align: 'right' });
  
  engine.y += 6;
  
  // Tagline (Below Company Name)
  engine.doc.setFontSize(9);
  engine.doc.setFont('helvetica', 'italic');
  engine.doc.setTextColor(mediumGray[0], mediumGray[1], mediumGray[2]);
  engine.doc.text(lh?.tagline || 'Excellence in every plate', engine.margin, engine.y);

  // Invoice Number (Below Title)
  engine.doc.setFontSize(9);
  engine.doc.setFont('helvetica', 'normal');
  engine.doc.setTextColor(mediumGray[0], mediumGray[1], mediumGray[2]);
  engine.doc.text(invoice.invoiceNumber, 210 - engine.margin, engine.y, { align: 'right' });
  
  engine.y += 10;

  // Contact Info (Aligned with Invoice No)
  const contactLines = [
    lh?.address,
    lh?.phone,
    lh?.email
  ].filter(Boolean) as string[];
  
  contactLines.forEach((line, i) => {
    engine.doc.text(line, 210 - engine.margin, engine.y + (i * 4), { align: 'right' });
  });

  if (logoUrl) {
    try {
      engine.doc.addImage(logoUrl, 'PNG', engine.margin, engine.y - 12, 15, 15);
    } catch (e) {}
  }

  engine.y += contactLines.length * 4 + 10;
  
  // 3. Billing Info
  engine.doc.setFontSize(8);
  engine.doc.setFont('helvetica', 'bold');
  engine.doc.setTextColor(mediumGray[0], mediumGray[1], mediumGray[2]);
  engine.doc.text('BILL TO', engine.margin, engine.y);
  
  engine.y += 5;
  engine.doc.setFontSize(11);
  engine.doc.setFont('helvetica', 'bold');
  engine.doc.setTextColor(charcoal[0], charcoal[1], charcoal[2]);
  engine.doc.text(invoice.client.name, engine.margin, engine.y);
  
  engine.y += 5;
  engine.doc.setFontSize(9);
  engine.doc.setFont('helvetica', 'normal');
  engine.doc.setTextColor(mediumGray[0], mediumGray[1], mediumGray[2]);
  engine.doc.text(`${invoice.client.email}\n${invoice.client.phone || ''}\n${invoice.client.address || ''}`, engine.margin, engine.y);
  
  // Meta Info (Date, etc.)
  let metaY = engine.y - 10;
  engine.doc.setFontSize(8);
  engine.doc.setFont('helvetica', 'bold');
  engine.doc.text('DATE', 140, metaY);
  engine.doc.text('DUE DATE', 140, metaY + 8);
  
  engine.doc.setFont('helvetica', 'normal');
  engine.doc.setTextColor(charcoal[0], charcoal[1], charcoal[2]);
  engine.doc.setFontSize(9);
  engine.doc.text(new Date(invoice.createdAt).toLocaleDateString(), 210 - engine.margin, metaY, { align: 'right' });
  engine.doc.text(new Date(invoice.dueDate).toLocaleDateString(), 210 - engine.margin, metaY + 8, { align: 'right' });
  
  engine.y += 20;

  // 4. Table
  engine.addItemsTable(invoice.items, invoice.currency, true);
  
  // 5. Totals
  const startX = 140;
  const width = 50;
  engine.y += 5;

  const addModernTotal = (label: string, value: string, isTotal: boolean = false) => {
    engine.checkPageBreak(isTotal ? 15 : 8);
    
    if (isTotal) {
      engine.doc.setDrawColor(coral[0], coral[1], coral[2]);
      engine.doc.setLineWidth(0.5);
      engine.doc.line(startX, engine.y, startX + width, engine.y);
      engine.y += 6;
      engine.doc.setFontSize(14);
      engine.doc.setFont('helvetica', 'bold');
      engine.doc.setTextColor(charcoal[0], charcoal[1], charcoal[2]);
      engine.doc.text(label, startX, engine.y);
      engine.doc.setTextColor(coral[0], coral[1], coral[2]);
      engine.doc.text(value, startX + width, engine.y, { align: 'right' });
    } else {
      engine.doc.setFontSize(9);
      engine.doc.setFont('helvetica', 'normal');
      engine.doc.setTextColor(mediumGray[0], mediumGray[1], mediumGray[2]);
      engine.doc.text(label, startX, engine.y);
      engine.doc.setTextColor(charcoal[0], charcoal[1], charcoal[2]);
      engine.doc.text(value, startX + width, engine.y, { align: 'right' });
    }
    engine.y += isTotal ? 10 : 6;
  };

  addModernTotal('Subtotal', formatCurrency(invoice.subtotal, invoice.currency));
  if (invoice.showTax) addModernTotal(`VAT (${invoice.taxRate}%)`, formatCurrency(invoice.taxAmount, invoice.currency));
  if (invoice.discountRate > 0) addModernTotal(`Discount (${invoice.discountRate}%)`, `-${formatCurrency(invoice.discountAmount, invoice.currency)}`);
  
  addModernTotal('TOTAL DUE', formatCurrency(invoice.total, invoice.currency), true);
};

const renderMinimalTemplate = (engine: PDFLayoutEngine, invoice: Invoice, branding?: BrandingConfig) => {
  // Minimal doesn't use the standard drawLetterhead
  const lh = branding?.letterhead;
  const logoUrl = branding?.logoBase64 || lh?.logoUrl;
  engine.y = 20;

  if (logoUrl) {
    try {
      engine.doc.addImage(logoUrl, 'PNG', engine.margin, engine.y, 15, 15);
      engine.y += 18;
    } catch (e) {}
  }
  
  engine.doc.setFontSize(engine.fontSizes.companyName);
  engine.doc.setFont('helvetica', 'bold');
  engine.doc.setTextColor(engine.secondaryRgb[0], engine.secondaryRgb[1], engine.secondaryRgb[2]);
  engine.doc.text(lh?.companyName || 'GRASHY PRO', engine.margin, engine.y);
  engine.y += 15;

  engine.addText(invoice.type.toUpperCase(), engine.fontSizes.documentTitle, true, 'left', [50, 50, 50]);
  engine.y += 5;

  engine.doc.setFontSize(engine.fontSizes.itemDetails);
  engine.doc.text(`No: ${invoice.invoiceNumber} | Date: ${new Date(invoice.createdAt).toLocaleDateString()}`, engine.margin, engine.y);
  engine.y += 10;

  engine.addDivider(5);

  engine.addText('CUSTOMER', 8, true, 'left', [150, 150, 150]);
  engine.addText(`${invoice.client.name}\n${invoice.client.email}`, 10, false, 'left', engine.secondaryRgb);
  
  engine.addItemsTable(invoice.items, invoice.currency);
  engine.addTotals(invoice);
};

const renderClassicTemplate = (engine: PDFLayoutEngine, invoice: Invoice, branding?: BrandingConfig) => {
  const lh = branding?.letterhead;
  const orange = [255, 120, 0] as [number, number, number];
  
  // Header
  engine.y = 10;
  
  // "Invoice" pill
  engine.doc.setFillColor(orange[0], orange[1], orange[2]);
  engine.doc.roundedRect(105 - 15, engine.y, 30, 6, 3, 3, 'F');
  engine.doc.setTextColor(255, 255, 255);
  engine.doc.setFontSize(10);
  engine.doc.setFont('helvetica', 'bold');
  engine.doc.text(invoice.type.toUpperCase(), 105, engine.y + 4.5, { align: 'center' });
  
  engine.y += 8;
  
  // Company Title Pill
  engine.doc.setFillColor(orange[0], orange[1], orange[2]);
  engine.doc.roundedRect( engine.margin, engine.y, engine.contentWidth, 10, 5, 5, 'F');
  engine.doc.setTextColor(255, 255, 255);
  engine.doc.setFontSize(18);
  engine.doc.setFont('times', 'italic');
  engine.doc.text(lh?.companyName || 'Grashy Finest Caterers', 105, engine.y + 7, { align: 'center' });
  
  engine.y += 12;
  
  // Contact Info Bar
  engine.doc.setFillColor(orange[0], orange[1], orange[2]);
  engine.doc.rect(engine.margin, engine.y, engine.contentWidth, 8, 'F');
  engine.doc.setTextColor(255, 255, 255);
  engine.doc.setFontSize(8);
  engine.doc.setFont('helvetica', 'normal');
  const contactText = `P.O. Box ${lh?.address || '7337 - 00100'} | Tel: ${lh?.phone || '0727 417 596 or 0712 844 850'}`;
  engine.doc.text(contactText, 105, engine.y + 5, { align: 'center' });
  
  engine.y += 15;
  
  // Date line
  engine.doc.setTextColor(0, 0, 0);
  engine.doc.setFont('helvetica', 'bold');
  engine.doc.text('Date', 140, engine.y);
  engine.doc.setDrawColor(0, 0, 0);
  engine.doc.line(150, engine.y + 1, 190, engine.y + 1);
  engine.doc.setFont('helvetica', 'normal');
  engine.doc.text(new Date(invoice.createdAt).toLocaleDateString(), 170, engine.y, { align: 'center' });
  
  engine.y += 8;
  
  // Table Header
  const colWidths = { qty: 20, item: 80, days: 30, amount: 25, cts: 15 };
  let currentX = engine.margin;
  
  engine.doc.setDrawColor(orange[0], orange[1], orange[2]);
  engine.doc.setLineWidth(0.4);
  
  const drawHeader = (x: number, y: number) => {
    engine.doc.rect(x, y, 170, 8, 'S');
    engine.doc.setFontSize(9);
    engine.doc.setFont('helvetica', 'bold');
    
    engine.doc.text('Qty', x + 10, y + 5.5, { align: 'center' });
    engine.doc.line(x + colWidths.qty, y, x + colWidths.qty, y + 8);
    
    engine.doc.text('Item', x + colWidths.qty + 40, y + 5.5, { align: 'center' });
    engine.doc.line(x + colWidths.qty + colWidths.item, y, x + colWidths.qty + colWidths.item, y + 8);
    
    engine.doc.text('No. of days', x + colWidths.qty + colWidths.item + 15, y + 5.5, { align: 'center' });
    engine.doc.line(x + colWidths.qty + colWidths.item + colWidths.days, y, x + colWidths.qty + colWidths.item + colWidths.days, y + 8);
    
    engine.doc.text('Amount', x + colWidths.qty + colWidths.item + colWidths.days + 12.5, y + 5.5, { align: 'center' });
    engine.doc.line(x + colWidths.qty + colWidths.item + colWidths.days + colWidths.amount, y, x + colWidths.qty + colWidths.item + colWidths.days + colWidths.amount, y + 8);
    
    engine.doc.text('Cts', x + 170 - 7.5, y + 5.5, { align: 'center' });
  };
  
  drawHeader(currentX, engine.y);
  engine.y += 8;
  
  // Items
  invoice.items.forEach((item) => {
    const rowHeight = 8;
    engine.checkPageBreak(rowHeight);
    
    engine.doc.setDrawColor(orange[0], orange[1], orange[2]);
    engine.doc.rect(currentX, engine.y, 170, rowHeight, 'S');
    
    // Vertical lines
    engine.doc.line(currentX + colWidths.qty, engine.y, currentX + colWidths.qty, engine.y + rowHeight);
    engine.doc.line(currentX + colWidths.qty + colWidths.item, engine.y, currentX + colWidths.qty + colWidths.item, engine.y + rowHeight);
    engine.doc.line(currentX + colWidths.qty + colWidths.item + colWidths.days, engine.y, currentX + colWidths.qty + colWidths.item + colWidths.days, engine.y + rowHeight);
    engine.doc.line(currentX + colWidths.qty + colWidths.item + colWidths.days + colWidths.amount, engine.y, currentX + colWidths.qty + colWidths.item + colWidths.days + colWidths.amount, engine.y + rowHeight);
    
    engine.doc.setFont('helvetica', 'normal');
    engine.doc.setFontSize(8);
    engine.doc.text(item.quantity.toString(), currentX + 10, engine.y + 5.5, { align: 'center' });
    engine.doc.text(item.name.substring(0, 45), currentX + colWidths.qty + 2, engine.y + 5.5);
    
    const amountStr = Math.floor(item.price * item.quantity).toString();
    const ctsStr = ((item.price * item.quantity % 1) * 100).toFixed(0).padStart(2, '0');
    
    engine.doc.text(amountStr, currentX + colWidths.qty + colWidths.item + colWidths.days + colWidths.amount - 2, engine.y + 5.5, { align: 'right' });
    engine.doc.text(ctsStr, currentX + 170 - 7.5, engine.y + 5.5, { align: 'center' });
    
    engine.y += rowHeight;
  });
  
  // Fill empty rows to make it look like a booklet
  const remainingRows = Math.max(0, 15 - invoice.items.length);
  for (let i = 0; i < remainingRows; i++) {
    const rowHeight = 8;
    engine.checkPageBreak(rowHeight);
    engine.doc.setDrawColor(orange[0], orange[1], orange[2]);
    engine.doc.rect(currentX, engine.y, 170, rowHeight, 'S');
    engine.doc.line(currentX + colWidths.qty, engine.y, currentX + colWidths.qty, engine.y + rowHeight);
    engine.doc.line(currentX + colWidths.qty + colWidths.item, engine.y, currentX + colWidths.qty + colWidths.item, engine.y + rowHeight);
    engine.doc.line(currentX + colWidths.qty + colWidths.item + colWidths.days, engine.y, currentX + colWidths.qty + colWidths.item + colWidths.days, engine.y + rowHeight);
    engine.doc.line(currentX + colWidths.qty + colWidths.item + colWidths.days + colWidths.amount, engine.y, currentX + colWidths.qty + colWidths.item + colWidths.days + colWidths.amount, engine.y + rowHeight);
    engine.y += rowHeight;
  }
  
  // Totals Area
  engine.doc.setFontSize(9);
  engine.doc.setFont('helvetica', 'bold');
  
  // Amount Due
  engine.doc.rect(currentX, engine.y, 170, 8, 'S');
  engine.doc.line(currentX + 170 - colWidths.cts - colWidths.amount, engine.y, currentX + 170 - colWidths.cts - colWidths.amount, engine.y + 8);
  engine.doc.line(currentX + 170 - colWidths.cts, engine.y, currentX + 170 - colWidths.cts, engine.y + 8);
  engine.doc.text('Amount due', currentX + 170 - colWidths.cts - colWidths.amount - 2, engine.y + 5.5, { align: 'right' });
  engine.doc.text(Math.floor(invoice.total).toString(), currentX + 170 - colWidths.cts - 2, engine.y + 5.5, { align: 'right' });
  engine.doc.text(((invoice.total % 1) * 100).toFixed(0).padStart(2, '0'), currentX + 170 - 7.5, engine.y + 5.5, { align: 'center' });
  engine.y += 8;
  
  // Amount Paid
  engine.doc.rect(currentX, engine.y, 170, 8, 'S');
  engine.doc.line(currentX + 170 - colWidths.cts - colWidths.amount, engine.y, currentX + 170 - colWidths.cts - colWidths.amount, engine.y + 8);
  engine.doc.line(currentX + 170 - colWidths.cts, engine.y, currentX + 170 - colWidths.cts, engine.y + 8);
  engine.doc.text('Amount paid', currentX + 170 - colWidths.cts - colWidths.amount - 2, engine.y + 5.5, { align: 'right' });
  engine.doc.text('0', currentX + 170 - colWidths.cts - 2, engine.y + 5.5, { align: 'right' });
  engine.doc.text('00', currentX + 170 - 7.5, engine.y + 5.5, { align: 'center' });
  engine.y += 8;
  
  // Balance + Serial
  engine.doc.rect(currentX, engine.y, 170, 8, 'S');
  engine.doc.line(currentX + 170 - colWidths.cts - colWidths.amount, engine.y, currentX + 170 - colWidths.cts - colWidths.amount, engine.y + 8);
  engine.doc.line(currentX + 170 - colWidths.cts, engine.y, currentX + 170 - colWidths.cts, engine.y + 8);
  
  // Serial in red
  engine.doc.setTextColor(200, 0, 0);
  engine.doc.text('E.0&E | No.', currentX + 2, engine.y + 5.5);
  engine.doc.setFontSize(14);
  engine.doc.text(invoice.invoiceNumber.replace(/\D/g, '').substring(0, 5) || '12681', currentX + 35, engine.y + 6);
  
  engine.doc.setTextColor(0, 0, 0);
  engine.doc.setFontSize(9);
  engine.doc.text('Balance', currentX + 170 - colWidths.cts - colWidths.amount - 2, engine.y + 5.5, { align: 'right' });
  engine.doc.text(Math.floor(invoice.total).toString(), currentX + 170 - colWidths.cts - 2, engine.y + 5.5, { align: 'right' });
  engine.doc.text(((invoice.total % 1) * 100).toFixed(0).padStart(2, '0'), currentX + 170 - 7.5, engine.y + 5.5, { align: 'center' });
  
  engine.y += 15;
  
  // Client sign Area
  const signStartX = engine.margin;
  engine.doc.setFontSize(9);
  engine.doc.setFont('helvetica', 'bold');
  
  const drawSignLine = (label: string, y: number) => {
    engine.doc.text(label, signStartX, y);
    engine.doc.setDrawColor(orange[0], orange[1], orange[2]);
    engine.doc.line(signStartX + 30, y + 1, signStartX + 100, y + 1);
  };
  
  drawSignLine("Client's Name:", engine.y);
  engine.doc.setFont('helvetica', 'normal');
  engine.doc.text(invoice.client.name, signStartX + 35, engine.y);
  engine.y += 8;
  
  engine.doc.setFont('helvetica', 'bold');
  drawSignLine("Client's Contacts:", engine.y);
  engine.doc.setFont('helvetica', 'normal');
  engine.doc.text(invoice.client.phone || '', signStartX + 35, engine.y);
  engine.y += 8;
  
  engine.doc.setFont('helvetica', 'bold');
  drawSignLine("Client's Signature:", engine.y);
  
  // Checkboxes
  let boxY = engine.y - 16;
  const drawCheckbox = (label: string, y: number) => {
    engine.doc.setDrawColor(orange[0], orange[1], orange[2]);
    engine.doc.rect(140, y - 4, 8, 8, 'S');
    engine.doc.setTextColor(0, 0, 0);
    engine.doc.setFontSize(8);
    engine.doc.setFont('helvetica', 'normal');
    engine.doc.text(label, 152, y + 1);
  };
  
  drawCheckbox("Checked chipping", boxY);
  drawCheckbox("Checked broken", boxY + 8);
  drawCheckbox("Checked no. of items", boxY + 16);
  
  engine.y += 15;
  
  // Footer
  engine.doc.setFont('times', 'italic');
  engine.doc.setFontSize(14);
  engine.doc.text("Accounts are due on demand", 105, engine.y, { align: 'center' });
};

const renderBoldTemplate = (engine: PDFLayoutEngine, invoice: Invoice, branding?: BrandingConfig) => {
  // Bold layout with colored headers
  engine.drawLetterhead(branding, invoice.type === 'replacement');
  
  engine.doc.setFillColor(engine.rgb[0], engine.rgb[1], engine.rgb[2]);
  engine.doc.rect(engine.margin, engine.y, engine.contentWidth, 15, 'F');
  
  engine.doc.setTextColor(255, 255, 255);
  engine.doc.setFontSize(engine.fontSizes.totals);
  engine.doc.setFont('helvetica', 'bold');
  engine.doc.text(invoice.type.toUpperCase(), engine.margin + 5, engine.y + 10);
  engine.doc.text(`REF: ${invoice.invoiceNumber}`, 190, engine.y + 10, { align: 'right' });
  
  engine.y += 25;
  
  engine.addText('CLIENT DETAILS', 10, true, 'left', engine.rgb);
  engine.addText(`${invoice.client.name}\n${invoice.client.email}\n${invoice.client.phone || ''}`, engine.fontSizes.itemDetails, false, 'left', engine.secondaryRgb);
  
  engine.y += 5;
  engine.addItemsTable(invoice.items, invoice.currency);
  engine.addTotals(invoice);
};

export const generateInvoicePDFDoc = (invoice: Invoice, branding?: BrandingConfig) => {
  const engine = new PDFLayoutEngine(branding, invoice.type === 'replacement');
  const template = branding?.theme || 'modern';

  if (invoice.type === 'replacement') {
    renderBoldTemplate(engine, invoice, branding);
  } else {
    switch (template) {
      case 'minimal':
        renderMinimalTemplate(engine, invoice, branding);
        break;
      case 'bold':
        renderBoldTemplate(engine, invoice, branding);
        break;
      case 'classic':
        renderClassicTemplate(engine, invoice, branding);
        break;
      case 'modern':
      default:
        renderModernTemplate(engine, invoice, branding);
        break;
    }
  }

  if (invoice.notes) {
    engine.y += 5;
    engine.addText('NOTES & TERMS:', 8, true, 'left', [150, 150, 150]);
    engine.addText(invoice.notes, 9, false, 'left', [80, 80, 80]);
  }

  engine.addFooter(branding?.footerText || 'Generated by Grashy Pro Catering Suite');

  return engine.doc;
};

export const generateInvoicePDF = (invoice: Invoice, branding?: BrandingConfig) => {
  const doc = generateInvoicePDFDoc(invoice, branding);
  doc.save(`${invoice.type}-${invoice.invoiceNumber}.pdf`);
};

export const getInvoicePDFBase64 = (invoice: Invoice, branding?: BrandingConfig) => {
  const doc = generateInvoicePDFDoc(invoice, branding);
  return doc.output('datauristring').split(',')[1];
};
