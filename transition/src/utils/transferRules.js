export const roundCurrency = (value) =>
  Math.round((Number(value) + Number.EPSILON) * 100) / 100;

export const parsePositiveAmount = (value) => {
  if (value === null || value === undefined || String(value).trim() === "") {
    return null;
  }
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) {
    return null;
  }
  const scaled = amount * 100;
  if (Math.abs(scaled - Math.round(scaled)) > 1e-8) {
    return null;
  }
  return roundCurrency(amount);
};

export const calculateLedgerBalance = (entries = []) =>
  roundCurrency(
    entries.reduce(
      (balance, entry) =>
        entry.type === "credit"
          ? balance + Number(entry.amount)
          : balance - Number(entry.amount),
      0,
    ),
  );

export const isValidPinFormat = (pin) => /^\d{4}$/.test(String(pin ?? "").trim());

export const verifyUserTransactionPin = async ({
  pin,
  token,
  authServiceUrl = "http://localhost:3001",
  fetchImpl = fetch,
}) => {
  const normalizedPin = String(pin ?? "").trim();
  if (!isValidPinFormat(normalizedPin)) {
    return {
      ok: false,
      status: 400,
      code: "PIN_REQUIRED",
      message: "Valid 4-digit transaction PIN is required",
    };
  }

  if (!token) {
    return {
      ok: false,
      status: 401,
      code: "UNAUTHORIZED",
      message: "Authentication token is required to verify PIN",
    };
  }

  try {
    const response = await fetchImpl(`${authServiceUrl}/api/auth/pin/verify`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ pin: normalizedPin }),
      signal: AbortSignal.timeout(5000),
    });

    const data = await response.json().catch(() => ({}));
    if (response.ok && data?.valid) {
      return { ok: true };
    }

    return {
      ok: false,
      status: response.status >= 400 && response.status < 500 ? response.status : 503,
      code: data?.code || "PIN_VERIFICATION_FAILED",
      message: data?.message || "Unable to verify transaction PIN",
    };
  } catch (error) {
    console.error("PIN verification request failed:", error?.message || error);
    return {
      ok: false,
      status: 503,
      code: "PIN_SERVICE_UNAVAILABLE",
      message: "Transaction PIN service is temporarily unavailable",
    };
  }
};
