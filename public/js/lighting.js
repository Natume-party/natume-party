import * as THREE from '../vendor/three.module.js';

const vertexShader = `
  varying vec2 at;
  void main(){
    at=uv;
    gl_Position=vec4(position.xy,0.,1.);
  }`;

const fragmentShader = `
  uniform sampler2D image;
  uniform sampler2D depth;
  uniform mat4 undo;
  uniform float focal;
  uniform float reach;
  uniform vec3 radiance;
  uniform vec2 sun;
  varying vec2 at;
  vec3 unproject(vec2 uv) {
    vec4 p=undo*vec4(uv*2.-1.,texture2D(depth,uv).r*2.-1.,1.);
    return p.xyz/p.w;
  }
  float hash(vec2 p){
    return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));
  }
  float occlusion(vec3 point,vec3 n,vec2 stepUV) {
    vec3 ray=unproject(at+stepUV)-point;
    float r2=dot(ray,ray);
    float angle=max(0.,dot(ray,n)-0.0028)*inversesqrt(.000012+r2);
    return angle*max(0.,1.-r2/(reach*reach));
  }
  void main(){
    vec3 p=unproject(at);
    vec3 n=normalize(cross(dFdx(p),dFdy(p)));
    vec3 col=texture2D(image,at).rgb;
    float noise=hash(gl_FragCoord.xy);
    if(p.z>-24. && dot(n,n)>.01){
      float a=noise*6.283185;
      vec2 direction=vec2(cos(a),sin(a));
      float level=0.;
      float k=reach/(-p.z)*focal;
      for(int i=0;i<7;i++){
        float f=(float(i)+0.91)*0.137;
        vec2 offset=direction*k*(.04+f*f*.68)*vec2(undo[1][1]/undo[0][0],1.);
        level+=occlusion(p,n,offset)+occlusion(p,n,-offset);
        direction=mat2(-.737,.676,-.676,-.737)*direction;
      }
      col*=1.-min(level*.116,.52);
    }
    if(radiance.r>.005){
      vec2 line=sun-at;
      float l2=dot(line,line);
      float glow=0.;
      for(int i=0;i<12;i++) {
        vec2 q=at+line*((float(i)+noise)*.078);
        float dist=-unproject(clamp(q,.001,.999)).z;
        glow+=smoothstep(25.,82.,dist)*.08333;
      }
      float halo=exp(-4.31*l2)*.118;
      float shafts=glow*glow*exp(-1.22*l2)*.176;
      col+=radiance*(shafts+halo);
      col*=mix(vec3(.94,.963,1.01),vec3(1.113,1.049,.989),smoothstep(.1,.66,col.g));
    }
    float sat=dot(col,vec3(.2126,.7152,.0722));
    col=mix(vec3(sat),col,1.05);
    vec2 v=at*2.-1.;
    col*=1.044-.064*dot(v,v);
    col+=.006*(noise-.5);
    gl_FragColor=vec4(max(col,vec3(0.)),1.);
    #include <colorspace_fragment>
  }`;

export function lighting(renderer) {
  const size = new THREE.Vector2();
  const surface = new THREE.WebGLRenderTarget(1, 1, { samples: 2, colorSpace: THREE.SRGBColorSpace });
  surface.depthTexture = new THREE.DepthTexture(1, 1);
  const screen = new THREE.Scene(),
    lens = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uniforms = {
    image: { value: surface.texture },
    depth: { value: surface.depthTexture },
    undo: { value: new THREE.Matrix4() },
    sun: { value: new THREE.Vector2() },
    radiance: { value: new THREE.Color() },
    focal: { value: 1 },
    reach: { value: 0.3 },
  };
  const filter = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), filter);
  quad.frustumCulled = false;
  screen.add(quad);
  const target = new THREE.Vector3();
  return (scene, camera, low, direction, intensity) => {
    if (low) {
      renderer.render(scene, camera);
      return;
    }
    renderer.getDrawingBufferSize(size);
    surface.setSize(size.x, size.y);
    uniforms.undo.value.copy(camera.projectionMatrixInverse);
    uniforms.focal.value = camera.projectionMatrix.elements[5] * 0.5;
    uniforms.reach.value = direction ? 0.389 : 0.241;
    let visible = 0;
    if (direction && intensity > 0) {
      target.copy(direction).multiplyScalar(100).add(camera.position).project(camera);
      uniforms.sun.value.set(target.x * 0.5 + 0.5, target.y * 0.5 + 0.5);
      if (target.z < 1) {
        const edge = Math.max(Math.abs(target.x), Math.abs(target.y));
        visible = (1 - THREE.MathUtils.smoothstep(edge, 1.75, 2.843)) * intensity;
      }
    }
    uniforms.radiance.value.set(0xffd998).multiplyScalar(visible);
    renderer.setRenderTarget(surface);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(screen, lens);
  };
}
