import { IsTrimmedString } from '../common/validation.js';

export const MAX_DISPLAY_NAME_LENGTH = 40;

// Only the name can be changed: email, avatar and Google ID come from Google.
export class UpdateMeDto {
  @IsTrimmedString(1, MAX_DISPLAY_NAME_LENGTH)
  displayName: string;
}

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
