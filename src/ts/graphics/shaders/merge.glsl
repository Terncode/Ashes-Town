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

#if defined DRUNK || defined ROTATING 
	uniform float time;
#endif

#ifdef ROTATING 
	uniform float rotating;
	vec3 hueShift(vec3 color, float hue) {
    	const vec3 k = vec3(0.57735, 0.0, 0.57735);
    	float cosAngle = cos(hue);
    	return vec3(color * cosAngle + cross(k, color) * sin(hue) + k * dot(k, color) * (1.0 - cosAngle));
	}
#endif

#ifdef DRUNK
	uniform float intensity;             //Default is idk like 0.01
	uniform float frequency;             //Default is 20.0
	uniform float speed;                 //Default speed is 1.0.
#endif

#ifdef VIGNETTE
	uniform float vignette;
#endif

void main() {
	vec4 final;
	#ifdef DRUNK
	   vec2 uv = textureCoord.xy;
       float wobble = cos((uv.x + time * 0.5) * frequency) * intensity * (sin(uv.y * frequency + time * speed));

    	//Create a position vector
    	vec2 p = vec2(uv.x-wobble, uv.y - wobble * 1.538);
    	vec3 color1 = texture2D(sampler1, p).rgb;
    	vec3 color2 = texture2D(sampler2, p).rgb;
    	final = vec4(color1 * color2, 1.0);
	#else
	 	vec3 color1 = texture2D(sampler1, textureCoord).rgb;
    	vec3 color2 = texture2D(sampler2, textureCoord).rgb;
		final = vec4(color1 * color2, 1.0);
	#endif

	#ifdef ROTATING 
		final = vec4(hueShift(final.rgb, rotating * (time * 0.25)), 1.0);
	#endif

	#ifdef VIGNETTE
		float d = length(textureCoord - vec2(0.5,0.5));
		final = final * 1.0 - d * vignette * 0.5;
 		final = vec4(final.xyz, 1.0);
	#endif

	gl_FragColor = final;
}
