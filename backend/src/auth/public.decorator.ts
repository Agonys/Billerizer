import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC = 'isPublic';

/** Opens an endpoint to requests without a session. Only sign-in needs this. */
export const Public = () => SetMetadata(IS_PUBLIC, true);
