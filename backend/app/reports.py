from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter

def generate_pdf_report(case_data, evidence_items):
    filename = f"Forensic_Report_{case_data['id']}.pdf"
    c = canvas.Canvas(filename, pagesize=letter)
    
    # Official Header
    c.setFont("Helvetica-Bold", 14)
    c.drawString(100, 750, f"DFIR TOOLKIT OFFICIAL REPORT: {case_data['title']}")
    
    # Evidence Integrity (SHA-256)
    c.setFont("Helvetica", 10)
    y = 700
    c.drawString(100, y, "CHAIN OF CUSTODY & HASH LOG:")
    for item in evidence_items:
        y -= 20
        c.drawString(110, y, f"File: {item['name']} | SHA-256: {item['hash']}")
        
    c.save()
    return filename