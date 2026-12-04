export interface User {
  login: string;
  role: string;
}

export interface TokenResponse {
  accessToken: string;
  user?: User;
}