// Camera-space contact shading for the gaps below cornices, steps, foliage
// and street furniture. The city-wide sky probes handle larger distances.
// Reuse one resolved scene depth buffer, including the active detail meshes.
const fullscreen = `
  void main() {
    gl_Position = vec4(position.xy, 0., 1.);
  }`;

const reconstruction = `
  uniform highp sampler2D depthMap;
  uniform sampler2D colourMap;
  uniform vec2 frustum;
  uniform vec2 tap;
  uniform vec2 clip;
  uniform vec2 texel;
  uniform float stride;
  // At half resolution a normalized quad samples exactly between four
  // nearest-filtered depth texels. Pick the same pixel centre in both
  // passes so rounding cannot turn a flat slope into striped normals.
  vec2 accessDepthUV(vec2 cell) {
    return (cell * stride + .5) * texel;
  }
  float viewDepth(vec2 uv) {
    float d = texture2D(depthMap, uv).x;
    return clip.x * clip.y / (clip.y - d * (clip.y - clip.x));
  }
  vec3 positionAt(vec2 uv) {
    // Reconstruct the clamped edge position, not an offscreen position
    // with the last visible pixel's depth.
    uv = clamp(uv, .5 * texel, 1. - .5 * texel);
    return vec3((uv * 2. - 1.) * frustum, -1.) * viewDepth(uv);
  }`;

const estimate = reconstruction + `
  vec3 tangentAt(vec3 p, vec2 centre, vec2 offset) {
    vec3 left = p - positionAt(centre - offset);
    vec3 right = positionAt(centre + offset) - p;
    return abs(left.z) < abs(right.z) ? left : right;
  }

  void main() {
    vec2 centre = accessDepthUV(floor(gl_FragCoord.xy));
    vec3 p = positionAt(centre);
    // Store highlights in the spare channels for a broad, low-energy halo
    // on sunlit stone, bright glass, lanterns and openings in the canopy.
    vec3 rgb = texture2D(colourMap, gl_FragCoord.xy * tap).rgb;
    vec3 bright = rgb * smoothstep(.54, .94, dot(rgb, vec3(.36,.52,.12)));
    if (-p.z > 360.) { gl_FragColor = vec4(1.,bright); return; }
    vec3 dx = tangentAt(p, centre, vec2(texel.x, 0.));
    vec3 dy = tangentAt(p, centre, vec2(0., texel.y));
    vec3 n = cross(dx, dy);
    n /= max(length(n), 1.e-10);

    // Spiral samples cover a small physical radius at eye level. Widen that
    // radius from the air so roofs still cast contact shade on their setbacks.
    float pixelMetres = -2. * p.z * frustum.y * texel.y;
    float radius = clamp(-p.z * .062, .48, 6.);
    float reach = clamp(radius / pixelMetres, 3., 42.);
    float phase = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711,.00584)))) * 6.283185;
    vec2 direction = vec2(cos(phase), sin(phase));
    float obscured = 0.;
    for (int i = 0; i < 12; ++i) {
      float fraction = (float(i) + .5) / 12.;
      vec2 sampleUV = centre + texel * floor(direction * (1. + reach * fraction * fraction) + .5);
      vec3 delta = positionAt(sampleUV) - p;
      float d2 = max(dot(delta, delta), .000001);
      float facing = max(0., dot(n, delta) * inversesqrt(d2) - .085);
      obscured += facing * max(0., 1. - d2 / (radius * radius));
      direction = mat2(-.73737, .67549, -.67549, -.73737) * direction;
    }
    float amount = (1. - smoothstep(155., 360., -p.z)) * min(.52, obscured * .195);
    gl_FragColor = vec4(1. - amount, bright);
  }`;

