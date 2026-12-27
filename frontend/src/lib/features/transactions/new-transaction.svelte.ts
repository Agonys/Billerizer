// The dialog for a new transaction belongs to the whole app: the sidebar and pages open it.
export const newTransaction = $state<{ isOpen: boolean; bookedOn?: string }>({ isOpen: false });

/** `bookedOn` is the date the dialog starts with, today without it. */
export function openNewTransaction(bookedOn?: string): void {
  newTransaction.bookedOn = bookedOn;
  newTransaction.isOpen = true;
}
