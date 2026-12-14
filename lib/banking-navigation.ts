export const bankingGroups = [
  { name: "Investments", pages: ["Mutual Fund", "Demat & Securities", "NPS", "PPF"] },
  { name: "Loans", pages: ["Personal Loan", "Loan Against Mutual Fund", "Car Loan", "Home Loan"] },
  { name: "Deposits", pages: ["Fixed Deposit", "Recurring Deposit", "Annuity Deposit", "Auto Sweep"] },
  { name: "Insurance", pages: ["Life", "Health", "Accident", "Motor"] },
  { name: "Cards", pages: ["Credit Cards", "Debit Cards", "Forex Cards", "Prepaid Cards"] },
  { name: "Services", pages: ["Account Related", "Tax Related", "Cheque Services", "e-Secure Lock"] },
];

export const transactionGroup = {
  name: "Transaction and Manage",
  pages: ["Send to Account", "Send to Mobile Number", "Send to Self Accounts", "Send to MMID", "Send Money Abroad", "Beneficiary Management", "Payment Requests", "View Scheduled Payments"],
};

export const bankingSlug = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
