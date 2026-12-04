import { hashPassword, verifyPassword } from "../lib/password";
import { generateRefreshToken, hashToken, signAccessToken, verifyAccessToken } from "../lib/tokens";

async function main() {
  const hash = await hashPassword("Sample#Pass123");
  console.log("hash uses argon2id:", hash.startsWith("$argon2id$"));
  console.log("correct password accepted:", await verifyPassword(hash, "Sample#Pass123"));
  console.log("wrong password rejected:", !(await verifyPassword(hash, "wrong-password")));

  const token = signAccessToken({ sub: "00000000-0000-0000-0000-000000000000", role: "ADMIN" });
  const payload = verifyAccessToken(token);
  console.log("access token round trip:", payload.role === "ADMIN");

  const refresh = generateRefreshToken();
  console.log("refresh token hash matches:", hashToken(refresh.token) === refresh.tokenHash);
}

main().catch((error) => {
  console.error("Auth check failed:", error);
  process.exitCode = 1;
});
