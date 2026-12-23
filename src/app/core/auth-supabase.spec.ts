import { HttpErrorResponse } from '@angular/common/http';
import { isUnreachable } from './auth-supabase';

const failure = (status: number) => new HttpErrorResponse({ status, url: '/api/me' });

describe('isUnreachable', () => {
  it('trusts only the server refusing the person', () => {
    expect(isUnreachable(failure(401))).toBe(false);
    expect(isUnreachable(failure(403))).toBe(false);
  });

  it('never blames the password when the server is down', () => {
    for (const status of [0, 500, 502, 503]) expect(isUnreachable(failure(status))).toBe(true);
  });

  it('never blames the password when a web page answers instead of the server', () => {
    // 200/304 with index.html: Angular fails to read it as data.
    for (const status of [200, 304, 404, 405]) expect(isUnreachable(failure(status))).toBe(true);
  });
});
