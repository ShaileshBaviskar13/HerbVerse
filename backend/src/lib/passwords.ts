import argon2 from 'argon2'

const options = { type: argon2.argon2id }

export function hashPassword(password: string) {
  return argon2.hash(password, options)
}

export function verifyPassword(hash: string, password: string) {
  return argon2.verify(hash, password)
}

let dummyHash: string | null = null

export async function dummyPasswordHash() {
  if (!dummyHash) dummyHash = await hashPassword('not-a-real-user-password')
  return dummyHash
}