const composite = reconstruction + `
  uniform sampler2D accessMap;
  uniform bool useAccess;
  void main() {
    vec2 screenUV = gl_FragCoord.xy * texel;
    vec3 colour = texture2D(colourMap, screenUV).rgb;
    float distanceToEye = viewDepth(screenUV);
    if (useAccess && distanceToEye < 360.) {
      // Hold depth silhouettes on porch columns and the fine gaps in railings.
      float weightSum = .03, lightSum = .03;
      vec2 origin = floor(gl_FragCoord.xy / stride);
      for (int j = -1; j <= 1; ++j) {
        for (int i = -1; i <= 1; ++i) {
          vec2 cell = origin + vec2(i, j);
          vec2 uv = accessDepthUV(cell);
          float dz = (viewDepth(uv) - distanceToEye) / (.012 + .008 * distanceToEye);
          vec2 dp = (uv-screenUV)/tap;
          float weight = 1. / (1. + dz * dz + .62 * dot(dp,dp));
          lightSum += weight * textureLod(accessMap, (cell + .5) * tap, 0.).r;
          weightSum += weight;
        }
      }
      colour *= lightSum / weightSum;
    }
    // A mild toe and shoulder keep detail in red brick, painted trim and
    // dark foliage. Do this in linear light before the canvas transfer.
    float luma=dot(colour,vec3(.2126,.7152,.0722));
    float gain=.83+.38*smoothstep(.018,.28,luma)-.25*smoothstep(.37,.96,luma);
    colour=colour*gain+vec3(.0015,.0025,.005)*(1.-smoothstep(.02,.30,luma));
    if (useAccess) {
      vec3 glow=textureLod(accessMap,screenUV,2.4).gba*.061
             +textureLod(accessMap,screenUV,4.6).gba*.046;
      colour+=glow*(1.-colour);
    }
    gl_FragColor = vec4(colour, 1.);
    #include <colorspace_fragment>
  }`;

export function contactLighting(T, renderer, compact) {
  const gl = renderer.getContext();
  const direct = (scene, camera) => renderer.render(scene, camera);
  if (compact || renderer.capabilities.maxSamples < 2) return direct;
  // Use the same sample count for the encoded colour and the depth attachment.
  const supported = format => gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES);
  const depthSamples = supported(gl.DEPTH_COMPONENT24);
  const samples = supported(gl.SRGB8_ALPHA8)?.find(n => n <= 4 && depthSamples?.includes(n));
  if (!samples) return direct;

  const capture = new T.WebGLRenderTarget(1, 1, {
    samples, colorSpace:T.SRGBColorSpace,
    depthTexture:new T.DepthTexture(1, 1, T.UnsignedIntType)
  });
  const access = new T.WebGLRenderTarget(1, 1, {
    depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter
  });
  const uniforms = {
    depthMap:{value:capture.depthTexture}, colourMap:{value:capture.texture}, accessMap:{value:access.texture},
    useAccess:{value:true},
    texel:{value:new T.Vector2()}, tap:{value:new T.Vector2()}, stride:{value:1},
    frustum:{value:new T.Vector2()}, clip:{value:new T.Vector2()}
  };
  const screen = new T.OrthographicCamera(-1,1,1,-1,0,1);
  const material = fragmentShader => new T.ShaderMaterial({
    uniforms, fragmentShader, vertexShader:fullscreen, depthWrite:false, depthTest:false
  });
  const sample = material(estimate), combine = material(composite);
  const quad = new T.Mesh(new T.PlaneGeometry(2,2), sample);
  quad.frustumCulled = false;
  const size = new T.Vector2();
  let available = true;

  return function render(scene, camera, fast) {
    const {x:w,y:h} = renderer.getDrawingBufferSize(size);
    // Keep auxiliary memory bounded on 4K and high pixel density screens.
    if (!available || w*h > 4200000 || w < 2 || h < 2) return direct(scene,camera);
    if (capture.width !== w || capture.height !== h) {
      capture.setSize(w,h);
      const step = w*h > 1250000 ? 2 : 1;
      access.setSize(Math.ceil(w/step),Math.ceil(h/step));
      uniforms.stride.value=step;
      uniforms.tap.value.set(1/access.width,1/access.height);
      uniforms.texel.value.set(1/w,1/h);
      for (const target of [capture,access]) {
        renderer.setRenderTarget(target);
        available = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
        if (!available) {
          renderer.setRenderTarget(null);
          capture.dispose();
          access.dispose();
          return direct(scene,camera);
        }
      }
    }
    const matrix = camera.projectionMatrix.elements;
    uniforms.frustum.value.set(1/matrix[0],1/matrix[5]);
    uniforms.clip.value.set(camera.near,camera.far);
    renderer.setRenderTarget(capture);
    renderer.render(scene,camera);
    // Stay in the same output colour space during adaptive resolution
    // changes so moving never recompiles every material in the city.
    uniforms.useAccess.value=!fast;
    if (!fast) {
      renderer.setRenderTarget(access);
      quad.material = sample;
      renderer.render(quad,screen);
    }
    renderer.setRenderTarget(null);
    quad.material = combine;
    renderer.render(quad,screen);
  };
}
