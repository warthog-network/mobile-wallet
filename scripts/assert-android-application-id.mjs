#!/usr/bin/env node
/**
 * Fail the release if the Android application id or version drifts from app.json.
 * Pass --apk <path> to also check the built package.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8')).expo;
const expectedId = app.android.package;
const expectedVersion = app.version;
const expectedCode = String(app.android.versionCode);

if (expectedId !== 'org.warthog.wallet') {
  console.error(`app.json android.package is ${expectedId}, expected org.warthog.wallet`);
  process.exit(1);
}

const gradlePath = path.join(root, 'android', 'app', 'build.gradle');
const gradle = fs.readFileSync(gradlePath, 'utf8');
if (!gradle.includes(`applicationId '${expectedId}'`)) {
  console.error(`android/app/build.gradle is missing applicationId '${expectedId}'`);
  process.exit(1);
}
if (gradle.includes('com.anonymous.warthogwallet')) {
  console.error('android/app/build.gradle still mentions com.anonymous.warthogwallet');
  process.exit(1);
}
const versionName = gradle.match(/versionName "([^"]+)"/);
const versionCode = gradle.match(/versionCode (\d+)/);
if (!versionName || versionName[1] !== expectedVersion) {
  console.error(`gradle versionName ${versionName && versionName[1]} != app.json ${expectedVersion}`);
  process.exit(1);
}
if (!versionCode || versionCode[1] !== expectedCode) {
  console.error(`gradle versionCode ${versionCode && versionCode[1]} != app.json ${expectedCode}`);
  process.exit(1);
}
console.log(`Android project is ${expectedId} ${expectedVersion} (${expectedCode})`);

const apkFlag = process.argv.indexOf('--apk');
if (apkFlag === -1) process.exit(0);
const apk = path.resolve(root, process.argv[apkFlag + 1] || '');
if (!fs.existsSync(apk)) {
  console.error(`APK not found: ${apk}`);
  process.exit(1);
}

const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || '/opt/android-sdk';
const buildTools = fs.readdirSync(path.join(sdk, 'build-tools')).sort().at(-1);
const aapt = path.join(sdk, 'build-tools', buildTools, 'aapt');
const badging = execFileSync(aapt, ['dump', 'badging', apk], { encoding: 'utf8' });
const pkg = badging.match(/package: name='([^']+)' versionCode='(\d+)' versionName='([^']+)'/);
if (!pkg) {
  console.error('aapt dump badging did not report a package');
  process.exit(1);
}
if (pkg[1] !== expectedId || pkg[2] !== expectedCode || pkg[3] !== expectedVersion) {
  console.error(`APK is ${pkg[1]} ${pkg[3]} (${pkg[2]}), expected ${expectedId} ${expectedVersion} (${expectedCode})`);
  process.exit(1);
}
console.log(`APK is ${pkg[1]} ${pkg[3]} (${pkg[2]})`);
