/** Today in the server's time zone, as YYYY-MM-DD. */
export const today = () => new Intl.DateTimeFormat('en-CA').format(new Date());
