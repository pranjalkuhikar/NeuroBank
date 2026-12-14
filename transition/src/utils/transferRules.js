export const parsePositiveAmount = (value) => {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 ? amount : null;
};

export const calculateLedgerBalance = (entries = []) =>
  entries.reduce(
    (balance, entry) =>
      entry.type === "credit" ? balance + Number(entry.amount) : balance - Number(entry.amount),
    0,
  );

export const isSameTransferRequest = (existing, request) =>
  String(existing.fromAccount) === String(request.fromAccount) &&
  String(existing.toAccount) === String(request.toAccount) &&
  Number(existing.amount) === Number(request.amount);
