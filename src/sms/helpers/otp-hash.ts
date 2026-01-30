import * as argon2 from 'argon2';
export async function hashOtp(otp: string): Promise<string> {
  return argon2.hash(otp, {
    type: argon2.argon2id,
    timeCost: 2,
    memoryCost: 2 ** 15, //that is 30 mb
    parallelism: 1,
  });
}

export async function verifyOtpHash(
  hash: string,
  otp: string,
): Promise<Boolean> {
  try {
    return await argon2.verify(hash, otp);
  } catch {
    return false;
  }
}
