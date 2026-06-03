export interface AuthState {
  isAuthenticated: boolean;
  user: {
    email: string;
    name?: string;
    photoUrl?: string;
  } | null;
}
