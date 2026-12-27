/** Today, or the day of `moment`, in the server's time zone, as YYYY-MM-DD. */
export const today = (moment = new Date()) =>
  new Intl.DateTimeFormat('en-CA').format(moment);
