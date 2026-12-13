# Office credits

- Crew characters and animations: Quaternius, "Ultimate Animated Character Pack" (Business Man, Casual Character, Animated Woman x2, Hoodie Character, Punk x2), CC0 1.0 public domain, quaternius.com, mirrored on poly.pizza. Merged into one mesh each, recoloured per role, meshopt-compressed for the web. Only the web GLBs in /office/models/ are committed; no source files.
- Sitting, typing and gesture poses are layered on in code (people.js).
- 3D building, furniture and props (pool table, foosball, bean bag, fans, lamps) are built procedurally in code (three.js primitives).
- Textures (carpet, ceiling tiles, wood planks, fabric, acoustic foam, posters, screens) are generated at runtime on canvas. No downloaded images besides the station's own logos in /assets/.
- three.js r171 (MIT) is the site's existing copy in /js/vendor/three-r171/. BufferGeometryUtils.js, GLTFLoader.js, SkeletonUtils.js and meshopt_decoder.module.js in /office/vendor/ are from three.js r171 (MIT, Copyright 2010-2024 three.js authors; meshoptimizer decoder MIT, Arseny Kapoulkine).
- Layout and dashboard style were inspired by Agent Office 3D (MIT, github.com/GENERAL009/Agent-Office). No code or assets were copied from it.
- The characters, names and jokes are an original parody tribute to workplace sitcoms. No show lines, logos or likenesses are used.
