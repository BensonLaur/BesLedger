// 模拟器脚本只操作开发版；安装包名有后缀，Activity 仍在原 Java 命名空间。
export const pkg = 'com.bensoftware.besledger.debug';
export const mainComponent = `${pkg}/com.bensoftware.besledger.MainActivity`;

// 需要虚构云端或合成短信的测试不得清理、写入普通 Dev 包。
export const emulatorPkg = 'com.bensoftware.besledger.emulator';
export const emulatorComponent = `${emulatorPkg}/com.bensoftware.besledger.MainActivity`;
export const fixtureApp = { id: 7, clientId: 'IvFixtureOnly', slug: 'besledger-fixture' };
