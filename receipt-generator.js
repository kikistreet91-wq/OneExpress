/**
 * OneExpress Receipt Generator - FULL BORDER SIDE-BY-SIDE (A6)
 * Vertical divider now fully connects between horizontal lines.
 */

if (typeof window.jspdf === 'undefined') {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
    document.head.appendChild(script);
}

function generateQRCodeURL(text) {
    return `https://bwipjs-api.metafloor.com/?bcid=qrcode&text=${encodeURIComponent(text)}&scale=3`;
}

function generateBarcodeURL(text) {
    return `https://bwipjs-api.metafloor.com/?bcid=code128&text=${encodeURIComponent(text)}&scale=3&rotate=N`;
}

async function generateReceipt(shipmentData) {
    if (typeof window.jspdf === 'undefined') {
        await new Promise(resolve => setTimeout(resolve, 800));
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a6'
    });

    const PAGE_W = 105;
    const PAGE_H = 148;
    const MARGIN = 2.5; 
    const DRAW_W = PAGE_W - (MARGIN * 2);
    let y = MARGIN;

    const BLACK = [0, 0, 0];
    doc.setDrawColor(BLACK[0], BLACK[1], BLACK[2]);
    doc.setLineWidth(1.0);
    doc.rect(MARGIN, MARGIN, DRAW_W, PAGE_H - (MARGIN * 2));
    
    const load = (src) => new Promise(res => {
        const i = new Image(); i.crossOrigin = 'Anonymous';
        i.onload = () => res(i); i.onerror = () => res(null);
        i.src = src;
    });

    // 1. LOGO
    const logo = await load('assets/logo%20besar.png');
    if (logo) {
        const lW = 22;
        const lH = lW * (logo.height / logo.width);
        doc.addImage(logo, 'PNG', (PAGE_W - lW) / 2, y + 1.5, lW, lH, '', 'FAST');
        y += lH + 2.0;
    } else {
        y += 6;
    }

    doc.setLineWidth(0.4);
    doc.line(MARGIN, y, PAGE_W - MARGIN, y);
    y += 1.5;

    const padding = 3; 

    // 2. NO RESI & BARCODE
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.rect(MARGIN + padding, y, DRAW_W - (padding * 2), 6.0);
    doc.text(`No. Resi : ${shipmentData.resiNumber}`, MARGIN + padding + 1.5, y + 4.2);
    y += 7.5;

    const bcH = 9.5;
    doc.setLineWidth(0.2); 
    doc.setLineDashPattern([0.4, 0.4], 0);
    doc.rect(MARGIN + padding, y, DRAW_W - (padding * 2), bcH + 3);
    doc.setLineDashPattern([], 0);
    doc.setLineWidth(0.3);
    try {
        const bcU = generateBarcodeURL(shipmentData.resiNumber);
        const bcI = await load(bcU);
        if (bcI) doc.addImage(bcI, 'PNG', MARGIN + padding + 2.5, y + 1.5, DRAW_W - (padding * 2) - 5, bcH);
    } catch(e) {}
    y += bcH + 4.5;

    // TOP HORIZONTAL FOR ADDRESS
    doc.setLineWidth(0.5);
    const addressSectionTopY = y;
    doc.line(MARGIN, y, PAGE_W - MARGIN, y);
    y += 3.5;

    // --- 3. SIDE-BY-SIDE ADDRESS SECTION ---
    const mid = PAGE_W / 2;
    const colW = (DRAW_W / 2) - 4;
    const leftX = MARGIN + padding;
    const rightX = mid + 1;

    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');
    doc.text('PENERIMA:', leftX, y);
    doc.text('PENGIRIM:', rightX, y);
    y += 4;

    doc.setFontSize(6.8);
    doc.setFont('helvetica', 'normal');
    
    const labelW = 9;
    doc.text('Nama', leftX, y);
    doc.text('Telp', leftX, y + 3.2);
    doc.text('Alamat', leftX, y + 6.4);
    doc.text('Nama', rightX, y);
    doc.text('Telp', rightX, y + 3.2);
    doc.text('Alamat', rightX, y + 6.4);

    doc.setFont('helvetica', 'bold');
    doc.text(`: ${shipmentData.receiver.name}`, leftX + labelW, y);
    doc.text(`: ${shipmentData.sender.name}`, rightX + labelW, y);
    doc.text(`: ${shipmentData.receiver.phone}`, leftX + labelW, y + 3.2);
    doc.text(`: ${shipmentData.sender.phone}`, rightX + labelW, y + 3.2);

    const rAddr = doc.splitTextToSize(`: ${shipmentData.receiver.address}`, colW - labelW);
    const sAddr = doc.splitTextToSize(`: ${shipmentData.sender.address}`, colW - labelW);
    doc.text(rAddr, leftX + labelW, y + 6.4);
    doc.text(sAddr, rightX + labelW, y + 6.4);

    const addrH = Math.max(rAddr.length, sAddr.length) * 2.8;
    y += 7 + addrH + 1;

    // BOTTOM HORIZONTAL FOR ADDRESS
    const addressSectionBottomY = y;
    doc.setLineWidth(0.5);
    doc.line(MARGIN, y, PAGE_W - MARGIN, y);

    // FULL VERTICAL DIVIDER
    doc.setLineWidth(0.4);
    doc.line(mid, addressSectionTopY, mid, addressSectionBottomY);
    doc.setLineWidth(0.3);

    y += 3.5;

    // --- 4. CITIES (Aligned with Columns Above) ---
    const boxW = (DRAW_W - (padding * 2) - 1.5) / 2;
    doc.setFontSize(10.0);
    doc.setFont('helvetica', 'bold');
    
    // LEFT BOX: Receiver's City (matches Penerima column)
    const receiverCityTxt = (shipmentData.receiverCity || shipmentData.destination || '-').toUpperCase();
    // RIGHT BOX: Sender's City (matches Pengirim column)
    const senderCityTxt = (shipmentData.senderCity || shipmentData.origin || '-').toUpperCase();

    doc.rect(MARGIN + padding, y, boxW, 7.5);
    doc.text(receiverCityTxt, MARGIN + padding + (boxW/2), y + 5.0, { align: 'center' });
    
    doc.rect(mid + 0.75, y, boxW, 7.5);
    doc.text(senderCityTxt, mid + 0.75 + (boxW/2), y + 5.0, { align: 'center' });
    
    y += 11.5; 


    // --- 5. META & QR ---
    doc.setFontSize(7.2);
    let my = y;
    doc.text(`Berat : ${shipmentData.weight} kg`, leftX, my);
    my += 3.8;
    const sN = (shipmentData.etd || '-').split(' (')[0];
    doc.text(`Jenis Layanan : ${sN}`, leftX, my);
    my += 6.5;
    doc.text(`Bayar : ${shipmentData.paymentMethod?.toUpperCase() || 'TUNAI'}`, leftX, my);
    my += 3.8;
    doc.text(`Status : ${shipmentData.paymentStatus?.toUpperCase() || 'LUNAS'}`, leftX, my);

    const qS = 26;
    doc.setLineWidth(0.2);
    doc.setLineDashPattern([0.4, 0.4], 0);
    doc.rect(PAGE_W - MARGIN - padding - qS, y - 1, qS, qS);
    doc.setLineDashPattern([], 0);
    doc.setLineWidth(0.3);
    try {
        const qU = generateQRCodeURL(shipmentData.resiNumber);
        const qI = await load(qU);
        if (qI) doc.addImage(qI, 'PNG', PAGE_W - MARGIN - padding - qS + 2, y + 1, qS - 4, qS - 4);
    } catch(e) {}
    
    y += 28; // Increased gap before Total section

    // --- 6. TOTAL ---

    doc.setLineWidth(0.5);
    doc.line(MARGIN, y, PAGE_W - MARGIN, y);
    y += 4.5;
    doc.setFontSize(9.5);
    doc.text('TOTAL BAYAR', leftX, y);
    doc.text('Rp.', mid + 8, y);
    doc.text(`${shipmentData.totalCost.toLocaleString('id-ID')}`, PAGE_W - MARGIN - padding, y, { align: 'right' });
    y += 2.8;
    doc.line(MARGIN, y, PAGE_W - MARGIN, y);
    doc.setLineWidth(0.3);

    // --- 7. ITEMS ---
    y += 4.5;
    doc.setFontSize(8.0);
    doc.text('#', MARGIN + 2, y);
    doc.text('Deskripsi Barang', MARGIN + 8, y);
    doc.text('Qty.', PAGE_W - MARGIN - 3, y, { align: 'right' });
    
    y += 2.5;
    const itemBoxPadding = 1.0;
    const remH = (PAGE_H - MARGIN - y - 1.5);
    doc.rect(MARGIN + itemBoxPadding, y, DRAW_W - (itemBoxPadding * 2), remH);

    if (shipmentData.itemType) {
        doc.setFont('helvetica', 'normal');
        const textY = y + 5;
        doc.text('1', MARGIN + itemBoxPadding + 2, textY);
        const iN = doc.splitTextToSize(shipmentData.itemType, DRAW_W - (itemBoxPadding * 2) - 15);
        doc.text(iN, MARGIN + itemBoxPadding + 8, textY);
        doc.text('1', PAGE_W - MARGIN - itemBoxPadding - 3, textY, { align: 'right' });
    }

    doc.save(`Resi_${shipmentData.resiNumber}.pdf`);
    const BL = doc.output('blob');
    const UR = URL.createObjectURL(BL);
    const WI = window.open(UR, '_blank');
    if (WI) WI.onload = () => { setTimeout(() => { WI.print(); }, 500); };

    return `Resi_${shipmentData.resiNumber}.pdf`;
}
