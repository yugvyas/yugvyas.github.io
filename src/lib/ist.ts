// India Standard Time, as shown in the status strip ("Vadodara · 14:05 IST").
const istFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** 24-hour "HH:MM" in Asia/Kolkata. Also a valid HTML `<time datetime>` value. */
export function formatIST(date: Date): string {
  return istFormat.format(date);
}

const istDateFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

/** The India date as "18 Dec 2026". */
export function formatISTDate(date: Date): string {
  return istDateFormat.format(date);
}
