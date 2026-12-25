// A folder in memory that behaves like the browser's folder handles, for tests.

const missing = (name) => Object.assign(new Error(`${name} not found`), { name: "NotFoundError" });

export class FakeFolder {
  constructor(name = "Data") {
    Object.assign(this, { kind: "directory", name, items: new Map() });
    this.failWrites = false;
  }

  async getDirectoryHandle(name, { create = false } = {}) {
    if (!this.items.has(name) && create) this.items.set(name, Object.assign(new FakeFolder(name), { parent: this }));
    if (this.items.get(name)?.kind !== "directory") throw missing(name);
    return this.items.get(name);
  }

  async getFileHandle(name, { create = false } = {}) {
    if (!this.items.has(name) && create) this.items.set(name, { kind: "file", name, data: new Uint8Array() });
    const f = this.items.get(name);
    if (f?.kind !== "file") throw missing(name);
    const failing = () => this.failWrites;
    return {
      kind: "file", name,
      getFile: async () => ({ size: f.data.length, arrayBuffer: async () => f.data.slice().buffer }),
      createWritable: async () => {
        const chunks = [];
        return {
          write: async (d) => {
            if (failing()) throw new Error("the disk is full");
            chunks.push(typeof d === "string" ? new TextEncoder().encode(d) : d.slice());
          },
          close: async () => { f.data = new Uint8Array(chunks.flatMap((c) => Array.from(c))); },
          abort: async () => {},
        };
      },
    };
  }

  async removeEntry(name) { if (!this.items.delete(name)) throw missing(name); }
  async *keys() { yield* [...this.items.keys()]; }
  async *entries() { yield* [...this.items.entries()]; }

  async resolve(other) {
    const path = [];
    for (let at = other; at; at = at.parent) {
      if (at === this) return path;
      path.unshift(at.name);
    }
    return null;
  }
}
