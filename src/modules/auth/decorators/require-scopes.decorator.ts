import { SetMetadata } from '@nestjs/common';

import { REQUIRED_SCOPES_METADATA_KEY } from '@/modules/auth/types/auth.constants';
import type { CapacityScope } from '@/modules/auth/types/auth.types';

export const RequireScopes = (...scopes: CapacityScope[]): ReturnType<typeof SetMetadata> =>
  SetMetadata(REQUIRED_SCOPES_METADATA_KEY, scopes);
