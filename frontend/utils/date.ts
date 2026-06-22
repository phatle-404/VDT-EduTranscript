/**
 * Formats a date string or Date object into DD/MM/YYYY HH:mm format.
 * Replaces space with 'T' for robust browser-compatible parsing.
 */
export function formatDateTime(dateInput: string | Date | null | undefined): string {
  if (!dateInput) return "";
  let date: Date;
  if (typeof dateInput === "string") {
    const isoStr = dateInput.replace(" ", "T");
    date = new Date(isoStr);
  } else {
    date = dateInput;
  }
  
  if (isNaN(date.getTime())) {
    return String(dateInput); // Fallback to raw string if parsing fails
  }
  
  const pad = (num: number) => String(num).padStart(2, "0");
  const day = pad(date.getDate());
  const month = pad(date.getMonth() + 1);
  const year = date.getFullYear();
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  
  return `${day}/${month}/${year} ${hours}:${minutes}`;
}

export function formatDate (dateInput: string | Date | null | undefined): string {
  if (!dateInput) return "";
  let date: Date;
  if (typeof dateInput === "string") {
    const isoStr = dateInput.replace(" ", "T");
    date = new Date(isoStr);
  } else {
    date = dateInput;
  }
  
  if (isNaN(date.getTime())) {
    return String(dateInput); // Fallback to raw string if parsing fails
  }
  
  const pad = (num: number) => String(num).padStart(2, "0");
  const day = pad(date.getDate());
  const month = pad(date.getMonth() + 1);
  const year = date.getFullYear();
  
  return `${day}/${month}/${year}`;
}
