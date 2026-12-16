"""Validate the signed APK itself before allowing CI to install or upload it."""
import argparse
import os
from pathlib import Path
import shutil
import subprocess
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
BASE = 'com.bensoftware.besledger'
ANDROID = '{http://schemas.android.com/apk/res/android}'
VARIANTS = {'debug': ('-dev', 'Bes记账 Dev'), 'emulator': ('-emulator', 'Bes记账 模拟器专用')}


def check_manifest(xml, variant):
    suffix, _ = VARIANTS[variant]
    package = BASE + '.' + variant
    root = ET.fromstring(xml)
    if root.tag != 'manifest' or root.get('package') != package or ANDROID + 'sharedUserId' in root.attrib:
        raise ValueError('APK 包名或共享身份错误')
    if not root.get(ANDROID + 'versionName', '').endswith(suffix):
        raise ValueError('测试版本后缀错误')
    app = root.find('application')
    if app is None or app.get(ANDROID + 'debuggable') != 'true' or app.get(ANDROID + 'allowBackup') != 'false':
        raise ValueError('调试标记或备份策略错误')
    if not any(a.get(ANDROID + 'name') == BASE + '.MainActivity' for a in app.findall('activity')):
        raise ValueError('缺少原命名空间的 MainActivity')
    authorities = {p.get(ANDROID + 'authorities') for p in app.findall('provider')}
    if package + '.fileprovider' not in authorities or BASE + '.fileprovider' in authorities:
        raise ValueError('FileProvider 未隔离')
    permissions = {p.get(ANDROID + 'name') for p in root if p.tag.startswith('uses-permission')}
    if variant == 'debug' and permissions.intersection({'android.permission.READ_SMS', 'android.permission.INTERNET'}):
        raise ValueError('Dev 不得声明短信读取或联网权限')
    if variant == 'emulator' and 'android.permission.READ_SMS' not in permissions:
        raise ValueError('模拟器测试包缺少合成短信测试权限')


def verify(variant):
    apk = ROOT / f'android/app/build/outputs/apk/{variant}/app-{variant}.apk'
    sdk = Path(os.environ['ANDROID_HOME'])
    tools = sdk / 'build-tools/36.0.0'
    analyzer = shutil.which('apkanalyzer') or sdk / 'cmdline-tools/latest/bin/apkanalyzer'
    subprocess.run([tools / 'apksigner', 'verify', apk], check=True)
    xml = subprocess.check_output([analyzer, 'manifest', 'print', apk])
    check_manifest(xml, variant)
    # 合并清单中的名称是资源引用，另核对实际解析的默认桌面名称。
    badging = subprocess.check_output([tools / 'aapt', 'dump', 'badging', apk], encoding='utf-8')
    if f"application-label:'{VARIANTS[variant][1]}'" not in badging.splitlines():
        raise ValueError('测试包名称错误')
    print(apk)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('variant', choices=VARIANTS)
    verify(parser.parse_args().variant)
