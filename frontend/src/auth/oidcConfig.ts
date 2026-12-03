import { WebStorageStateStore, type UserManagerSettings } from 'oidc-client-ts'

// API (OpenIddict) adresi. .env.development dosyasından gelir.
export const apiUrl: string = import.meta.env.VITE_API_URL

// oidc-client-ts ayarları. Kütüphane bu ayarlarla:
// - /.well-known/openid-configuration adresinden sunucunun endpoint'lerini öğrenir,
// - PKCE (code_verifier / code_challenge) ve state üretir,
// - kullanıcıyı /connect/authorize'a yönlendirir, dönüşte code'u /connect/token ile token'a çevirir,
// - access token'ın süresi dolmadan refresh token ile yeniler.
export const oidcConfig: UserManagerSettings = {
  authority: apiUrl,
  client_id: 'fixtrack-spa',
  redirect_uri: `${window.location.origin}/callback`,
  post_logout_redirect_uri: `${window.location.origin}/login`,
  response_type: 'code',
  // offline_access: refresh token için. email/profile/roles: id_token'da ad, e-posta ve rol.
  scope: 'openid profile email roles offline_access',

  // Token'lar sessionStorage'da: sayfa yenilenince oturum korunur, sekme kapanınca silinir.
  userStore: new WebStorageStateStore({ store: window.sessionStorage }),

  // Access token (15 dk) bitmeden refresh token ile sessizce yenilenir.
  automaticSilentRenew: true,

  // Kullanıcı bilgisi id_token'dan okunur; ayrı bir userinfo isteği gerekmez.
  loadUserInfo: false,
}
