export const DECIMAL_STRING_PATTERN = /^\d+(?:\.\d+)?$/;
export const NON_NEGATIVE_INTEGER_STRING_PATTERN = /^\d+$/;
export const SAFE_IDENTIFIER_PATTERN = /^[A-Za-z0-9._:-]{8,128}$/;
export const UUID_STRING_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
