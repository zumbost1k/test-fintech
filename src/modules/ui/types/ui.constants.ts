import {
  CAPACITY_READ_SCOPE,
  CAPACITY_WRITE_SCOPE,
} from '@/modules/auth/types/auth.constants';

export const LOCAL_UI_SESSION_SCOPES = [
  CAPACITY_READ_SCOPE,
  CAPACITY_WRITE_SCOPE,
] as const;
export const LOCAL_UI_SESSION_SUBJECT = 'local-ui-operator';
export const LOCAL_UI_SESSION_TTL_SECONDS = 8 * 60 * 60;
