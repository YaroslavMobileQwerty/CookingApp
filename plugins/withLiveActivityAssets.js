const plist = require('@expo/plist').default;
const { withDangerousMod, withXcodeProject } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

// F9 · «Live Activity iOS» draws the app's own process icons and writes in its own fonts
// (the F9 mock-up). The Live Activity runs in the widget target that expo-widgets makes, apart
// from the app: it sees neither the app's SVG drawings nor the fonts expo-font loads. This
// plugin puts both into that target:
//   - the fonts, listed in the target's `UIAppFonts`;
//   - the icons from `icons` (made by scripts/live-activity/build-icons.mjs) as an asset
//     catalog of vector template images, which the layout tints.
//
// It must stand BEFORE 'expo-widgets' in app.config.ts: mods run in reverse order, and these
// need the target expo-widgets creates.

const TARGET = 'ExpoWidgetsTarget';
const CATALOG = 'LiveActivity.xcassets';
const CATALOG_INFO = { author: 'xcode', version: 1 };

const json = value => `${JSON.stringify(value, null, 2)}\n`;

const withTargetFiles = (config, { fonts, icons }) =>
  withDangerousMod(config, [
    'ios',
    result => {
      const { projectRoot, platformProjectRoot } = result.modRequest;
      const target = path.join(platformProjectRoot, TARGET);
      if (!fs.existsSync(target)) {
        throw new Error(
          `withLiveActivityAssets: ios/${TARGET} is missing. List this plugin before 'expo-widgets'.`,
        );
      }

      fonts.forEach(font =>
        fs.copyFileSync(path.resolve(projectRoot, font), path.join(target, path.basename(font))),
      );

      const catalog = path.join(target, CATALOG);
      fs.rmSync(catalog, { recursive: true, force: true });
      fs.mkdirSync(catalog, { recursive: true });
      fs.writeFileSync(path.join(catalog, 'Contents.json'), json({ info: CATALOG_INFO }));
      const source = path.resolve(projectRoot, icons);
      fs.readdirSync(source)
        .filter(file => file.endsWith('.svg'))
        .forEach(file => {
          const set = path.join(catalog, `${path.basename(file, '.svg')}.imageset`);
          fs.mkdirSync(set);
          fs.copyFileSync(path.join(source, file), path.join(set, file));
          fs.writeFileSync(
            path.join(set, 'Contents.json'),
            json({
              images: [{ filename: file, idiom: 'universal' }],
              info: CATALOG_INFO,
              properties: {
                'preserves-vector-representation': true,
                'template-rendering-intent': 'template',
              },
            }),
          );
        });

      const infoPath = path.join(target, 'Info.plist');
      const info = plist.parse(fs.readFileSync(infoPath, 'utf8'));
      info.UIAppFonts = fonts.map(font => path.basename(font));
      fs.writeFileSync(infoPath, plist.build(info));
      return result;
    },
  ]);

const withTargetResources = (config, { fonts }) =>
  withXcodeProject(config, result => {
    const project = result.modResults;
    const targetKey = project.findTargetKey(TARGET);
    const groupKey = project.findPBXGroupKey({ name: TARGET });
    if (!targetKey || !groupKey) {
      throw new Error(
        `withLiveActivityAssets: the ${TARGET} target is missing. List this plugin before 'expo-widgets'.`,
      );
    }
    // The widget target's own Resources phase. `pbxResourcesBuildPhaseObj(target)` cannot be
    // asked: for a target without one it answers with the app's phase.
    const phases = project.hash.project.objects.PBXResourcesBuildPhase ?? {};
    const targetPhases = project.pbxNativeTargetSection()[targetKey].buildPhases;
    let phase = targetPhases.map(entry => phases[entry.value]).find(Boolean);
    if (!phase) {
      project.addBuildPhase([], 'PBXResourcesBuildPhase', 'Resources', targetKey);
      phase = project.hash.project.objects.PBXResourcesBuildPhase[targetPhases.at(-1).value];
    }
    const group = project.getPBXGroupByKey(groupKey);
    const fileReferences = project.pbxFileReferenceSection();
    const buildFiles = project.pbxBuildFileSection();

    const addResource = (name, lastKnownFileType) => {
      const inPhase = `${name} in Resources`;
      // A second prebuild over the same project: the file is already there.
      if (phase.files.some(file => file.comment === inPhase)) return;
      let fileRef = group.children.find(child => child.comment === name)?.value;
      if (!fileRef) {
        fileRef = project.generateUuid();
        fileReferences[fileRef] = {
          isa: 'PBXFileReference',
          lastKnownFileType,
          name,
          path: name,
          sourceTree: '"<group>"',
        };
        fileReferences[`${fileRef}_comment`] = name;
        group.children.push({ value: fileRef, comment: name });
      }
      const buildFile = project.generateUuid();
      buildFiles[buildFile] = { isa: 'PBXBuildFile', fileRef, fileRef_comment: name };
      buildFiles[`${buildFile}_comment`] = inPhase;
      phase.files.push({ value: buildFile, comment: inPhase });
    };

    addResource(CATALOG, 'folder.assetcatalog');
    fonts.forEach(font => addResource(path.basename(font), 'file'));
    return result;
  });

const withLiveActivityAssets = (config, props) =>
  withTargetResources(withTargetFiles(config, props), props);

module.exports = withLiveActivityAssets;
