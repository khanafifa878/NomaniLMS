import { randomInt } from "node:crypto";

function randomCode(prefix: string): string {
  const year = String(new Date().getFullYear()).slice(-2);
  return `${prefix}-${year}-${randomInt(100000, 1000000)}`;
}

export const generateStudentCode = () => randomCode("NIS");
export const generateEmployeeCode = () => randomCode("NIT");

// Characters that are easy to confuse (0/O, 1/l/I) are left out so passwords are easy to read aloud.
const UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const LOWER = "abcdefghijkmnpqrstuvwxyz";
const DIGITS = "23456789";
const SYMBOLS = "@#%*?!";

const pick = (chars: string): string => chars.charAt(randomInt(chars.length));

export function generateTemporaryPassword(length = 14): string {
  const chars = [pick(UPPER), pick(LOWER), pick(DIGITS), pick(SYMBOLS)];
  while (chars.length < length) {
    chars.push(pick(UPPER + LOWER + DIGITS + SYMBOLS));
  }
  // Shuffle so the guaranteed characters are not always at the start.
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    const tmp = chars[i] as string;
    chars[i] = chars[j] as string;
    chars[j] = tmp;
  }
  return chars.join("");
}
export const generateBatchCode = () => randomCode("BAT");
