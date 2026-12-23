---
applyTo: "**/ascii/**,**/*.glsl,**/*.frag,**/*.vert"
---
# ASCII effect guidelines
- Two implementations: (1) Canvas 2D fallback: sample brightness from an offscreen
  canvas and draw characters with fillText; (2) WebGL post-processing shader that
  maps cell luminance to a glyph atlas.
- Character ramp, dark to light: " .:-=+*#%@". Make cell size, ramp and color uniforms/params.
- Output color is always #B7F076 on black; vary brightness by alpha/intensity only.
- Mouse interaction: pass pointer position as a uniform and distort/brighten nearby cells.
- Always provide dispose() and resize handling. Throttle resize.
- Comment every shader uniform with its purpose and units.