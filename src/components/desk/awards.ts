import * as THREE from "three";

/**
 * Certificate textures for the awards shelf.
 *
 * The two CMX certificates are large landscape PNGs, so they are loaded
 * lazily per frame instead of up front: the texture is returned immediately
 * and the image fills in when the browser has decoded it. Everything here
 * is framework-free — the scene decides when to load, mount and dispose.
 */

/** Anisotropy used when the caller has no renderer caps to hand. */
const DEFAULT_ANISOTROPY = 8;

export interface CertificateTexture {
  /** The texture. Usable at once; its image arrives asynchronously. */
  texture: THREE.Texture;
  /**
   * Settles when the PNG has decoded. Rejects with an `Error` when the
   * request fails or the image cannot be decoded, so callers can drop the
   * frame (or fall back to a blank print) instead of rendering black.
   * Rejects as well if the handle is disposed before loading finishes.
   */
  ready: Promise<THREE.Texture>;
  /**
   * Releases the texture's GPU memory. Idempotent and safe to call from a
   * React effect cleanup after unmount.
   */
  dispose: () => void;
}

/** Colour management and sampling shared by every certificate. */
function configureTexture(texture: THREE.Texture, maxAnisotropy: number): void {
  // Certificates are authored in sRGB; without this the prints wash out.
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.max(1, Math.floor(maxAnisotropy));
}

/**
 * Load a certificate PNG into a texture for the awards shelf.
 *
 * Returns synchronously with `{ texture, ready, dispose }`:
 * - `texture` can be assigned to a material straight away and pops in when
 *   the PNG finishes decoding;
 * - `ready` resolves with that texture, or rejects with an `Error` on a
 *   failed request/decode (or if the handle was disposed first);
 * - `dispose` frees the texture, is idempotent, and settles a still-pending
 *   `ready` by rejecting it, so nothing waits forever.
 *
 * Pass the renderer's limit (`gl.capabilities.getMaxAnisotropy()`) as
 * `maxAnisotropy`; the default is a safe 8. The caller owns the texture
 * and must call `dispose` — the helper never disposes on its own.
 *
 * @param url - Public path of the certificate image, e.g. an `AWARDS` `img`.
 * @param maxAnisotropy - Renderer-supported anisotropy, clamped to ≥ 1.
 */
export function loadCertificateTexture(
  url: string,
  maxAnisotropy: number = DEFAULT_ANISOTROPY
): CertificateTexture {
  let disposed = false;
  let resolveReady: (texture: THREE.Texture) => void = () => {};
  let rejectReady: (error: Error) => void = () => {};

  const ready = new Promise<THREE.Texture>((resolve, reject) => {
    resolveReady = resolve;
    rejectReady = reject;
  });
  // A caller may only care about `texture` and never await `ready`; keep the
  // rejection handled so a missing PNG does not surface as an unhandled
  // rejection. Anyone who does await it still sees the error.
  void ready.catch(() => {});

  const texture = new THREE.TextureLoader().load(
    url,
    (loaded) => {
      if (disposed) return;
      resolveReady(loaded);
    },
    undefined,
    (error: unknown) => {
      if (disposed) return;
      rejectReady(
        error instanceof Error
          ? error
          : new Error(`Failed to load certificate texture: ${url}`)
      );
    }
  );

  texture.name = `certificate:${url}`;
  configureTexture(texture, maxAnisotropy);

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    texture.dispose();
    rejectReady(new Error(`Certificate texture disposed before loading: ${url}`));
  };

  return { texture, ready, dispose };
}
