// Backend kullanıcı kimliğini token'dan okur (Claims.Subject).
// Mock'ta bunu taklit etmek için giriş yapan kullanıcının id'sini burada tutuyoruz.
let currentUserId: string | null = null

export function setMockCurrentUser(userId: string | null) {
  currentUserId = userId
}

export function getMockCurrentUser(): string | null {
  return currentUserId
}
