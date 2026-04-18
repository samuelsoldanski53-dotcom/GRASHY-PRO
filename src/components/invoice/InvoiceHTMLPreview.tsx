import React from 'react';
import { Invoice, BrandingConfig } from '@/src/types';
import { formatCurrency } from '@/src/lib/calculations';

interface InvoiceHTMLPreviewProps {
  invoice: Invoice;
  branding: BrandingConfig | null;
  scale?: number;
}

export const InvoiceHTMLPreview: React.FC<InvoiceHTMLPreviewProps> = ({ 
  invoice, 
  branding, 
  scale = 1 
}) => {
  const accentColor = branding?.accentColor || '#FF5349';
  const secondaryColor = branding?.secondaryColor || '#2D3436';
  const isReplacement = invoice.type === 'replacement';
  const themeColor = isReplacement ? '#ef4444' : accentColor;
  
  const lh = branding?.letterhead;
  const logoUrl = branding?.logoBase64 || lh?.logoUrl;
  const items = invoice.items || [];
  const template = branding?.theme || 'modern';

  const typo = branding?.typography || {
    companyName: { size: 16 },
    address: { size: 10 },
    documentTitle: { size: 24 },
    itemDetails: { size: 10 },
    totals: { size: 12 },
    footer: { size: 9 },
  };

  const renderClassic = () => (
    <div className="p-8 space-y-4">
      <div className="flex flex-col items-center">
        <div className="px-8 py-1 rounded-full text-white text-[10px] font-bold uppercase" style={{ backgroundColor: themeColor }}>{invoice.type}</div>
        <div className="w-full h-10 mt-2 rounded-2xl flex items-center justify-center text-white font-bold italic" style={{ backgroundColor: themeColor, fontFamily: 'serif', fontSize: `${typo.companyName?.size || 18}px` }}>{lh?.companyName || 'Grashy Finest Caterers'}</div>
        <div className="w-full h-8 mt-4 flex items-center justify-center text-white text-[10px]" style={{ backgroundColor: themeColor }}>
          P.O. Box {lh?.address || '7337 - 00100'} | Tel: {lh?.phone || '0727 417 596 or 0712 844 850'}
        </div>
      </div>
      
      <div className="flex justify-end pt-4">
        <div className="flex items-center gap-2 border-b border-gray-400">
          <span className="text-xs font-bold">Date</span>
          <span className="text-xs px-4">{new Date(invoice.createdAt).toLocaleDateString()}</span>
        </div>
      </div>

      <div className="border overflow-hidden" style={{ borderColor: themeColor }}>
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b text-[10px] font-bold" style={{ borderColor: themeColor }}>
              <th className="p-2 border-r w-12 text-center" style={{ borderColor: themeColor }}>Qty</th>
              <th className="p-2 border-r text-center" style={{ borderColor: themeColor }}>Item</th>
              <th className="p-2 border-r w-24 text-center" style={{ borderColor: themeColor }}>No. of days</th>
              <th className="p-2 border-r w-20 text-center" style={{ borderColor: themeColor }}>Amount</th>
              <th className="p-2 w-10 text-center">Cts</th>
            </tr>
          </thead>
          <tbody>
            {[...items, ...Array(Math.max(0, 15 - items.length)).fill(null)].map((item, idx) => (
              <tr key={idx} className="border-b h-8 text-[10px]" style={{ borderColor: themeColor }}>
                <td className="border-r text-center" style={{ borderColor: themeColor }}>{item?.quantity || ''}</td>
                <td className="border-r px-2" style={{ borderColor: themeColor }}>{item?.name || ''}</td>
                <td className="border-r" style={{ borderColor: themeColor }}></td>
                <td className="border-r text-right px-2" style={{ borderColor: themeColor }}>{item ? Math.floor(item.price * item.quantity) : ''}</td>
                <td className="text-center">{item ? ((item.price * item.quantity % 1) * 100).toFixed(0).padStart(2, '0') : ''}</td>
              </tr>
            ))}
            <tr className="border-b h-8 text-[10px] font-bold" style={{ borderColor: themeColor }}>
               <td colSpan={3} className="border-r text-right px-2 italic text-red-600 font-bold" style={{ borderColor: themeColor }}>E.0&E | No. <span className="text-sm ml-2">{invoice.invoiceNumber.replace(/\D/g, '').substring(0, 5) || '12681'}</span></td>
               <td className="border-r text-right px-2" style={{ borderColor: themeColor }}>Amount due</td>
               <td className="text-center">{((invoice.total % 1) * 100).toFixed(0).padStart(2, '0')}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="flex justify-between pt-4">
        <div className="space-y-4 w-1/2">
           <div className="flex items-center gap-2 border-b border-[#FF7800] border-dashed">
             <span className="text-[10px] font-bold whitespace-nowrap">Client's Name:</span>
             <span className="text-[10px]">{invoice.client.name}</span>
           </div>
           <div className="flex items-center gap-2 border-b border-[#FF7800] border-dashed">
             <span className="text-[10px] font-bold whitespace-nowrap">Client's Contacts:</span>
             <span className="text-[10px]">{invoice.client.phone}</span>
           </div>
           <div className="flex items-center gap-2 border-b border-[#FF7800] border-dashed">
             <span className="text-[10px] font-bold whitespace-nowrap">Client's Signature:</span>
             <span className="text-[10px]"></span>
           </div>
        </div>
        <div className="space-y-2">
           {["Checked chipping", "Checked broken", "Checked no. of items"].map(label => (
             <div key={label} className="flex items-center gap-2">
               <div className="w-4 h-4 border border-[#FF7800]" />
               <span className="text-[10px]">{label}</span>
             </div>
           ))}
        </div>
      </div>

      <div className="text-center italic font-serif text-lg pt-4">Accounts are due on demand</div>
    </div>
  );

  const renderModern = () => {
    const coral = '#FF5A5F';
    const charcoal = '#222222';
    const mediumGray = '#777777';
    const background = '#F9F9F9';

    return (
      <div className="p-12 space-y-10">
        {/* Header Section */}
        <div className="flex justify-between items-start">
          <div className="space-y-2">
            {logoUrl && <img src={logoUrl} alt="Logo" className="h-12 w-auto object-contain mb-4" />}
            <div>
              <h1 className="text-[24pt] font-bold leading-tight" style={{ color: coral }}>
                {lh?.companyName || 'Grashy Finest Caterers'}
              </h1>
              <p className="text-sm italic font-medium" style={{ color: mediumGray }}>
                {lh?.tagline || 'Excellence in every plate'}
              </p>
            </div>
          </div>
          <div className="text-right flex flex-col items-end">
            <h1 className="text-[24pt] font-bold leading-tight" style={{ color: coral }}>
              {invoice.type.toUpperCase()}
            </h1>
            <p className="text-xs font-medium mt-1" style={{ color: mediumGray }}>
              {invoice.invoiceNumber}
            </p>
            <div className="mt-4 space-y-1 text-[10px] leading-relaxed" style={{ color: mediumGray }}>
              {lh?.address && <p>{lh.address}</p>}
              {lh?.phone && <p>{lh.phone}</p>}
              {lh?.email && <p>{lh.email}</p>}
            </div>
          </div>
        </div>

        {/* Bill To & Meta Section */}
        <div className="flex justify-between items-start pt-4">
          <div className="space-y-3">
            <h2 className="text-[8px] font-bold tracking-[0.1em] uppercase" style={{ color: mediumGray }}>BILL TO</h2>
            <div>
              <p className="text-lg font-bold" style={{ color: charcoal }}>{invoice.client.name}</p>
              <div className="mt-1 text-sm space-y-0.5" style={{ color: mediumGray }}>
                <p>{invoice.client.email}</p>
                {invoice.client.phone && <p>{invoice.client.phone}</p>}
                {invoice.client.address && <p>{invoice.client.address}</p>}
              </div>
            </div>
          </div>
          <div className="text-right space-y-2 pt-6">
            <div className="flex justify-end gap-12">
              <span className="text-[8px] font-bold tracking-[0.1em] uppercase" style={{ color: mediumGray }}>DATE</span>
              <span className="text-sm font-medium" style={{ color: charcoal }}>{new Date(invoice.createdAt).toLocaleDateString()}</span>
            </div>
            <div className="flex justify-end gap-12">
              <span className="text-[8px] font-bold tracking-[0.1em] uppercase" style={{ color: mediumGray }}>DUE DATE</span>
              <span className="text-sm font-medium" style={{ color: charcoal }}>{new Date(invoice.dueDate).toLocaleDateString()}</span>
            </div>
          </div>
        </div>

        {/* Table Section */}
        <div className="pt-4">
          <table className="w-full text-left border-collapse">
            <thead style={{ backgroundColor: background }}>
              <tr className="text-[9px] font-bold uppercase tracking-wider" style={{ color: mediumGray }}>
                <th className="p-3">Description</th>
                <th className="p-3 text-center">Qty</th>
                <th className="p-3 text-right">Price</th>
                <th className="p-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => (
                <tr key={item.id} className={idx % 2 === 1 ? 'bg-[#FCFCFC]' : 'bg-white'} style={{ borderBottom: idx === items.length - 1 ? 'none' : '1px solid #f2f2f2' }}>
                  <td className="p-3 text-[11px] font-medium" style={{ color: '#444' }}>{item.name}</td>
                  <td className="p-3 text-[11px] text-center" style={{ color: '#444' }}>{item.quantity}</td>
                  <td className="p-3 text-[11px] text-right" style={{ color: '#444' }}>{formatCurrency(item.price, invoice.currency)}</td>
                  <td className="p-3 text-[11px] text-right font-bold" style={{ color: charcoal }}>{formatCurrency(item.price * item.quantity, invoice.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals Section */}
        <div className="flex justify-end pt-4">
          <div className="w-64 space-y-2">
            <div className="flex justify-between text-xs py-1">
              <span className="font-medium" style={{ color: mediumGray }}>Subtotal</span>
              <span className="font-bold" style={{ color: charcoal }}>{formatCurrency(invoice.subtotal, invoice.currency)}</span>
            </div>
            {invoice.showTax && (
              <div className="flex justify-between text-xs py-1">
                <span className="font-medium" style={{ color: mediumGray }}>VAT ({invoice.taxRate}%)</span>
                <span className="font-bold" style={{ color: charcoal }}>{formatCurrency(invoice.taxAmount, invoice.currency)}</span>
              </div>
            )}
            {invoice.discountRate > 0 && (
              <div className="flex justify-between text-xs py-1">
                <span className="font-medium" style={{ color: mediumGray }}>Discount ({invoice.discountRate}%)</span>
                <span className="font-bold" style={{ color: charcoal }}>-{formatCurrency(invoice.discountAmount, invoice.currency)}</span>
              </div>
            )}
            
            <div className="pt-2">
              <div className="h-0.5 w-full mb-2" style={{ backgroundColor: coral }} />
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold leading-none" style={{ color: charcoal }}>TOTAL DUE</span>
                <span className="text-xl font-bold leading-none" style={{ color: coral }}>{formatCurrency(invoice.total, invoice.currency)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderMinimal = () => (
    <div className="p-12 space-y-10">
      <div>
        <h1 className="text-xl font-bold text-gray-900 uppercase tracking-widest">{lh?.companyName || 'GRASHY PRO'}</h1>
        <div className="h-1 w-12 mt-2" style={{ backgroundColor: themeColor }} />
      </div>
      <div className="space-y-2">
        <h2 className="text-3xl font-light text-gray-400 uppercase tracking-tighter">{invoice.type}</h2>
        <p className="text-xs font-bold text-gray-500">REF: {invoice.invoiceNumber} | DATE: {new Date(invoice.createdAt).toLocaleDateString()}</p>
      </div>
      <div className="grid grid-cols-2 gap-8 pt-8 border-t border-gray-100">
        <div>
          <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Customer</h3>
          <p className="font-medium text-gray-900">{invoice.client.name}</p>
          <p className="text-xs text-gray-500">{invoice.client.email}</p>
        </div>
        <div className="text-right">
          <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Details</h3>
          <p className="text-xs text-gray-500">M-Pesa: {lh?.phone || 'N/A'}</p>
          <p className="text-xs text-gray-500">Due: {new Date(invoice.dueDate).toLocaleDateString()}</p>
        </div>
      </div>
      {renderTable()}
      {renderTotals()}
    </div>
  );

  const renderBold = () => (
    <div className="space-y-0">
      <div className="bg-gray-900 p-12 flex justify-between items-center text-white">
        <div>
          <h1 className="text-2xl font-black italic tracking-tighter uppercase">{lh?.companyName || 'GRASHY PRO'}</h1>
          <p className="text-[10px] text-gray-400 tracking-[0.2em]">{invoice.type.toUpperCase()}</p>
        </div>
        <div className="text-right">
          <p className="text-4xl font-black" style={{ color: themeColor }}>#{invoice.invoiceNumber}</p>
          <p className="text-xs text-gray-400">{new Date(invoice.createdAt).toLocaleDateString()}</p>
        </div>
      </div>
      <div className="p-12 space-y-10">
        <div className="flex justify-between">
          <div className="space-y-4">
             <div className="inline-block px-3 py-1 text-white text-[10px] font-bold uppercase tracking-widest" style={{ backgroundColor: themeColor }}>To:</div>
             <div>
               <p className="text-lg font-black text-gray-900">{invoice.client.name}</p>
               <p className="text-sm text-gray-600">{invoice.client.email}</p>
               {invoice.client.phone && <p className="text-sm text-gray-600">{invoice.client.phone}</p>}
             </div>
          </div>
          <div className="text-right text-sm text-gray-500 max-w-[200px]">
            {lh?.address}
          </div>
        </div>
        {renderTable()}
        {renderTotals()}
      </div>
    </div>
  );

  const renderTable = () => (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr style={{ backgroundColor: themeColor }} className="text-white text-[10px] font-bold uppercase tracking-widest">
            <th className="p-4">Description</th>
            <th className="p-4 text-center">Qty</th>
            <th className="p-4 text-right">Unit Price</th>
            <th className="p-4 text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, idx) => (
            <tr key={item.id} className={idx % 2 === 1 ? 'bg-gray-50' : 'bg-white'}>
              <td className="p-4 text-sm font-medium text-gray-800">{item.name}</td>
              <td className="p-4 text-sm text-center text-gray-600">{item.quantity}</td>
              <td className="p-4 text-sm text-right text-gray-600">{formatCurrency(item.price, invoice.currency)}</td>
              <td className="p-4 text-sm text-right font-bold text-gray-900">{formatCurrency(item.price * item.quantity, invoice.currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const renderTotals = () => (
    <div className="flex justify-end pt-8">
      <div className="w-64 space-y-2">
        <TotalRow label="Subtotal" value={invoice.subtotal} currency={invoice.currency} />
        {invoice.showTax && <TotalRow label={`VAT (${invoice.taxRate}%)`} value={invoice.taxAmount} currency={invoice.currency} color={themeColor} bold />}
        {invoice.discountRate > 0 && <TotalRow label={`Discount (${invoice.discountRate}%)`} value={-invoice.discountAmount} currency={invoice.currency} color="#16a34a" />}
        {invoice.showRefundableDeposit && <TotalRow label="Deposit" value={invoice.refundableDepositAmount} currency={invoice.currency} />}
        <div className="h-px w-full mt-2" style={{ backgroundColor: themeColor }} />
        <div className="flex justify-between items-center py-2">
          <span className="text-sm font-black uppercase tracking-widest" style={{ color: themeColor }}>Total:</span>
          <span className="text-xl font-black text-gray-900 tracking-tighter">{formatCurrency(invoice.total, invoice.currency)}</span>
        </div>
      </div>
    </div>
  );

  const TotalRow = ({ label, value, currency, color, bold }: any) => (
    <div className="flex justify-between text-xs py-1">
      <span className="text-gray-500 uppercase tracking-wider" style={{ color, fontWeight: bold ? 'bold' : 'normal' }}>{label}:</span>
      <span className="font-bold">{formatCurrency(value, currency)}</span>
    </div>
  );

  return (
    <div 
      id="invoice-html-preview"
      className="bg-white shadow-2xl overflow-hidden mx-auto relative"
      style={{ 
        width: '210mm', 
        minHeight: '297mm', 
        transform: `scale(${scale})`, 
        transformOrigin: 'top left',
        fontFamily: branding?.fontFamily || 'Inter, sans-serif'
      }}
    >
      <div className="h-4 w-full" style={{ backgroundColor: themeColor }} />
      {isReplacement && (
        <div className="bg-red-600 text-white text-center py-2 font-bold uppercase tracking-widest text-sm">
          REPLACEMENT INVOICE - MATERIALS NOT RETURNED
        </div>
      )}

      {invoice.type === 'replacement' ? renderBold() : (
        template === 'minimal' ? renderMinimal() :
        template === 'bold' ? renderBold() :
        template === 'classic' ? renderClassic() :
        renderModern()
      )}

      <div className="absolute bottom-12 left-12 right-12 text-center">
        <p className="text-[9px] text-gray-400 uppercase tracking-[0.2em]">{branding?.footerText || 'Generated by Grashy Pro Catering Suite'}</p>
        <div className="h-1 w-24 bg-gray-200 mx-auto mt-4" style={{ backgroundColor: themeColor, opacity: 0.3 }} />
      </div>
    </div>
  );
};
