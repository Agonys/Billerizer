export class SignInResponse {
  /** Google's sign-in page: send the browser there. */
  url: string;
}

export class MeResponse {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
}
