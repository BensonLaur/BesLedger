import { afterEach, expect, test, vi } from 'vitest';

const { getInfo, getPlatform, post, open } = vi.hoisted(() => ({
  getInfo: vi.fn(),
  getPlatform: vi.fn(),
  post: vi.fn(),
  open: vi.fn(),
}));
vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform, isNativePlatform: () => getPlatform() === 'android' },
  CapacitorHttp: { post },
}));
vi.mock('@capacitor/app', () => ({ App: { getInfo } }));
vi.mock('@capacitor/browser', () => ({ Browser: { open } }));

const base = 'com.bensoftware.besledger';
async function load(id: string | null, os = 'android') {
  vi.stubEnv('VITE_GITHUB_APP_ID', '123');
  vi.stubEnv('VITE_GITHUB_APP_CLIENT_ID', 'IvExample');
  vi.stubEnv('VITE_GITHUB_APP_SLUG', 'fictional');
  vi.stubEnv('VITE_AUTH_SERVICE', 'https://example.invalid');
  getPlatform.mockReturnValue(os);
  if (id === null) getInfo.mockRejectedValue(new Error('bridge unavailable'));
  else getInfo.mockResolvedValue({ id });
  const platform = await import('../src/platform');
  const auth = await import('../src/providers/github/auth');
  const { githubApp } = await import('../src/providers/github/app');
  const { GitHub } = await import('../src/providers/github/client');
  const transport = vi.fn().mockResolvedValue(new Response('{}'));
  return { ...platform, auth, githubApp, client: new GitHub('fictional', transport), transport };
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
  vi.resetModules();
});

test.each([`${base}.debug`, `${base}.unexpected`, '', null])('Dev 或未知安装身份 %s 仅本地', async (id) => {
  const { localOnly, canReadInbox, githubApp, client, transport, auth } = await load(id);
  expect(localOnly).toBe(true);
  expect(canReadInbox).toBe(false);
  expect(githubApp).toBeUndefined();
  expect(auth.authConfigured).toBe(false);
  expect(auth.installationUrl).toBe('');
  await expect(auth.startAuthorization()).rejects.toThrow();
  await expect(auth.refreshAuthorization('fictional')).rejects.toThrow();
  await expect(auth.openAuthorization('https://github.com/login/device')).rejects.toThrow();
  await expect(client.user()).rejects.toThrow('仅支持本地');
  expect(transport).not.toHaveBeenCalled();
  expect(post).not.toHaveBeenCalled();
  expect(open).not.toHaveBeenCalled();
});

test('模拟器只使用虚构身份和保留域名', async () => {
  const { githubApp, auth, canReadInbox, client, transport } = await load(`${base}.emulator`);
  expect(canReadInbox).toBe(true);
  expect(auth.authConfigured).toBe(false);
  expect(githubApp?.slug).toBe('besledger-fixture');
  await expect(auth.startAuthorization()).rejects.toThrow();
  expect(post).not.toHaveBeenCalled();
  await client.user();
  expect(transport.mock.calls[0][0]).toBe('https://besledger-fixture.invalid/user');
});

test.each(['web', 'android'])('%s 正式路径不受影响（不发出网络请求）', async (os) => {
  const { localOnly, canReadInbox, githubApp, auth, client, transport } = await load(base, os);
  expect(localOnly).toBe(false);
  expect(canReadInbox).toBe(os === 'android');
  expect(githubApp?.id).toBe(123);
  expect(auth.authConfigured).toBe(true);
  await client.user();
  expect(transport.mock.calls[0][0]).toBe('https://api.github.com/user');
});
