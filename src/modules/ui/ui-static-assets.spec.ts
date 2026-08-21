import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { TEST_CONFIG } from '../../../test/config/test.config';
import { REQUIRED_UI_ELEMENT_IDS } from './types/ui-static.constants';

describe('UI static assets', () => {
  const html = readFileSync(join(process.cwd(), 'public', 'index.html'), 'utf8');

  it.each(REQUIRED_UI_ELEMENT_IDS)('contains the required #%s element', (id) => {
    expect(html).toContain(`id="${id}"`);
  });

  it('does not hardcode the default program ID in the static HTML', () => {
    expect(html).not.toContain(TEST_CONFIG.programId);
  });
});
