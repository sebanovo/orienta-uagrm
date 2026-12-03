export interface Credenciales {
  email: string;
  password: string;
  remember: boolean;
}

export interface ErroresLogin {
  email?: string;
  password?: string;
}
