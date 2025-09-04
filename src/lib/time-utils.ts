// --- helpers: working-hours -> isOpenNow -----------------
type DaySchedule = {
    day: string;           // e.g. "monday"
    isOpen: boolean;
    openTime: string;      // "HH:mm"
    closeTime: string;     // "HH:mm"
  };
  
  export function isOpenNow(workingHours: unknown): boolean {
    if (!workingHours) return false;
  
    // normalize to an array of DaySchedule
    let hours: unknown = workingHours;
    try {
      if (typeof hours === "string") hours = JSON.parse(hours);
    } catch {
      return false;
    }
  
    let list: DaySchedule[] = [];
    if (Array.isArray(hours)) {
      list = hours as DaySchedule[];
    } else if (hours && typeof hours === "object") {
      // support object keyed by day
      list = Object.values(hours as Record<string, DaySchedule>);
    } else {
      return false;
    }
  
    const now = new Date();
    const dayName = [
      "sunday","monday","tuesday","wednesday","thursday","friday","saturday",
    ][now.getDay()];
  
    const today = list.find(
      (h) => h?.day?.toLowerCase?.() === dayName && Boolean(h.isOpen)
    );
    if (!today) return false;
  
    const open = toMinutes(today.openTime);
    const close = toMinutes(today.closeTime);
    if (open == null || close == null) return false;
  
    const current = now.getHours() * 60 + now.getMinutes();
  
    // handle overnight windows (e.g., 22:00 -> 06:00)
    if (close < open) return current >= open || current <= close;
    return current >= open && current <= close;
  }
  
  function toMinutes(t?: string): number | null {
    if (!t) return null;
    const [hh, mm] = t.split(":").map(Number);
    if (hh === undefined || mm === undefined || !Number.isFinite(hh) || !Number.isFinite(mm)) return null;
    return hh * 60 + mm;
  }
  // --- end helpers -----------------------------------------
  