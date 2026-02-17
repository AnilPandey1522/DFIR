import psutil # You may need to run 'pip install psutil'
from datetime import datetime

def capture_volatile_metadata():
    """
    Acquires live system data while minimizing interference with the host OS.
    """
    memory_info = psutil.virtual_memory()
    # Capture top processes to identify abnormal login or background tasks
    processes = [{"pid": p.info['pid'], "name": p.info['name']} 
                 for p in psutil.process_iter(['pid', 'name'])][:5] 
    
    return {
        "timestamp": datetime.utcnow().isoformat(),
        "total_ram_gb": round(memory_info.total / (1024**3), 2),
        "live_processes": processes,
        "status": "Volatile Data Captured"
    }