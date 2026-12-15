import { randomInt } from "node:crypto";

function generateAccountNumber() {
  const bankCode = "9876";
  const random = randomInt(10000000, 100000000);
  return bankCode + random;
}

export default generateAccountNumber;
