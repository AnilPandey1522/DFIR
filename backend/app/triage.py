def run_automated_triage(file_metadata):
    findings = []
    # Identify patterns that might be overlooked by conventional tools
    suspicious_extensions = ['.exe', '.bat', '.sh', '.crypt']
    
    file_ext = file_metadata.get('extension', '').lower()
    if file_ext in suspicious_extensions:
        findings.append(f"CRITICAL: Suspicious extension ({file_ext}) detected.")
    
    if file_metadata.get('size', 0) == 0:
        findings.append("WARNING: Zero-byte file (potential anti-forensic wiping attempt).")
        
    return findings