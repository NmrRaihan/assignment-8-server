// "2026-12-07" in Dhaka time, the same shape we store in event.date
export const todayInDhaka = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date());