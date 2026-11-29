import { describe, expect, it } from 'vitest';
import { isSoftwareRendererName } from './webgl';

describe('isSoftwareRendererName', () => {
  it.each([
    'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)',
    'llvmpipe (LLVM 15.0.7, 256 bits)',
    'Microsoft Basic Render Driver',
    'Mesa softpipe',
  ])('flags %s as software', (name) => expect(isSoftwareRendererName(name)).toBe(true));

  it.each([
    'ANGLE (Intel, Mesa Intel(R) UHD Graphics (ICL GT1), OpenGL 4.6)',
    'Apple GPU',
    'Adreno (TM) 640',
    'Mali-G78',
  ])('accepts %s as hardware', (name) => expect(isSoftwareRendererName(name)).toBe(false));
});
