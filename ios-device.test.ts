// tools/ios-device.sh runs only on the owner's Mac, so what must stay true of it is
// checked here as text.
import * as fs from 'fs';
import * as path from 'path';

const script = fs
  .readFileSync(path.join(__dirname, 'tools', 'ios-device.sh'), 'utf8')
  .replace(/\r\n/gu, '\n');
const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8')) as {
  scripts: Record<string, string>;
};

const at = (text: string): number => {
  const index = script.indexOf(text);
  expect(index).toBeGreaterThan(0);
  return index;
};

describe('the script that builds the app with Xcode 27 on an iPhone', () => {
  it('is what pnpm ios:device runs', () => {
    expect(pkg.scripts['ios:device']).toBe('tools/ios-device.sh');
  });

  it('chooses Xcode 27 for itself and never changes the Mac’s default', () => {
    expect(script).toContain(
      'export DEVELOPER_DIR="${DEVELOPER_DIR:-/Applications/Xcode-27.3.app/Contents/Developer}"',
    );
    expect(script).toContain('[[ ${xcode%%.*} -ge 27 ]]');
    expect(script).not.toContain('xcode-select');
  });

  it('never starts an EAS build, which spends the account’s credits', () => {
    expect(script).not.toMatch(/\beas(?:-cli)? /u);
  });

  it('refuses to build without the Firebase credential, which is not in git', () => {
    expect(at('[[ -f GoogleService-Info.plist ]]')).toBeLessThan(
      at('git pull --ff-only'),
    );
  });

  it('generates ios/, checks scenes and Firebase in it, then builds', () => {
    const prebuild = at('npx expo prebuild --platform ios --clean');
    const firebase = at('grep -q \'FirebaseApp.configure()\' "$delegate"');
    const scenes = at('plutil -extract UIApplicationSceneManifest raw "$plist"');
    const build = at('npx expo run:ios --device --configuration Release --no-bundler');
    expect(firebase).toBeGreaterThan(prebuild);
    expect(scenes).toBeGreaterThan(prebuild);
    expect(build).toBeGreaterThan(Math.max(firebase, scenes));
  });

  it('ends by printing the SDK that built the app', () => {
    expect(
      at('xcrun vtool -show-build "$app/$name" | grep -E \'minos|sdk\''),
    ).toBeGreaterThan(at('npx expo run:ios --device'));
  });
});
