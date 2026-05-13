
/**
 * Converts Float32Array PCM data to Base64 PCM16 data
 */
export function float32ToPcm16(float32Array: Float32Array): string {
  const pcm16 = new Int16Array(float32Array.length);
  for (let i = 0; i < float32Array.length; i++) {
    // Clamp the value to [-1.0, 1.0]
    const s = Math.max(-1, Math.min(1, float32Array[i]));
    // Convert to 16-bit integer
    pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
  }
  
  const buffer = pcm16.buffer;
  let binary = "";
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Converts Base64 PCM16 data to Float32Array for Web Audio API
 */
export function pcm16ToFloat32(base64Data: string): Float32Array {
  const binaryString = atob(base64Data);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  
  const pcm16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(pcm16.length);
  for (let i = 0; i < pcm16.length; i++) {
    float32[i] = pcm16[i] / 0x8000;
  }
  return float32;
}
