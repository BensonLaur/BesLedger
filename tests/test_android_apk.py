import unittest

from scripts.verify_android_apk import check_manifest


DEV = '''<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.bensoftware.besledger.debug" android:versionName="0.1.5-dev">
    <application android:debuggable="true" android:allowBackup="false">
        <activity android:name="com.bensoftware.besledger.MainActivity" />
        <provider android:authorities="com.bensoftware.besledger.debug.fileprovider" />
    </application>
</manifest>'''


class ApkChecks(unittest.TestCase):
    def test_dev(self):
        check_manifest(DEV, 'debug')

    def test_invalid_identity(self):
        for old, new in [('.debug"', '"'), ('-dev', ''), ('.debug.fileprovider', '.fileprovider'),
                         ('MainActivity', 'Other'), ('"false"', '"true"'), ('"true"', '"false"'),
                         ('application', 'other'), ('<manifest ', '<manifest android:sharedUserId="shared" ')]:
            with self.subTest(old=old), self.assertRaises(ValueError):
                check_manifest(DEV.replace(old, new), 'debug')

    def test_forbidden_permissions(self):
        for tag in ('uses-permission', 'uses-permission-sdk-23'):
            for permission in ('INTERNET', 'READ_SMS'):
                xml = DEV.replace('</manifest>', f'<{tag} android:name="android.permission.{permission}"/></manifest>')
                with self.subTest(tag=tag, permission=permission), self.assertRaises(ValueError):
                    check_manifest(xml, 'debug')

    def test_emulator_not_distributable(self):
        xml = DEV.replace('.debug', '.emulator').replace('-dev', '-emulator')
        with self.assertRaises(ValueError):
            check_manifest(xml, 'emulator')
        xml = xml.replace('</manifest>', '<uses-permission android:name="android.permission.READ_SMS"/></manifest>')
        check_manifest(xml, 'emulator')
        with self.assertRaises(ValueError):
            check_manifest(xml, 'debug')
