import type { PlaceSource } from '../places/source';
import type { Place, PlaceSourceRecord } from '../places/types';

/**
 * The same bundled dataset as `StaticPlaceSource`, read the first time it is asked for. The places are a large static
 * file of their own, so someone who never opens a places screen never downloads it. The file request is the same
 * for everyone: it carries nothing about where the person is. It lives with the wiring, not in `places/`, whose files
 * the Nearby privacy test keeps free of any `import(`.
 */
export class LazyPlaceSource implements PlaceSource {
  private inner: Promise<PlaceSource> | null = null;

  private load(): Promise<PlaceSource> {
    this.inner ??= import('../places/source').then(
      (m) => new m.StaticPlaceSource(),
      (error: unknown) => {
        this.inner = null;
        throw error;
      },
    );
    return this.inner;
  }

  async list(): Promise<Place[]> {
    return (await this.load()).list();
  }

  async sources(): Promise<PlaceSourceRecord[]> {
    return (await this.load()).sources();
  }
}
