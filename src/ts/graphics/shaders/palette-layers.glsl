// VERTEX

attribute vec3 position;
attribute vec4 texcoords;
attribute vec4 vertexColor;
attribute vec4 vertexColor1;

uniform mat4 transform;
uniform vec4 lighting;
uniform float textureSize;

varying vec4 textureCoord;
varying vec4 vColor;
varying vec4 vColor1;
varying vec2 vPosition;

void main() {
	textureCoord = vec4(texcoords.xy * textureSize, texcoords.zw);
	// float f = texcoords.z;
	// float fr = fract(texcoords.z);
	// textureCoord.z = fr;
	// textureCoord.w = (f - fr) / 1024.0;
	vColor = vertexColor * lighting;
	vColor1 = vertexColor1;
	bool checkTransparency = false;
	float depth = position.z;
	if (depth < 0.0) {
		depth = -depth;
	}
	else {
		if (depth > 1.0) {
			checkTransparency = true;
			depth -= 1.0;
		}
		if (vColor.a < 0.975) {
			depth = 0.0;
		}
	}
	vec4 transformed = transform * vec4(position.xy, depth, 1.0);
	gl_Position = transformed;
	vPosition = transformed.xy;
	if (!checkTransparency) {
		vPosition.x = -1000.0;
	}
}

// FRAGMENT

precision mediump float;

uniform sampler2D sampler1; // sprite
uniform sampler2D sampler2; // palette
uniform float pixelSize;
uniform vec2 playerPos;
uniform vec3 pixelSize_scale;

varying vec4 textureCoord;
varying vec4 vColor;
varying vec4 vColor1;
varying vec2 vPosition;

void main() {
	float alpha = 1.0;
	if (vPosition.x >= -1.0) {
		float distX = (vPosition.x - playerPos.x) * pixelSize_scale.y;
		float distY = (vPosition.y - playerPos.y) * pixelSize_scale.z;
		float dist = sqrt(distX * distX + distY * distY);
		float distScale = 17.0; // lower value means bigger radius
		alpha = clamp(dist * distScale, 0.2, 1.0);
	}

	vec4 sprite = texture2D(sampler1, textureCoord.xy);

	float shade = clamp(sprite.g + vColor1.a, 0.0, 1.0);

	vec4 mask = vec4(vColor1.rgb, 1.0 - (vColor1.r + vColor1.g + vColor1.b));
	float paletteIndex = dot(mask, sprite);

	vec2 paletteCoord = textureCoord.zw;
	vec4 palette = texture2D(sampler2, vec2(paletteCoord.x + paletteIndex * pixelSize_scale.x, paletteCoord.y));

	gl_FragColor = vec4(palette.xyz * shade, palette.w * alpha) * vColor;

	#ifdef DEPTH_BUFFERED
		if (gl_FragColor.a < 0.01) {
			discard;
		}
	#endif
}
