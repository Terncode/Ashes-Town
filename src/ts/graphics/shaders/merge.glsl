// VERTEX

attribute vec2 position;
attribute vec2 texcoords;

uniform mat4 transform;
uniform vec2 textureSize;

varying vec2 textureCoord;

void main() {
	textureCoord = texcoords / textureSize;
	gl_Position = transform * vec4(position, 0, 1);
}

// FRAGMENT

precision mediump float;

uniform sampler2D sampler1;
uniform sampler2D sampler2;

varying vec2 textureCoord;


#ifdef ROTATING 
	uniform float rTime;
	uniform float rotating;
	vec3 hueShift(vec3 color, float hue) {
    	const vec3 k = vec3(0.57735, 0.0, 0.57735);
    	float cosAngle = cos(hue);
    	return vec3(color * cosAngle + cross(k, color) * sin(hue) + k * dot(k, color) * (1.0 - cosAngle));
	}
#endif

#ifdef DRUNK
	#define PI 3.141592653
	uniform float dTime;
	uniform float intensity;
	uniform float frequency;
	uniform float speed;
#endif

#ifdef VIGNETTE
	uniform float vignette;
#endif

const float SAMPLES = 24.; 


// 2x1 hash. Used to jitter the samples.
float hash( vec2 p ){ return fract(sin(dot(p, vec2(41, 289)))*45758.5453); }




void main() {
	vec4 final;
	#ifdef DRUNK
		vec2 uv = textureCoord.xy;
		
    	float t = dTime * speed;
    	float wobble = cos(uv.x * frequency * 2.0 + t) * intensity * sin(uv.y * frequency + t);
		vec2 p = vec2(uv.x - wobble, uv.y - wobble * -1.5);
		
    	vec3 color1 = texture2D(sampler1, p).rgb;
    	vec3 color2 = texture2D(sampler2, p).rgb;
    	final = vec4(color1 * color2, 1.0);
	#else
	 	vec3 color1 = texture2D(sampler1, textureCoord).rgb;
    	vec3 color2 = texture2D(sampler2, textureCoord).rgb;
		final = vec4(color1 * color2, 1.0);
	#endif

	#ifdef ROTATING 
		final = vec4(hueShift(final.rgb, rotating * (rTime * 0.25)), 1.0);
	#endif

	#ifdef VIGNETTE
		float d = length(textureCoord - vec2(0.5,0.5));
		final = final * 1.0 - d * vignette * 0.5;
 		final = vec4(final.xyz, 1.0);
	#endif

	gl_FragColor = final;
}
